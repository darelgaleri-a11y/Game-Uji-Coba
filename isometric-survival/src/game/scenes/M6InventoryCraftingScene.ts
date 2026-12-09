import Phaser from "phaser";
import { PlayerController } from "../../features/player/application/PlayerController";
import type { PlayerCoordinatePort, PlayerProjectionPort } from "../../features/player/application/PlayerPorts";
import type { PlayerPosition, PlayerVector } from "../../features/player/domain/Player";
import type { PlayerCollisionPort } from "../../features/player/domain/PlayerMovementSystem";
import { ItemCatalog } from "../../features/items/domain/ItemCatalog";
import { Inventory } from "../../features/inventory/domain/Inventory";
import { ResourceNodeRegistry } from "../../features/resources/domain/ResourceNodeRegistry";
import { ResourceGatheringService } from "../../features/resources/application/ResourceGatheringService";
import { ResourcePlayerWorldAdapter } from "../../features/resources/application/ResourcePlayerWorldAdapter";
import { CraftingService } from "../../features/crafting/application/CraftingService";
import { DEFAULT_RECIPES, RecipeCatalog } from "../../features/crafting/domain/RecipeCatalog";
import { BuildingPlacementService, type BuildingDefinition, type BuildingPlacementPort, type PlacedBuilding } from "../../features/building/application/BuildingPlacementService";
import { PhaserPlayerInputAdapter } from "../../platform/phaser/player/PhaserPlayerInputAdapter";
import { PhaserPlayerView } from "../../platform/phaser/player/PhaserPlayerView";

const SIZE = 16;
const HALF_W = 32;
const HALF_H = 16;
const CENTER = (SIZE - 1) / 2;
const CAMPFIRE: BuildingDefinition = {
  id: "campfire", name: "Api unggun", footprintRadius: 0.45,
  ingredients: [{ itemId: "campfire_kit", quantity: 1 }],
};

class M6World implements PlayerCollisionPort, BuildingPlacementPort {
  readonly nodes = new ResourceNodeRegistry([
    { id: "tree-a", label: "Pohon", resourceItemId: "wood", quantityPerGather: 2, remainingQuantity: 8, position: { x: 4.5, y: 4.5 } },
    { id: "tree-b", label: "Pohon", resourceItemId: "wood", quantityPerGather: 2, remainingQuantity: 8, position: { x: 11.5, y: 4.5 } },
    { id: "rock-a", label: "Bongkahan batu", resourceItemId: "stone", quantityPerGather: 2, remainingQuantity: 8, position: { x: 4.5, y: 11.5 } },
    { id: "rock-b", label: "Bongkahan batu", resourceItemId: "stone", quantityPerGather: 2, remainingQuantity: 8, position: { x: 11.5, y: 11.5 } },
    { id: "fiber-a", label: "Semak serat", resourceItemId: "fiber", quantityPerGather: 1, remainingQuantity: 4, position: { x: 7.5, y: 3.5 } },
    { id: "berry-a", label: "Semak beri", resourceItemId: "berry", quantityPerGather: 2, remainingQuantity: 6, position: { x: 7.5, y: 12.5 } },
  ]);
  private readonly buildings: PlacedBuilding[] = [];
  private readonly scene: Phaser.Scene;
  private readonly project: (position: PlayerPosition) => PlayerPosition;

  constructor(scene: Phaser.Scene, project: (position: PlayerPosition) => PlayerPosition) {
    this.scene = scene;
    this.project = project;
  }

  canOccupy(position: PlayerPosition, radius: number): boolean {
    return position.x - radius >= 0 && position.y - radius >= 0 &&
      position.x + radius <= SIZE - 1 && position.y + radius <= SIZE - 1;
  }
  canPlace(definition: BuildingDefinition, position: PlayerPosition): boolean {
    if (!this.canOccupy(position, definition.footprintRadius)) return false;
    if (this.nodes.getAll().some((node) => !node.depleted &&
      Math.hypot(node.position.x - position.x, node.position.y - position.y) < definition.footprintRadius + 0.45)) return false;
    return !this.buildings.some((building) =>
      Math.hypot(building.position.x - position.x, building.position.y - position.y) < definition.footprintRadius + 0.5);
  }
  place(building: PlacedBuilding): boolean {
    if (this.buildings.some((entry) => entry.id === building.id)) return false;
    this.buildings.push(building);
    const point = this.project(building.position);
    this.scene.add.circle(point.x, point.y - 8, 13, 0xf97316).setStrokeStyle(3, 0x7c2d12).setDepth(point.y + 2);
    return true;
  }
}

