export interface ItemDefinition {
  readonly id: string;
  readonly name: string;
  readonly maxStack: number;
  readonly category: "resource" | "consumable" | "material" | "tool" | "building";
}

export function validateItemDefinition(item: ItemDefinition): void {
  if (item.id.trim().length === 0 || item.name.trim().length === 0) {
    throw new Error("Item id dan name tidak boleh kosong.");
  }
  if (!Number.isInteger(item.maxStack) || item.maxStack < 1) {
    throw new RangeError("maxStack harus bilangan bulat minimal 1.");
  }
}
