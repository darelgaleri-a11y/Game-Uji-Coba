import { validateItemDefinition, type ItemDefinition } from "./ItemDefinition";

export class ItemCatalog {
  private readonly definitions = new Map<string, ItemDefinition>();

  constructor(items: readonly ItemDefinition[] = []) {
    for (const item of items) this.register(item);
  }

  register(item: ItemDefinition): void {
    validateItemDefinition(item);
    if (this.definitions.has(item.id)) {
      throw new Error(`Item '${item.id}' sudah terdaftar.`);
    }
    this.definitions.set(item.id, Object.freeze({ ...item }));
  }

  get(itemId: string): ItemDefinition {
    const item = this.definitions.get(itemId);
    if (!item) throw new Error(`Item '${itemId}' tidak ditemukan.`);
    return item;
  }

  has(itemId: string): boolean {
    return this.definitions.has(itemId);
  }

  getAll(): readonly ItemDefinition[] {
    return [...this.definitions.values()];
  }
}