class M6Projection implements PlayerProjectionPort, PlayerCoordinatePort {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }
  toWorldDirection(direction: PlayerVector): PlayerVector {
    return { x: direction.x / 64 + direction.y / 32, y: -direction.x / 64 + direction.y / 32 };
  }
  toScreenDirection(direction: PlayerVector): PlayerVector {
    return { x: (direction.x - direction.y) * HALF_W, y: (direction.x + direction.y) * HALF_H };
  }
  project(position: PlayerPosition): PlayerPosition {
    const x = position.x - CENTER; const y = position.y - CENTER;
    return { x: this.scene.scale.width / 2 + (x - y) * HALF_W, y: this.scene.scale.height / 2 + (x + y) * HALF_H };
  }
}

export class M6InventoryCraftingScene extends Phaser.Scene {
  private inventory!: Inventory;
  private gathering!: ResourceGatheringService;
  private crafting!: CraftingService;
  private building!: BuildingPlacementService;
  private controller!: PlayerController;
  private inputAdapter!: PhaserPlayerInputAdapter;
  private playerView!: PhaserPlayerView;
  private projection!: M6Projection;
  private world!: M6World;
  private ground!: Phaser.GameObjects.Graphics;
  private nodeGraphics!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.Text;
  private inventoryText!: Phaser.GameObjects.Text;
  private elapsed = 0;

  constructor() { super({ key: "M6InventoryCraftingScene" }); }

