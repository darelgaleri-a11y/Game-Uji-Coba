import type { ContentPackRepository, StoredContentPack } from "../../../features/content-packs/domain/ContentPackContracts";
interface PackRecord {
  readonly key: string; readonly type: "pack"; readonly packId: string;
  readonly version: string; readonly pack: StoredContentPack;
}
interface ActiveRecord {
  readonly key: string; readonly type: "active"; readonly packId: string;
  readonly version: string; readonly activatedAt: number;
}
export class IndexedDbContentPackRepository implements ContentPackRepository {
  private databasePromise: Promise<IDBDatabase> | undefined;
  private readonly databaseName: string;
  private readonly storeName: string;
  private readonly factory: IDBFactory;

  constructor(
    databaseName = "isometric-survival-content-packs",
    storeName = "content-packs",
    factory: IDBFactory = indexedDB,
  ) {
    if (!databaseName.trim() || !storeName.trim()) throw new Error("Nama database/store content pack wajib diisi.");
    this.databaseName = databaseName;
    this.storeName = storeName;
    this.factory = factory;
  }
  async getActive(packId: string): Promise<StoredContentPack | undefined> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readonly");
    const done = this.waitForTransaction(tx);
    const store = tx.objectStore(this.storeName);
    const active = await this.waitForRequest<ActiveRecord | undefined>(store.get(this.activeKey(packId)));
    if (!active) { await done; return undefined; }
    const record = await this.waitForRequest<PackRecord | undefined>(store.get(this.packKey(packId, active.version)));
    await done;
    return record?.type === "pack" ? { ...record.pack, activatedAt: active.activatedAt } : undefined;
  }
  async getStaged(packId: string, version: string): Promise<StoredContentPack | undefined> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readonly");
    const done = this.waitForTransaction(tx);
    const record = await this.waitForRequest<PackRecord | undefined>(tx.objectStore(this.storeName).get(this.packKey(packId, version)));
    await done;
    return record?.type === "pack" ? record.pack : undefined;
  }
  async stage(pack: StoredContentPack): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const done = this.waitForTransaction(tx);
    tx.objectStore(this.storeName).put({
      key: this.packKey(pack.manifest.id, pack.manifest.version),
      type: "pack", packId: pack.manifest.id, version: pack.manifest.version, pack,
    } satisfies PackRecord);
    await done;
  }
  async activate(packId: string, version: string, activatedAt: number): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const done = this.waitForTransaction(tx);
    const store = tx.objectStore(this.storeName);
    const staged = await this.waitForRequest<PackRecord | undefined>(store.get(this.packKey(packId, version)));
    if (!staged || staged.type !== "pack") {
      await done;
      throw new Error(`Staged content pack "${packId}@${version}" tidak ditemukan.`);
    }
    const active: ActiveRecord = {
      key: this.activeKey(packId), type: "active", packId, version, activatedAt,
    };
    store.put(active);
    await done;
  }
  async restoreActive(packId: string, previous: StoredContentPack | undefined): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const done = this.waitForTransaction(tx);
    const store = tx.objectStore(this.storeName);
    if (!previous) {
      store.delete(this.activeKey(packId));
    } else {
      store.put({
        key: this.packKey(packId, previous.manifest.version),
        type: "pack", packId, version: previous.manifest.version, pack: previous,
      } satisfies PackRecord);
      store.put({
        key: this.activeKey(packId), type: "active", packId,
        version: previous.manifest.version, activatedAt: previous.activatedAt ?? Date.now(),
      } satisfies ActiveRecord);
    }
    await done;
  }
  async discardStaged(packId: string, version: string): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const done = this.waitForTransaction(tx);
    const store = tx.objectStore(this.storeName);
    const active = await this.waitForRequest<ActiveRecord | undefined>(store.get(this.activeKey(packId)));
    if (active?.version !== version) store.delete(this.packKey(packId, version));
    await done;
  }
  async close(): Promise<void> {
    if (!this.databasePromise) return;
    const db = await this.databasePromise;
    db.close();
    this.databasePromise = undefined;
  }
  private openDatabase(): Promise<IDBDatabase> {
    if (this.databasePromise) return this.databasePromise;
    this.databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      let request: IDBOpenDBRequest;
      try { request = this.factory.open(this.databaseName, 1); }
      catch (error) { reject(error); return; }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(this.storeName)) {
          request.result.createObjectStore(this.storeName, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("IndexedDB gagal dibuka."));
      request.onblocked = () => reject(new Error("Pembukaan IndexedDB content pack terblokir."));
    }).catch((error: unknown) => {
      this.databasePromise = undefined;
      throw error;
    });
    return this.databasePromise;
  }
  private waitForRequest<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Operasi IndexedDB gagal."));
    });
  }
  private waitForTransaction(tx: IDBTransaction): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Transaksi IndexedDB gagal."));
      tx.onabort = () => reject(tx.error ?? new Error("Transaksi IndexedDB dibatalkan."));
    });
  }
  private packKey(packId: string, version: string): string { return `pack:${packId}@${version}`; }
  private activeKey(packId: string): string { return `active:${packId}`; }
}
