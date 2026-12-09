import { Inventory } from "../../inventory/domain/Inventory";
import { ResourceNodeRegistry } from "../domain/ResourceNodeRegistry";
export type GatheringResult =
  | { readonly status: "gathered"; readonly itemId: string; readonly quantity: number }
  | { readonly status: "depleted" | "inventory-full" | "missing-node" };
export class ResourceGatheringService {
  private readonly nodes: ResourceNodeRegistry;
  private readonly inventory: Inventory;

  constructor(nodes: ResourceNodeRegistry, inventory: Inventory) {
    this.nodes = nodes;
    this.inventory = inventory;
  }
  gather(id: string): GatheringResult {
    const node = this.nodes.get(id);
    if (!node) return { status: "missing-node" };
    if (node.depleted) return { status: "depleted" };
    const expected = Math.min(node.quantityPerGather, node.remaining);
    if (!this.inventory.canAdd(node.resourceItemId, expected)) return { status: "inventory-full" };
    const quantity = node.harvest();
    if (quantity === 0) return { status: "depleted" };
    if (!this.inventory.addItem(node.resourceItemId, quantity)) throw new Error("Inventory berubah di tengah gather.");
    return { status: "gathered", itemId: node.resourceItemId, quantity };
  }
}
