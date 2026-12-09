export interface SaveEnvelope<T> {
  readonly format: "isometric-survival-save";
  readonly schemaVersion: number;
  readonly savedAt: number;
  readonly payload: T;
}
export interface SaveRepository<T> {
  save(slotId: string, envelope: SaveEnvelope<T>): Promise<void>;
  load(slotId: string): Promise<SaveEnvelope<T> | undefined>;
  delete(slotId: string): Promise<void>;
  listSlots(): Promise<readonly string[]>;
}
export interface SaveMigration {
  readonly fromVersion: number;
  migrate(payload: unknown): unknown;
}
export type SaveValidator<T> = (value: unknown) => asserts value is T;
export class SaveFormatError extends Error {
  constructor(message: string) { super(message); this.name = "SaveFormatError"; }
}
export class SaveValidationError extends Error {
  constructor(message: string) { super(message); this.name = "SaveValidationError"; }
}