  create(): void {
    this.cameras.main.setBackgroundColor("#101820");
    const catalog = new ItemCatalog();
    this.inventory = new Inventory(catalog, 12);
    this.projection = new M6Projection(this);
    this.world = new M6World(this, (position) => this.projection.project(position));
    this.gathering = new ResourceGatheringService(this.world.nodes, this.inventory);
    this.crafting = new CraftingService(this.inventory, new RecipeCatalog(DEFAULT_RECIPES));
    this.building = new BuildingPlacementService(this.inventory, this.world);

    this.ground = this.add.graphics().setDepth(-10);
    this.nodeGraphics = this.add.graphics().setDepth(1);
    this.drawWorld();

    const playerWorld = new ResourcePlayerWorldAdapter(this.world, this.world.nodes, this.gathering);
    this.controller = new PlayerController({
      id: "player-1", spawn: { x: 7.5, y: 7.5 }, movementSpeed: 4,
      collisionRadius: 0.22, interactionRadius: 1.5,
    }, playerWorld, this.projection);
    this.inputAdapter = new PhaserPlayerInputAdapter(this);
    this.playerView = new PhaserPlayerView(this, this.projection);

    this.add.text(12, 10,
      "M6 SURVIVAL PLAYGROUND\nWASD / joystick: bergerak | E / Space / tombol: gather\n1: kapak (3 kayu + 2 batu + 1 serat) | 2: kit api unggun (5 kayu + 3 batu)\nB: bangun api unggun setelah membuat kit",
      { fontFamily: "Arial", fontSize: "12px", color: "#f8fafc", backgroundColor: "#0f172acc", padding: { x: 8, y: 6 }, lineSpacing: 3 },
    ).setScrollFactor(0).setDepth(10000);
    this.status = this.add.text(12, 112, "Dekati node berwarna dan tekan E untuk mengumpulkan.", {
      fontFamily: "Arial", fontSize: "13px", color: "#fde68a", backgroundColor: "#0f172acc", padding: { x: 8, y: 5 },
    }).setScrollFactor(0).setDepth(10000);
    this.inventoryText = this.add.text(12, 140, "", {
      fontFamily: "Arial", fontSize: "12px", color: "#bbf7d0", backgroundColor: "#0f172acc", padding: { x: 8, y: 5 },
    }).setScrollFactor(0).setDepth(10000);

    this.input.keyboard?.on("keydown-ONE", this.handleCraftAxe, this);
    this.input.keyboard?.on("keydown-TWO", this.handleCraftCampfire, this);
    this.input.keyboard?.on("keydown-B", this.handleBuild, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.refreshInventory();
    this.playerView.update(this.controller.getSnapshot(), 0);
  }

  override update(time: number, delta: number): void {
    this.elapsed = time / 1000;
    const input = this.inputAdapter.readFrame();
    const player = this.controller.update(input.movement, delta / 1000);
    this.playerView.update(player, this.elapsed);
    if (input.interactPressed) {
      const result = this.controller.interact();
      if (result.status === "interacted") {
        const gathered = this.world.nodes.get(result.target.id);
        const label = gathered ? result.target.label : result.target.label;
        this.status.setText(`Berhasil mengumpulkan: ${label}`);
      } else if (result.status === "rejected") {
        this.status.setText(`Tidak dapat mengumpulkan: ${result.target.label}`);
      } else {
        this.status.setText("Tidak ada sumber daya dalam jangkauan.");
      }
      this.refreshInventory();
      this.redrawNodes();
    }
  }

  private handleCraftAxe(): void {
    const result = this.crafting.craft("stone_axe");
    this.status.setText(result.status === "crafted" ? "Kapak batu berhasil dibuat." : this.resultMessage(result.status));
    this.refreshInventory();
  }
  private handleCraftCampfire(): void {
    const result = this.crafting.craft("campfire_kit");
    this.status.setText(result.status === "crafted" ? "Kit api unggun berhasil dibuat." : this.resultMessage(result.status));
    this.refreshInventory();
  }
  private handleBuild(): void {
    const player = this.controller.getSnapshot();
    const position = { x: player.position.x + 1, y: player.position.y + 0.5 };
    const result = this.building.place(CAMPFIRE, position, `campfire-${Math.floor(this.elapsed * 1000)}`);
    this.status.setText(result.status === "placed" ? "Api unggun berhasil dibangun." : `Gagal membangun: ${result.status}`);
    this.refreshInventory();
  }
  private resultMessage(status: string): string {
    if (status === "missing-ingredients") return "Bahan crafting belum cukup.";
    if (status === "inventory-full") return "Inventory penuh.";
    return "Resep tidak ditemukan.";
  }
  private refreshInventory(): void {
    const slots = this.inventory.getSnapshot().slots;
    this.inventoryText.setText(`Inventory ${slots.length}/12: ${slots.map((slot) => `${slot.itemId} x${slot.quantity}`).join(" | ") || "kosong"}`);
  }
  private drawWorld(): void {
    this.ground.clear();
    for (let x = 0; x < SIZE; x += 1) for (let y = 0; y < SIZE; y += 1) {
      const p = this.projection.project({ x, y });
      this.ground.fillStyle((x + y) % 2 === 0 ? 0x29483b : 0x315443, 1);
      this.ground.lineStyle(1, 0x456b54, 0.7);
      this.ground.beginPath();
      this.ground.moveTo(p.x, p.y - HALF_H); this.ground.lineTo(p.x + HALF_W, p.y);
      this.ground.lineTo(p.x, p.y + HALF_H); this.ground.lineTo(p.x - HALF_W, p.y);
      this.ground.closePath(); this.ground.fillPath(); this.ground.strokePath();
    }
    this.redrawNodes();
  }
  private redrawNodes(): void {
    this.nodeGraphics.clear();
    for (const node of this.world.nodes.getAll()) {
      const p = this.projection.project(node.position);
      const color = node.depleted ? 0x475569 : node.resourceItemId === "wood" ? 0x22c55e :
        node.resourceItemId === "stone" ? 0x94a3b8 : node.resourceItemId === "fiber" ? 0xa3e635 : 0xf472b6;
      this.nodeGraphics.fillStyle(color, 1); this.nodeGraphics.fillCircle(p.x, p.y - 8, 8);
      this.nodeGraphics.lineStyle(2, 0x0f172a, 1); this.nodeGraphics.strokeCircle(p.x, p.y - 8, 8);
    }
  }
  private handleResize(): void { this.drawWorld(); }
  private handleShutdown(): void {
    this.input.keyboard?.off("keydown-ONE", this.handleCraftAxe, this);
    this.input.keyboard?.off("keydown-TWO", this.handleCraftCampfire, this);
    this.input.keyboard?.off("keydown-B", this.handleBuild, this);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.inputAdapter.dispose();
    this.playerView.dispose();
  }
}
