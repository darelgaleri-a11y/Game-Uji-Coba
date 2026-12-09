import type { SaveMigration } from "../../../core/persistence/SaveContracts";

/** Schema 0 had no plugin/config snapshots and may omit optional gameplay collections. */
export const GAME_SAVE_MIGRATIONS: readonly SaveMigration[] = [{
  fromVersion: 0,
  migrate(payload: unknown): unknown {
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      throw new Error("Payload save schema 0 tidak valid.");
    }
    const previous = payload as Record<string, unknown>;
    return {
      ...previous,
      pluginState: previous["pluginState"] ?? {},
      gameConfig: previous["gameConfig"] ?? {},
      buildings: previous["buildings"] ?? [],
      resourceNodes: previous["resourceNodes"] ?? [],
      world: previous["world"] ?? { seed: "legacy-world", chunkModifications: [] },
    };
  },
}];
