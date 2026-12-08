import type { PlayerPosition } from "../../player/domain/Player";
export interface ResourceNodeDefinition {
  readonly id: string; readonly label: string; readonly resourceItemId: string;
  readonly quantityPerGather: number; readonly remainingQuantity: number; readonly position: PlayerPosition;
}
export class ResourceNode {
  readonly id: string; readonly label: string; readonly resourceItemId: string;
  readonly quantityPerGather: number; readonly position: PlayerPosition;
  private quantity: number;
  constructor(def: ResourceNodeDefinition) {
    if (!def.id.trim() || !def.label.trim()) throw new Error("Node memerlukan id dan label.");
    if (!Number.isSafeInteger(def.quantityPerGather) || def.quantityPerGather <= 0 ||
        !Number.isSafeInteger(def.remainingQuantity) || def.remainingQuantity < 0) throw new RangeError("Kuantitas node tidak valid.");
    this.id = def.id; this.label = def.label; this.resourceItemId = def.resourceItemId;
    this.quantityPerGather = def.quantityPerGather; this.quantity = def.remainingQuantity;
    this.position = { ...def.position };
  }
  get remaining(): number { return this.quantity; }
  get depleted(): boolean { return this.quantity === 0; }
  harvest(): number {
    const amount = Math.min(this.quantityPerGather, this.quantity);
    this.quantity -= amount;
    return amount;
  }
}
export class ResourceNodeRegistry {
  private readonly nodes = new Map<string, ResourceNode>();
  constructor(definitions: readonly ResourceNodeDefinition[] = []) {
    for (const def of definitions) this.register(new ResourceNode(def));
  }
  register(node: ResourceNode): void {
    if (this.nodes.has(node.id)) throw new Error(`Node duplikat: ${node.id}`);
    this.nodes.set(node.id, node);
  }
  get(id: string): ResourceNode | undefined { return this.nodes.get(id); }
  getAll(): readonly ResourceNode[] { return [...this.nodes.values()]; }
  getInRange(position: PlayerPosition, radius: number): readonly ResourceNode[] {
    return [...this.nodes.values()].filter((node) => {
      const dx = node.position.x - position.x; const dy = node.position.y - position.y;
      return !node.depleted && dx * dx + dy * dy <= radius * radius;
    });
  }
}
