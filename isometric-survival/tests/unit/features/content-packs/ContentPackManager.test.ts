import { describe, expect, it } from "vitest";
import { ContentPackManager } from "../../../../src/features/content-packs/application/ContentPackManager";
import type {
  ContentPack, ContentPackIntegrityVerifier, ContentPackRepository, StoredContentPack,
} from "../../../../src/features/content-packs/domain/ContentPackContracts";
class MemoryRepository implements ContentPackRepository {
  readonly staged = new Map<string, StoredContentPack>();
  readonly active = new Map<string, StoredContentPack>();
  failActivation = false;
  async getActive(id: string): Promise<StoredContentPack | undefined> { return this.active.get(id); }
  async getStaged(id: string, version: string): Promise<StoredContentPack | undefined> { return this.staged.get(`${id}@${version}`); }
  async stage(pack: StoredContentPack): Promise<void> { this.staged.set(`${pack.manifest.id}@${pack.manifest.version}`, pack); }
  async activate(id: string, version: string, activatedAt: number): Promise<void> {
    if (this.failActivation) throw new Error("storage activation failed");
    const key = `${id}@${version}`;
    const pack = this.staged.get(key);
    if (!pack) throw new Error("missing staged");
    this.active.set(id, { ...pack, activatedAt });
  }
  async restoreActive(id: string, previous: StoredContentPack | undefined): Promise<void> {
    if (previous) this.active.set(id, previous); else this.active.delete(id);
  }
  async discardStaged(id: string, version: string): Promise<void> { this.staged.delete(`${id}@${version}`); }
}
const verifier: ContentPackIntegrityVerifier = { sha256: async () => "a".repeat(64) };
function makePack(version: string, hash = "a".repeat(64)): ContentPack {
  const content = '{"items":[]}';
  return {
    manifest: {
      id: "base.items", version, schemaVersion: 1,
      files: [{ path: "items/items.json", kind: "data", contentType: "application/json", sha256: hash }],
    },
    files: [{ path: "items/items.json", kind: "data", contentType: "application/json", content }],
  };
}
describe("ContentPackManager", () => {
  it("stages before activation and records activation time", async () => {
    const repository = new MemoryRepository();
    const manager = new ContentPackManager(repository, verifier, { supportedSchemaVersion: 1, now: () => 123, verifyData: () => {} });
    await manager.stage(makePack("1.0.0"));
    expect(await repository.getActive("base.items")).toBeUndefined();
    expect(await repository.getStaged("base.items", "1.0.0")).toBeDefined();
    await manager.activate("base.items", "1.0.0");
    expect((await manager.getActive("base.items"))?.activatedAt).toBe(123);
  });
  it("rejects hash mismatch and unsupported schema", async () => {
    const repository = new MemoryRepository();
    const wrongHash: ContentPackIntegrityVerifier = { sha256: async () => "b".repeat(64) };
    const manager = new ContentPackManager(repository, wrongHash, { supportedSchemaVersion: 1, verifyData: () => {} });
    await expect(manager.stage(makePack("1.0.0"))).rejects.toThrow(/integrity/i);
    const unsupported = makePack("1.0.0");
    await expect(manager.stage({
      ...unsupported, manifest: { ...unsupported.manifest, schemaVersion: 2 },
    })).rejects.toThrow(/schema/i);
  });
  it("rejects executable and traversal paths", async () => {
    const manager = new ContentPackManager(new MemoryRepository(), verifier, { supportedSchemaVersion: 1, verifyData: () => {} });
    const bad: ContentPack = {
      manifest: { id: "bad.pack", version: "1.0.0", schemaVersion: 1,
        files: [{ path: "scripts/plugin.js", kind: "asset", contentType: "image/png", sha256: "a".repeat(64) }] },
      files: [{ path: "scripts/plugin.js", kind: "asset", contentType: "image/png", content: new Uint8Array([1]) }],
    };
    await expect(manager.stage(bad)).rejects.toThrow(/path file tidak aman/i);
    const traversal: ContentPack = {
      manifest: { id: "bad.pack", version: "1.0.0", schemaVersion: 1,
        files: [{ path: "../outside.json", kind: "data", contentType: "application/json", sha256: "a".repeat(64) }] },
      files: [{ path: "../outside.json", kind: "data", contentType: "application/json", content: "{}" }],
    };
    await expect(manager.stage(traversal)).rejects.toThrow(/path file tidak aman/i);
  });
  it("preserves the previous active version when activation fails", async () => {
    const repository = new MemoryRepository();
    const manager = new ContentPackManager(repository, verifier, { supportedSchemaVersion: 1, verifyData: () => {} });
    await manager.update(makePack("1.0.0"));
    const previous = await manager.getActive("base.items");
    await manager.stage(makePack("1.1.0"));
    repository.failActivation = true;
    await expect(manager.activate("base.items", "1.1.0")).rejects.toThrow("storage activation failed");
    expect(await manager.getActive("base.items")).toEqual(previous);
    expect(await repository.getStaged("base.items", "1.1.0")).toBeUndefined();
  });
  it("rejects downgrade and duplicate file paths", async () => {
    const repository = new MemoryRepository();
    const manager = new ContentPackManager(repository, verifier, { supportedSchemaVersion: 1, verifyData: () => {} });
    await manager.update(makePack("2.0.0"));
    await expect(manager.stage(makePack("1.9.9"))).rejects.toThrow(/lebih baru/i);
    const duplicate = makePack("2.1.0");
    const entry = duplicate.manifest.files[0]!;
    const file = duplicate.files[0]!;
    await expect(manager.stage({
      manifest: { ...duplicate.manifest, files: [entry, entry] },
      files: [file, file],
    })).rejects.toThrow(/duplikat/i);
  });
});
