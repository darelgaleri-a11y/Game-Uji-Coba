import type { SaveEnvelope, SaveRepository } from "../../../core/persistence/SaveContracts";
interface StoredSave { readonly slotId: string; readonly envelope: SaveEnvelope<unknown>; }

/** IndexedDB adapter; domain/application code depends only on SaveRepository. */
export class IndexedDbSaveRepository implements SaveRepository<unknown> {
  private databasePromise: Promise<IDBDatabase> | undefined;
  private readonly databaseName: string;
  private readonly storeName: string;
  private readonly factory: IDBFactory;

  constructor(
    databaseName = "isometric-survival",
    storeName = "save-slots",
    factory: IDBFactory = indexedDB,
  ) {
    if (!databaseName.trim() || !storeName.trim()) throw new Error("Nama database/store wajib diisi.");
    this.databaseName = databaseName;
    this.storeName = storeName;
    this.factory = factory;
  }

  async save(slotId: string, envelope: SaveEnvelope<unknown>): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const completed = this.waitForTransaction(tx);
    tx.objectStore(this.storeName).put({ slotId, envelope } satisfies StoredSave);
    await completed;
  }

  async load(slotId: string): Promise<SaveEnvelope<unknown> | undefined> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readonly");
    const completed = this.waitForTransaction(tx);
    const request = tx.objectStore(this.storeName).get(slotId);
    const result = await this.waitForRequest<StoredSave | undefined>(request);
    await completed;
    return result?.envelope;
  }

  async delete(slotId: string): Promise<void> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readwrite");
    const completed = this.waitForTransaction(tx);
    tx.objectStore(this.storeName).delete(slotId);
    await completed;
  }

  async listSlots(): Promise<readonly string[]> {
    const db = await this.openDatabase();
    const tx = db.transaction(this.storeName, "readonly");
    const completed = this.waitForTransaction(tx);
    const request = tx.objectStore(this.storeName).getAllKeys();
    const keys = await this.waitForRequest<IDBValidKey[]>(request);
    await completed;
    return keys.filter((key): key is string => typeof key === "string").sort();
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
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: "slotId" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("IndexedDB gagal dibuka."));
      request.onblocked = () => reject(new Error("Pembukaan IndexedDB terblokir tab lain."));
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
}
