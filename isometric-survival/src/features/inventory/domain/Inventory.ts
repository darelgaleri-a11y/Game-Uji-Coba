
import { ItemCatalog } from "./ItemCatalog";

export interface ItemStack {
  readonly itemId: string;
  readonly quantity: number;
}

export interface InventoryChange {
  readonly itemId: string;
  readonly quantity: number;
}

// Kompatibilitas dengan BuildingBlueprint dan CraftingRecipe lama.
export type ItemAmount = InventoryChange;

export interface InventorySnapshot {
  readonly capacity: number;
  readonly slots: readonly ItemStack[];
}

export interface InventoryOptions {
  readonly slotCapacity: number;
}

function validateQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new RangeError("Quantity harus bilangan bulat positif.");
  }
}

export class Inventory {
  private readonly catalog: ItemCatalog;
  private readonly capacity: number;
  private slots: ItemStack[] = [];

  constructor(
    catalog: ItemCatalog,
    capacityOrOptions: number | InventoryOptions = 20,
  ) {
    this.catalog = catalog;
    this.capacity = typeof capacityOrOptions === "number"
      ? capacityOrOptions
      : capacityOrOptions.slotCapacity;

    if (!Number.isSafeInteger(this.capacity) || this.capacity <= 0) {
      throw new RangeError("Kapasitas harus bilangan bulat positif.");
    }
  }

  getSnapshot(): InventorySnapshot {
    return {
      capacity: this.capacity,
      slots: this.slots.map((slot) => ({ ...slot })),
    };
  }

  getQuantity(itemId: string): number {
    return this.slots
      .filter((slot) => slot.itemId === itemId)
      .reduce((sum, slot) => sum + slot.quantity, 0);
  }

  // API lama untuk BuildingService.
  count(itemId: string): number {
    return this.getQuantity(itemId);
  }

  has(amounts: readonly ItemAmount[]): boolean {
    const required = new Map<string, number>();

    for (const amount of amounts) {
      if (!this.catalog.has(amount.itemId)) return false;
      if (!Number.isSafeInteger(amount.quantity) || amount.quantity <= 0) {
        return false;
      }

      required.set(
        amount.itemId,
        (required.get(amount.itemId) ?? 0) + amount.quantity,
      );
    }

    for (const [itemId, quantity] of required) {
      if (this.getQuantity(itemId) < quantity) return false;
    }

    return true;
  }

  canAdd(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);

    if (!this.catalog.has(itemId)) return false;

    const maxStack = this.catalog.get(itemId).maxStack;

    const availableRoom = this.slots
      .filter((slot) => slot.itemId === itemId)
      .reduce(
        (sum, slot) => sum + maxStack - slot.quantity,
        0,
      );

    const newSlots = Math.ceil(
      Math.max(0, quantity - availableRoom) / maxStack,
    );

    return this.slots.length + newSlots <= this.capacity;
  }

  addItem(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);

    if (!this.canAdd(itemId, quantity)) return false;

    const maxStack = this.catalog.get(itemId).maxStack;
    const next = this.slots.map((slot) => ({ ...slot }));
    let remaining = quantity;

    for (let i = 0; i < next.length && remaining > 0; i += 1) {
      const slot = next[i];

      if (!slot || slot.itemId !== itemId) continue;

      const added = Math.min(
        maxStack - slot.quantity,
        remaining,
      );

      next[i] = {
        itemId,
        quantity: slot.quantity + added,
      };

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

  // API lama untuk kompatibilitas.
  add(itemId: string, quantity: number): boolean {
    return this.addItem(itemId, quantity);
  }

  removeItem(itemId: string, quantity: number): boolean {
    validateQuantity(quantity);

    if (this.getQuantity(itemId) < quantity) return false;

    let remaining = quantity;
    const next: ItemStack[] = [];

    for (const slot of this.slots) {
      if (slot.itemId !== itemId || remaining === 0) {
        next.push({ ...slot });
        continue;
      }

      const removed = Math.min(slot.quantity, remaining);
      remaining -= removed;

      if (slot.quantity > removed) {
        next.push({
          itemId,
          quantity: slot.quantity - removed,
        });
      }
    }

    this.slots = next;
    return true;
  }

  applyTransaction(
    removals: readonly InventoryChange[],
    additions: readonly InventoryChange[],
  ): boolean {
    const draft = new Inventory(this.catalog, this.capacity);

    draft.slots = this.slots.map((slot) => ({ ...slot }));

    for (const change of removals) {
      if (!draft.removeItem(change.itemId, change.quantity)) {
        return false;
      }
    }

    for (const change of additions) {
      if (!draft.addItem(change.itemId, change.quantity)) {
        return false;
      }
    }

    this.slots = draft.slots;
    return true;
  }
}
