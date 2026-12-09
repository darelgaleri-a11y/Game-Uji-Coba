export type ContentPackFileKind = "data" | "asset";
export interface ContentPackFileManifest {
  readonly path: string;
  readonly kind: ContentPackFileKind;
  readonly sha256: string;
  readonly contentType: string;
}
export interface ContentPackManifest {
  readonly id: string;
  readonly version: string;
  readonly schemaVersion: number;
  readonly files: readonly ContentPackFileManifest[];
}
export interface ContentPackFile {
  readonly path: string;
  readonly kind: ContentPackFileKind;
  readonly contentType: string;
  readonly content: string | Uint8Array;
}
export interface ContentPack {
  readonly manifest: ContentPackManifest;
  readonly files: readonly ContentPackFile[];
}
export interface StoredContentPack extends ContentPack {
  readonly activatedAt: number | null;
}
export interface ContentPackRepository {
  getActive(packId: string): Promise<StoredContentPack | undefined>;
  getStaged(packId: string, version: string): Promise<StoredContentPack | undefined>;
  stage(pack: StoredContentPack): Promise<void>;
  activate(packId: string, version: string, activatedAt: number): Promise<void>;
  restoreActive(packId: string, previous: StoredContentPack | undefined): Promise<void>;
  discardStaged(packId: string, version: string): Promise<void>;
}
export interface ContentPackIntegrityVerifier {
  sha256(bytes: Uint8Array): Promise<string>;
}
export interface ContentPackManagerOptions {
  readonly supportedSchemaVersion: number;
  readonly maxFileBytes?: number;
  readonly maxPackBytes?: number;
  readonly maxFiles?: number;
  readonly now?: () => number;
  readonly verifyData?: (path: string, value: unknown, schemaVersion: number) => void;
}
export class ContentPackValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentPackValidationError";
  }
}
