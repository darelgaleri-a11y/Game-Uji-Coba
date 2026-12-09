import type { PlayerSnapshot } from "../../player/domain/Player";
import type { SurvivalState } from "../../survival/domain/SurvivalTypes";
import type { InventorySnapshot } from "../../inventory/domain/Inventory";

export interface SavedChunkTileChange {
  readonly tileX: number; readonly tileY: number; readonly tileId: number;
}
export interface SavedChunkModification {
  readonly chunkX: number; readonly chunkY: number;
  readonly changes: readonly SavedChunkTileChange[];
}
export interface SavedBuilding {
  readonly id: string; readonly blueprintId: string; readonly x: number; readonly y: number;
}
export interface SavedResourceNode {
  readonly id: string; readonly remainingQuantity: number;
}
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | readonly JsonValue[] | { readonly [key: string]: JsonValue };
export interface JsonObject { readonly [key: string]: JsonValue; }

/** Plain serializable DTO. Never put Phaser instances, functions or browser objects here. */
export interface GameSaveData {
  readonly player: PlayerSnapshot;
  readonly survival: SurvivalState;
  readonly inventory: InventorySnapshot;
  readonly world: { readonly seed: string; readonly chunkModifications: readonly SavedChunkModification[] };
  readonly buildings: readonly SavedBuilding[];
  readonly resourceNodes: readonly SavedResourceNode[];
  readonly pluginState: JsonObject;
  readonly gameConfig: JsonObject;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function jsonValue(value: unknown): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(jsonValue);
  return record(value) && Object.values(value).every(jsonValue);
}
function string(value: unknown, field: string): void {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${field} tidak boleh kosong.`);
}
function number(value: unknown, field: string): void {
  if (!finite(value)) throw new Error(`${field} harus angka finite.`);
}

export function validateGameSaveData(value: unknown): asserts value is GameSaveData {
  if (!record(value)) throw new Error("Save payload harus object.");
  const player = value["player"];
  const survival = value["survival"];
  const inventory = value["inventory"];
  const world = value["world"];

  if (!record(player) || !record(player["position"]) || !record(player["velocity"])) throw new Error("Player save tidak valid.");
  string(player["id"], "player.id");
  for (const key of ["x", "y"] as const) {
    number(player["position"][key], `player.position.${key}`);
    number(player["velocity"][key], `player.velocity.${key}`);
  }
  if (!["up", "up-right", "right", "down-right", "down", "down-left", "left", "up-left"].includes(String(player["facing"]))) {
    throw new Error("player.facing tidak valid.");
  }
  if (player["motion"] !== "idle" && player["motion"] !== "walking") throw new Error("player.motion tidak valid.");

  if (!record(survival) || !record(survival["vitals"])) throw new Error("Survival save tidak valid.");
  for (const key of ["health", "hunger", "thirst", "stamina"] as const) {
    const amount = survival["vitals"][key];
    if (!finite(amount) || amount < 0 || amount > 100) throw new Error(`survival.vitals.${key} di luar rentang.`);
  }
  if (!Number.isSafeInteger(survival["tick"]) || Number(survival["tick"]) < 0) throw new Error("survival.tick tidak valid.");
  if (!["healthy", "hungry", "thirsty", "deprived", "critical", "dead"].includes(String(survival["condition"]))) {
    throw new Error("survival.condition tidak valid.");
  }

  if (!record(inventory) || !Number.isSafeInteger(inventory["capacity"]) ||
      Number(inventory["capacity"]) <= 0 || !Array.isArray(inventory["slots"]) ||
      inventory["slots"].length > Number(inventory["capacity"])) throw new Error("Inventory save tidak valid.");
  for (const slot of inventory["slots"]) {
    if (!record(slot)) throw new Error("Inventory slot tidak valid.");
    string(slot["itemId"], "inventory.itemId");
    if (!Number.isSafeInteger(slot["quantity"]) || Number(slot["quantity"]) <= 0) throw new Error("Inventory quantity tidak valid.");
  }

  if (!record(world)) throw new Error("World save tidak valid.");
  string(world["seed"], "world.seed");
  if (!Array.isArray(world["chunkModifications"])) throw new Error("chunkModifications harus array.");
  for (const chunk of world["chunkModifications"]) {
    if (!record(chunk) || !Number.isSafeInteger(chunk["chunkX"]) || !Number.isSafeInteger(chunk["chunkY"]) ||
        !Array.isArray(chunk["changes"])) throw new Error("Chunk modification tidak valid.");
    for (const change of chunk["changes"]) {
      if (!record(change) || !Number.isSafeInteger(change["tileX"]) ||
          !Number.isSafeInteger(change["tileY"]) || !Number.isSafeInteger(change["tileId"])) {
        throw new Error("Tile change tidak valid.");
      }
    }
  }

  if (!Array.isArray(value["buildings"]) || !Array.isArray(value["resourceNodes"])) throw new Error("Building/resourceNodes harus array.");
  for (const building of value["buildings"]) {
    if (!record(building)) throw new Error("Building save tidak valid.");
    string(building["id"], "building.id"); string(building["blueprintId"], "building.blueprintId");
    number(building["x"], "building.x"); number(building["y"], "building.y");
  }
  for (const node of value["resourceNodes"]) {
    if (!record(node)) throw new Error("Resource node save tidak valid.");
    string(node["id"], "resourceNode.id");
    if (!Number.isSafeInteger(node["remainingQuantity"]) || Number(node["remainingQuantity"]) < 0) {
      throw new Error("resourceNode.remainingQuantity tidak valid.");
    }
  }
  if (!record(value["pluginState"]) || !jsonValue(value["pluginState"])) throw new Error("pluginState harus JSON object.");
  if (!record(value["gameConfig"]) || !jsonValue(value["gameConfig"])) throw new Error("gameConfig harus JSON object.");
}
