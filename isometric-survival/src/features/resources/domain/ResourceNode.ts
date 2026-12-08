export interface ResourceDrop {
  readonly itemId: string;
  readonly quantity: number;
}

export interface ResourceNodeDefinition {
  readonly id: string;
  readonly resourceType: string;
  readonly totalGatherable: number;
  readonly drops: readonly ResourceDrop[];
}

export interface ResourceNodeSnapshot {
  readonly id: string;
  readonly resourceType: string;
  readonly remaining: number;
  readonly depleted: boolean;
}

export class ResourceNode {
  readonly id: string;
  readonly resourceType: string;
  readonly drops: readonly ResourceDrop[];
  private remainingAmount: number;

  constructor(definition: ResourceNodeDefinition) {
    if (!definition.id.trim() || !definition.resourceType.trim()) {
      throw new Error("Resource node id dan resourceType wajib diisi.");
    }
    if (!Number.isSafeInteger(definition.totalGatherable) || definition.totalGatherable <= 0) {
      throw new RangeError("totalGatherable harus bilangan bulat positif.");
    }
    if (definition.drops.length === 0) throw new Error("Resource node harus memiliki drops.");
    for (const drop of definition.drops) {
      if (!drop.itemId.trim() || !Number.isSafeInteger(drop.quantity) || drop.quantity <= 0) {
        throw new RangeError("Drop harus memiliki itemId dan quantity positif.");
      }
    }
    this.id = definition.id;
    this.resourceType = definition.resourceType;
    this.remainingAmount = definition.totalGatherable;
    this.drops = definition.drops.map((drop) => ({ ...drop }));
  }

  get snapshot(): ResourceNodeSnapshot {
    return {
      id: this.id,
      resourceType: this.resourceType,
      remaining: this.remainingAmount,
      depleted: this.remainingAmount === 0,
    };
  }

  canGather(amount: number): boolean {
    return Number.isSafeInteger(amount) && amount > 0 && this.remainingAmount >= amount;
  }

  take(amount: number): boolean {
    if (!this.canGather(amount)) return false;
    this.remainingAmount -= amount;
    return true;
  }
}
