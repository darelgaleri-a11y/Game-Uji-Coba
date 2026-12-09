import { describe, expect, it } from "vitest";
import { SaveFormatError, type SaveEnvelope, type SaveRepository } from "../../../../src/core/persistence/SaveContracts";
import { SaveService } from "../../../../src/core/persistence/SaveService";

interface Payload { readonly coins: number; readonly label: string; }
class MemoryRepository implements SaveRepository<unknown> {
  readonly records = new Map<string, SaveEnvelope<unknown>>();
  async save(id: string, value: SaveEnvelope<unknown>): Promise<void> { this.records.set(id, structuredClone(value)); }
  async load(id: string): Promise<SaveEnvelope<unknown> | undefined> {
    const value = this.records.get(id); return value ? structuredClone(value) : undefined;
  }
  async delete(id: string): Promise<void> { this.records.delete(id); }
  async listSlots(): Promise<readonly string[]> { return [...this.records.keys()].sort(); }
}
function validate(value: unknown): asserts value is Payload {
  if (typeof value !== "object" || value === null || !("coins" in value) ||
      typeof value.coins !== "number" || !("label" in value) || typeof value.label !== "string") {
    throw new Error("Payload invalid.");
  }
}

describe("SaveService", () => {
  it("saves and loads a versioned slot", async () => {
    const repo = new MemoryRepository();
    const saves = new SaveService(repo, validate, { now: () => 123 });
    await saves.save("slot-1", { coins: 8, label: "camp" });
    expect((await saves.load("slot-1"))?.payload).toEqual({ coins: 8, label: "camp" });
  });
  it("returns undefined for missing slots", async () => {
    expect(await new SaveService(new MemoryRepository(), validate).load("missing")).toBeUndefined();
  });
  it("exports and imports backups", async () => {
    const repo = new MemoryRepository(); const saves = new SaveService(repo, validate);
    await saves.save("a", { coins: 10, label: "base" });
    const json = await saves.exportSlot("a"); await saves.delete("a");
    await saves.importSlot("b", json);
    expect((await saves.load("b"))?.payload.coins).toBe(10);
  });
  it("rejects malformed JSON and unknown format", async () => {
    const saves = new SaveService(new MemoryRepository(), validate);
    await expect(saves.importSlot("x", "{")).rejects.toBeInstanceOf(SaveFormatError);
    await expect(saves.importSlot("x", JSON.stringify({ format: "other" }))).rejects.toBeInstanceOf(SaveFormatError);
  });
  it("rejects future schemas", async () => {
    const repo = new MemoryRepository();
    await repo.save("future", { format: "isometric-survival-save", schemaVersion: 2, savedAt: 1, payload: { coins: 1, label: "x" } });
    await expect(new SaveService(repo, validate).load("future")).rejects.toBeInstanceOf(SaveFormatError);
  });
  it("migrates older schemas and persists the migrated envelope", async () => {
    const repo = new MemoryRepository();
    await repo.save("old", { format: "isometric-survival-save", schemaVersion: 0, savedAt: 1, payload: { coins: 3, label: "old" } });
    const saves = new SaveService(repo, validate, { migrations: [{
      fromVersion: 0, migrate: (payload) => ({ ...(payload as Payload), label: "new" }),
    }] });
    expect((await saves.load("old"))?.payload.label).toBe("new");
    expect((await repo.load("old"))?.schemaVersion).toBe(1);
  });
  it("lists and deletes slots", async () => {
    const saves = new SaveService(new MemoryRepository(), validate);
    await saves.save("b", { coins: 2, label: "b" }); await saves.save("a", { coins: 1, label: "a" });
    expect(await saves.listSlots()).toEqual(["a", "b"]);
    await saves.delete("a"); expect(await saves.listSlots()).toEqual(["b"]);
  });
  it("rejects empty slot IDs", async () => {
    const saves = new SaveService(new MemoryRepository(), validate);
    await expect(saves.save(" ", { coins: 1, label: "x" })).rejects.toThrow();
  });
});
