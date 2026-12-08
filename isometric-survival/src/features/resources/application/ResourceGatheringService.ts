import type { Inventory } from "../../inventory/domain/Inventory";
import type { ResourceNode } from "../domain/ResourceNode";

export type GatherResult =
  | { readonly success: true; readonly gathered: number }
  | { readonly success: false; readonly reason: "unknown-node" | "depleted" | "inventory-full" };

export class ResourceGatheringService {
  private readonly nodes = new Map<string, ResourceNode>();

  register(node: ResourceNode): void {
    if (this.nodes.has(node.id)) throw new Error(`Resource node '${node.id}' sudah terdaftar.`);
    this.nodes.set(node.id, node);
  }

  getNode(nodeId: string): ResourceNode | undefined {
    return this.nodes.get(nodeId);
  }

  gather(nodeId: string, inventory: Inventory, amount = 1): GatherResult {
    const node = this.nodes.get(nodeId);
    if (!node) return { success: false, reason: "unknown-node" };
    if (!node.canGather(amount)) return { success: false, reason: "depleted" };

    const drops = node.drops.map((drop) => ({
      itemId: drop.itemId,
      quantity: drop.quantity * amount,
    }));

    if (!inventory.applyTransaction([], drops)) {
      return { success: false, reason: "inventory-full" };
    }

    node.take(amount);
    return { success: true, gathered: amount };
  }
}
