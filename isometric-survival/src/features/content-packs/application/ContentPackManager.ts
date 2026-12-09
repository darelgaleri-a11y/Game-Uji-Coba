import { compareSemanticVersions, isValidSemanticVersion } from "../../../shared/utilities/SemanticVersion";
import type {
  ContentPack, ContentPackFile, ContentPackIntegrityVerifier,
  ContentPackManagerOptions, ContentPackRepository, StoredContentPack,
} from "../domain/ContentPackContracts";
import { ContentPackValidationError } from "../domain/ContentPackContracts";

const EXECUTABLE_MIME_TYPES = new Set([
  "application/javascript", "text/javascript", "application/ecmascript",
  "text/ecmascript", "application/wasm", "text/html",
]);
const ALLOWED_ASSET_TYPES = new Set([
  "image/png", "image/jpeg", "image/webp",
  "audio/mpeg", "audio/ogg", "audio/wav", "audio/webm",
]);
function toBytes(content: string | Uint8Array): Uint8Array {
  return typeof content === "string" ? new TextEncoder().encode(content) : content;
}
function isSafePath(path: string): boolean {
  if (!path || path.startsWith("/") || path.includes("\\") || path.includes("?") || path.includes("#")) return false;
  if (path.split("/").some((part) => !part || part === "." || part === "..")) return false;
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  return !["js", "mjs", "cjs", "ts", "tsx", "jsx", "wasm", "html", "htm"].includes(extension);
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function cloneFile(file: ContentPackFile): ContentPackFile {
  return {
    path: file.path, kind: file.kind, contentType: file.contentType,
    content: typeof file.content === "string" ? file.content : new Uint8Array(file.content),
  };
}
function clonePack(pack: ContentPack): StoredContentPack {
  return {
    manifest: { ...pack.manifest, files: pack.manifest.files.map((file) => ({ ...file })) },
    files: pack.files.map(cloneFile),
    activatedAt: null,
  };
}
/** Content-only updater. It never imports, evaluates, or executes pack code. */
export class ContentPackManager {
  private readonly repository: ContentPackRepository;
  private readonly verifier: ContentPackIntegrityVerifier;
  private readonly options: {
    readonly supportedSchemaVersion: number;
    readonly maxFileBytes: number;
    readonly maxPackBytes: number;
    readonly maxFiles: number;
    readonly now: () => number;
    readonly verifyData?: (path: string, value: unknown, schemaVersion: number) => void;
  };
  constructor(
    repository: ContentPackRepository,
    verifier: ContentPackIntegrityVerifier,
    options: ContentPackManagerOptions,
  ) {
    this.repository = repository;
    this.verifier = verifier;
    if (!Number.isSafeInteger(options.supportedSchemaVersion) || options.supportedSchemaVersion < 1) {
      throw new RangeError("supportedSchemaVersion harus bilangan bulat positif.");
    }
    this.options = {
      supportedSchemaVersion: options.supportedSchemaVersion,
      maxFileBytes: options.maxFileBytes ?? 10 * 1024 * 1024,
      maxPackBytes: options.maxPackBytes ?? 25 * 1024 * 1024,
      maxFiles: options.maxFiles ?? 500,
      now: options.now ?? (() => Date.now()),
      ...(options.verifyData ? { verifyData: options.verifyData } : {}),
    };
  }
  async stage(pack: ContentPack): Promise<void> {
    const validated = await this.validateAndClone(pack);
    const active = await this.repository.getActive(pack.manifest.id);
    if (active && compareSemanticVersions(pack.manifest.version, active.manifest.version) <= 0) {
      throw new ContentPackValidationError(
        `Versi ${pack.manifest.version} harus lebih baru dari versi aktif ${active.manifest.version}.`,
      );
    }
    await this.repository.stage(validated);
  }
  async activate(packId: string, version: string): Promise<void> {
    const staged = await this.repository.getStaged(packId, version);
    if (!staged) throw new ContentPackValidationError(
      `Content pack "${packId}" versi "${version}" belum berada di staging.`,
    );
    const previous = await this.repository.getActive(packId);
    try {
      await this.repository.activate(packId, version, this.options.now());
    } catch (activationError) {
      try {
        await this.repository.restoreActive(packId, previous);
        await this.repository.discardStaged(packId, version);
      } catch (rollbackError) {
        throw new AggregateError(
          [activationError, rollbackError],
          `Aktivasi content pack "${packId}" gagal dan rollback juga gagal.`,
        );
      }
      throw activationError;
    }
  }
  async update(pack: ContentPack): Promise<void> {
    await this.stage(pack);
    await this.activate(pack.manifest.id, pack.manifest.version);
  }
  getActive(packId: string): Promise<StoredContentPack | undefined> {
    return this.repository.getActive(packId);
  }
  private async validateAndClone(pack: ContentPack): Promise<StoredContentPack> {
    const manifest = pack?.manifest;
    if (!manifest || !/^[a-z0-9][a-z0-9._-]{0,127}$/.test(manifest.id)) {
      throw new ContentPackValidationError("Content pack ID tidak valid.");
    }
    if (!isValidSemanticVersion(manifest.version)) {
      throw new ContentPackValidationError("Versi content pack bukan Semantic Versioning yang valid.");
    }
    if (manifest.schemaVersion !== this.options.supportedSchemaVersion) {
      throw new ContentPackValidationError(
        `Schema ${manifest.schemaVersion} tidak didukung; runtime membutuhkan ${this.options.supportedSchemaVersion}.`,
      );
    }
    if (!Array.isArray(manifest.files) || manifest.files.length > this.options.maxFiles) {
      throw new ContentPackValidationError("Jumlah file content pack tidak valid atau melewati batas.");
    }
    if (!Array.isArray(pack.files) || pack.files.length !== manifest.files.length) {
      throw new ContentPackValidationError("Daftar file tidak cocok dengan manifest.");
    }
    const manifestByPath = new Map<string, (typeof manifest.files)[number]>();
    for (const entry of manifest.files) {
      if (!isSafePath(entry.path)) throw new ContentPackValidationError(`Path file tidak aman: "${entry.path}".`);
      if (manifestByPath.has(entry.path)) throw new ContentPackValidationError(`Path duplikat: "${entry.path}".`);
      if (!/^[a-f0-9]{64}$/i.test(entry.sha256)) throw new ContentPackValidationError(`SHA-256 tidak valid untuk "${entry.path}".`);
      if (entry.kind !== "data" && entry.kind !== "asset") throw new ContentPackValidationError(`Jenis file tidak dikenal: "${entry.path}".`);
      const mime = entry.contentType.toLowerCase().split(";")[0]?.trim() ?? "";
      if (EXECUTABLE_MIME_TYPES.has(mime)) throw new ContentPackValidationError(`MIME executable dilarang: "${entry.path}".`);
      if (entry.kind === "data" && mime !== "application/json") throw new ContentPackValidationError(`File data harus application/json: "${entry.path}".`);
      if (entry.kind === "asset" && !ALLOWED_ASSET_TYPES.has(mime)) throw new ContentPackValidationError(`Tipe asset tidak diizinkan: "${entry.path}".`);
      manifestByPath.set(entry.path, entry);
    }
    const seen = new Set<string>();
    const clonedFiles: ContentPackFile[] = [];
    let totalBytes = 0;
    for (const file of pack.files) {
      const entry = manifestByPath.get(file.path);
      if (!entry || seen.has(file.path)) throw new ContentPackValidationError(`File tidak dikenal atau duplikat: "${file.path}".`);
      if (file.kind !== entry.kind || file.contentType.toLowerCase() !== entry.contentType.toLowerCase()) {
        throw new ContentPackValidationError(`Metadata file tidak cocok: "${file.path}".`);
      }
      const bytes = toBytes(file.content);
      if (bytes.byteLength > this.options.maxFileBytes) throw new ContentPackValidationError(`File melewati batas ukuran: "${file.path}".`);
      totalBytes += bytes.byteLength;
      if (totalBytes > this.options.maxPackBytes) throw new ContentPackValidationError("Total ukuran content pack melewati batas.");
      const actualHash = await this.verifier.sha256(bytes);
      if (actualHash.toLowerCase() !== entry.sha256.toLowerCase()) {
        throw new ContentPackValidationError(`Integrity check gagal untuk "${file.path}".`);
      }
      if (file.kind === "data") {
        if (!this.options.verifyData) {
          throw new ContentPackValidationError(
            `Validator schema wajib disediakan untuk file data "${file.path}".`,
          );
        }
        let parsed: unknown;
        try { parsed = JSON.parse(new TextDecoder().decode(bytes)) as unknown; }
        catch { throw new ContentPackValidationError(`JSON tidak valid: "${file.path}".`); }
        if (!isRecord(parsed) && !Array.isArray(parsed)) {
          throw new ContentPackValidationError(`Root data harus object atau array: "${file.path}".`);
        }
        this.options.verifyData?.(file.path, parsed, manifest.schemaVersion);
      }
      seen.add(file.path);
      clonedFiles.push(cloneFile(file));
    }
    if (seen.size !== manifest.files.length) throw new ContentPackValidationError("Ada file manifest yang tidak disertakan.");
    return clonePack({ manifest, files: clonedFiles });
  }
}
