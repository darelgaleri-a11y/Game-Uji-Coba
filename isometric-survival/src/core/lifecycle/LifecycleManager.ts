
import type { Unsubscribe } from "../events/TypedEventBus";

export type CleanupTask = () => void | Promise<void>;

type LifecycleStatus = "active" | "disposing" | "disposed";

export class LifecycleManager {
  private readonly cleanups: CleanupTask[] = [];

  private status: LifecycleStatus = "active";

  private disposalPromise: Promise<void> | undefined;

  register(cleanup: CleanupTask): Unsubscribe {
    if (this.status !== "active") {
      throw new Error(
        "Tidak dapat mendaftarkan cleanup setelah disposal dimulai.",
      );
    }

    this.cleanups.push(cleanup);

    return () => {
      const index = this.cleanups.indexOf(cleanup);

      if (index !== -1) {
        this.cleanups.splice(index, 1);
      }
    };
  }

  dispose(): Promise<void> {
    if (this.disposalPromise) {
      return this.disposalPromise;
    }

    this.status = "disposing";
    this.disposalPromise = this.runCleanup();

    return this.disposalPromise;
  }

  private async runCleanup(): Promise<void> {
    const tasks = this.cleanups.splice(0).reverse();

    const errors: unknown[] = [];

    for (const cleanup of tasks) {
      try {
        await cleanup();
      } catch (error) {
        errors.push(error);
      }
    }

    this.status = "disposed";

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        "Satu atau lebih proses cleanup gagal.",
      );
    }
  }

  get isDisposed(): boolean {
    return this.status === "disposed";
  }

  get isDisposing(): boolean {
    return this.status === "disposing";
  }

  get registeredCount(): number {
    return this.cleanups.length;
  }
}
