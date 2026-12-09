import {
  SaveFormatError, SaveValidationError,
  type SaveEnvelope, type SaveMigration, type SaveRepository, type SaveValidator,
} from "./SaveContracts";

export interface SaveServiceOptions {
  readonly schemaVersion?: number;
  readonly now?: () => number;
  readonly migrations?: readonly SaveMigration[];
}
const FORMAT = "isometric-survival-save" as const;
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Versioned save application service; storage is supplied through a repository port. */
export class SaveService<T> {
  private readonly schemaVersion: number;
  private readonly now: () => number;
  private readonly migrations: ReadonlyMap<number, SaveMigration>;
  private readonly repository: SaveRepository<unknown>;
  private readonly validate: SaveValidator<T>;

  constructor(
    repository: SaveRepository<unknown>,
    validate: SaveValidator<T>,
    options: SaveServiceOptions = {},
  ) {
    this.repository = repository;
    this.validate = validate;
    this.schemaVersion = options.schemaVersion ?? 1;
    this.now = options.now ?? (() => Date.now());
    if (!Number.isSafeInteger(this.schemaVersion) || this.schemaVersion < 1) {
      throw new RangeError("schemaVersion harus bilangan bulat positif.");
    }
    const migrations = new Map<number, SaveMigration>();
    for (const migration of options.migrations ?? []) {
      if (!Number.isSafeInteger(migration.fromVersion) || migration.fromVersion < 0) {
        throw new RangeError("fromVersion migrasi tidak valid.");
      }
      if (migrations.has(migration.fromVersion)) {
        throw new Error(`Migrasi duplikat dari versi ${migration.fromVersion}.`);
      }
      migrations.set(migration.fromVersion, migration);
    }
    this.migrations = migrations;
  }

  async save(slotId: string, payload: T): Promise<SaveEnvelope<T>> {
    this.assertSlotId(slotId);
    this.validate(payload);
    const envelope: SaveEnvelope<T> = {
      format: FORMAT, schemaVersion: this.schemaVersion, savedAt: this.now(), payload,
    };
    await this.repository.save(slotId, envelope);
    return envelope;
  }

  async load(slotId: string): Promise<SaveEnvelope<T> | undefined> {
    this.assertSlotId(slotId);
    const stored = await this.repository.load(slotId);
    if (!stored) return undefined;
    const migrated = this.migrateEnvelope(stored);
    this.validate(migrated.payload);
    if (migrated.schemaVersion !== stored.schemaVersion) {
      await this.repository.save(slotId, migrated);
    }
    return migrated;
  }

  async delete(slotId: string): Promise<void> {
    this.assertSlotId(slotId);
    await this.repository.delete(slotId);
  }

  listSlots(): Promise<readonly string[]> {
    return this.repository.listSlots();
  }

  async exportSlot(slotId: string): Promise<string> {
    const envelope = await this.load(slotId);
    if (!envelope) throw new SaveFormatError(`Slot '${slotId}' tidak ditemukan.`);
    return JSON.stringify(envelope, null, 2);
  }

  async importSlot(slotId: string, serialized: string): Promise<SaveEnvelope<T>> {
    this.assertSlotId(slotId);
    let parsed: unknown;
    try { parsed = JSON.parse(serialized) as unknown; }
    catch { throw new SaveFormatError("File backup bukan JSON yang valid."); }

    if (!isRecord(parsed) || parsed["format"] !== FORMAT ||
        typeof parsed["schemaVersion"] !== "number" ||
        !Number.isSafeInteger(parsed["schemaVersion"]) ||
        typeof parsed["savedAt"] !== "number" || !Number.isFinite(parsed["savedAt"]) ||
        !("payload" in parsed)) {
      throw new SaveFormatError("Struktur file backup tidak dikenali.");
    }
    const migrated = this.migrateEnvelope(parsed as unknown as SaveEnvelope<unknown>);
    this.validate(migrated.payload);
    await this.repository.save(slotId, migrated);
    return migrated;
  }

  private migrateEnvelope(envelope: SaveEnvelope<unknown>): SaveEnvelope<T> {
    if (envelope.format !== FORMAT || !Number.isSafeInteger(envelope.schemaVersion) ||
        !Number.isFinite(envelope.savedAt)) {
      throw new SaveFormatError("Metadata save tidak valid.");
    }
    if (envelope.schemaVersion > this.schemaVersion) {
      throw new SaveFormatError(
        `Save schema ${envelope.schemaVersion} lebih baru dari schema game ${this.schemaVersion}.`,
      );
    }
    let version = envelope.schemaVersion;
    let payload: unknown = envelope.payload;
    while (version < this.schemaVersion) {
      const migration = this.migrations.get(version);
      if (!migration) throw new SaveFormatError(`Migrasi dari schema ${version} belum tersedia.`);
      payload = migration.migrate(payload);
      version += 1;
    }
    return { format: FORMAT, schemaVersion: version, savedAt: envelope.savedAt, payload: payload as T };
  }

  private assertSlotId(slotId: string): void {
    if (typeof slotId !== "string" || !slotId.trim()) {
      throw new SaveValidationError("slotId tidak boleh kosong.");
    }
    if (slotId.length > 80) throw new SaveValidationError("slotId maksimal 80 karakter.");
  }
}
