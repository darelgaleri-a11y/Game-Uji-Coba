import { ItemCatalog } from "../../items/domain/ItemCatalog";
export interface ItemStack { readonly itemId: string; readonly quantity: number; }
export interface InventoryChange { readonly itemId: string; readonly quantity: number; }
export interface InventorySnapshot { readonly capacity: number; readonly slots: readonly ItemStack[]; }

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new RangeError("Quantity harus bilangan bulat positif.");
}

/** Inventory aggregate dengan slot, stack, dan transaksi atomik. */
export class Inventory {
  private slots: ItemStack[] = [];
  constructor(private readonly catalog: ItemCatalog, private readonly capacity = 20) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0) throw new RangeError("Kapasitas harus bilangan bulat positif.");
  }
  getSnapshot(): InventorySnapshot {
    return { capacity: this.capacity, slots: this.slots.map((slot) => ({ ...slot })) };
  }
  getQuantity(itemId: string): number {
    return this.slots.filter((slot) => slot.itemId === itemId).reduce((sum, slot) => sum + slot.quantity, 0);
  }
  canAdd(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);
    const maxStack = this.catalog.require(itemId).maxStack;
    const room = this.slots.filter((slot) => slot.itemId === itemId).reduce((sum, slot) => sum + maxStack - slot.quantity, 0);
    const newSlots = Math.ceil(Math.max(0, quantity - room) / maxStack);
    return this.slots.length + newSlots <= this.capacity;
  }
  addItem(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);
    if (!this.canAdd(itemId, quantity)) return false;
    const maxStack = this.catalog.require(itemId).maxStack;
    const next = this.slots.map((slot) => ({ ...slot }));
    let remaining = quantity;
    for (let i = 0; i < next.length && remaining > 0; i += 1) {
      const slot = next[i];
      if (!slot || slot.itemId !== itemId) continue;
      const added = Math.min(maxStack - slot.quantity, remaining);
      next[i] = { itemId, quantity: slot.quantity + added };
      remaining -= added;
    }
    while (remaining > 0) {
      const added = Math.min(maxStack, remaining);
      next.push({ itemId, quantity: added });
      remaining -= added;
    }
    this.slots = next;
    return true;
  }
  removeItem(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);
    if (this.getQuantity(itemId) < quantity) return false;
    let remaining = quantity;
    const next: ItemStack[] = [];
    for (const slot of this.slots) {
      if (slot.itemId !== itemId || remaining === 0) { next.push({ ...slot }); continue; }
      const removed = Math.min(slot.quantity, remaining);
      remaining -= removed;
      if (slot.quantity > removed) next.push({ itemId, quantity: slot.quantity - removed });
    }
    this.slots = next;
    return true;
  }
  applyTransaction(removals: readonly InventoryChange[], additions: readonly InventoryChange[]): boolean {
    const draft = new Inventory(this.catalog, this.capacity);
    draft.slots = this.slots.map((slot) => ({ ...slot }));
    for (const change of removals) if (!draft.removeItem(change.itemId, change.quantity)) return false;
    for (const change of additions) if (!draft.addItem(change.itemId, change.quantity)) return false;
    this.slots = draft.slots;
    return true;
  }
}
