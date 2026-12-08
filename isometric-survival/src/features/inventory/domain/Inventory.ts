import type { ItemCatalog } from "./ItemCatalog";

export interface ItemStack {
  readonly itemId: string;
  readonly quantity: number;
}

export interface ItemAmount {
  readonly itemId: string;
  readonly quantity: number;
}

export interface InventoryOptions {
  readonly slotCapacity: number;
}

/**
 * Inventory is an in-memory domain aggregate. Persistence is intentionally
 * deferred to M7; callers receive immutable snapshots.
 */
export class Inventory {
  private readonly catalog: ItemCatalog;
  private readonly slotCapacity: number;
  private stacks: ItemStack[] = [];

  constructor(catalog: ItemCatalog, options: InventoryOptions) {
    if (!Number.isInteger(options.slotCapacity) || options.slotCapacity < 1) {
      throw new RangeError("slotCapacity harus bilangan bulat minimal 1.");
    }
    this.catalog = catalog;
    this.slotCapacity = options.slotCapacity;
  }

  get capacity(): number {
    return this.slotCapacity;
  }

  get usedSlots(): number {
    return this.stacks.length;
  }

  getStacks(): readonly ItemStack[] {
    return this.stacks.map((stack) => ({ ...stack }));
  }

  count(itemId: string): number {
    return this.stacks
      .filter((stack) => stack.itemId === itemId)
      .reduce((total, stack) => total + stack.quantity, 0);
  }

  canAdd(itemId: string, quantity: number): boolean {
    this.assertQuantity(quantity);
    const item = this.catalog.get(itemId);
    const current = this.stacks
      .filter((stack) => stack.itemId === itemId)
      .reduce((total, stack) => total + stack.quantity, 0);
    const freeInExisting = this.stacks
      .filter((stack) => stack.itemId === itemId)
      .reduce((total, stack) => total + (item.maxStack - stack.quantity), 0);
    const remaining = Math.max(0, quantity - freeInExisting);
    const newSlots = Math.ceil(remaining / item.maxStack);
    return current + quantity >= current && this.stacks.length + newSlots <= this.slotCapacity;
  }

  add(itemId: string, quantity: number): boolean {
    return this.applyTransaction([], [{ itemId, quantity }]);
  }

  remove(itemId: string, quantity: number): boolean {
    return this.applyTransaction([{ itemId, quantity }], []);
  }

  has(items: readonly ItemAmount[]): boolean {
    const required = this.aggregate(items);
    for (const [itemId, quantity] of required) {
      if (this.count(itemId) < quantity) return false;
    }
    return true;
  }

  /**
   * Atomically removes ingredients and adds outputs. Inventory remains
   * unchanged if ingredients are missing, definitions are invalid, or output
   * does not fit.
   */
  applyTransaction(
    consumed: readonly ItemAmount[],
    produced: readonly ItemAmount[],
  ): boolean {
    const removeTotals = this.aggregate(consumed);
    const addTotals = this.aggregate(produced);

    for (const [itemId, quantity] of removeTotals) {
      if (this.count(itemId) < quantity) return false;
    }

    const next = this.stacks.map((stack) => ({ ...stack }));
    for (const [itemId, quantity] of removeTotals) {
      let remaining = quantity;
      for (let index = next.length - 1; index >= 0 && remaining > 0; index -= 1) {
        const stack = next[index];
        if (!stack || stack.itemId !== itemId) continue;
        const removed = Math.min(stack.quantity, remaining);
        const nextQuantity = stack.quantity - removed;
        remaining -= removed;
        if (nextQuantity === 0) next.splice(index, 1);
        else next[index] = { itemId, quantity: nextQuantity };
      }
    }

    for (const [itemId, quantity] of addTotals) {
      const definition = this.catalog.get(itemId);
      let remaining = quantity;

      for (let index = 0; index < next.length && remaining > 0; index += 1) {
        const stack = next[index];
        if (!stack || stack.itemId !== itemId) continue;
        const room = definition.maxStack - stack.quantity;
        const added = Math.min(room, remaining);
        next[index] = { itemId, quantity: stack.quantity + added };
        remaining -= added;
      }

      while (remaining > 0) {
        if (next.length >= this.slotCapacity) return false;
        const added = Math.min(definition.maxStack, remaining);
        next.push({ itemId, quantity: added });
        remaining -= added;
      }
    }

    this.stacks = next;
    return true;
  }

  private aggregate(items: readonly ItemAmount[]): Map<string, number> {
    const totals = new Map<string, number>();
    for (const entry of items) {
      this.assertQuantity(entry.quantity);
      this.catalog.get(entry.itemId);
      totals.set(entry.itemId, (totals.get(entry.itemId) ?? 0) + entry.quantity);
    }
    return totals;
  }

  private assertQuantity(quantity: number): void {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new RangeError("quantity harus bilangan bulat positif.");
    }
  }
}
