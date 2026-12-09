export interface AutosaveControllerOptions {
  readonly intervalMs?: number;
  readonly onError?: (error: unknown) => void;
}

/** Lifecycle-owned timer for periodic save; it does not own game state. */
export class AutosaveController {
  private timerId: number | undefined;
  private saving = false;
  private disposed = false;
  private readonly save: () => Promise<void>;
  private readonly intervalMs: number;
  private readonly onError: (error: unknown) => void;

  constructor(save: () => Promise<void>, options: AutosaveControllerOptions = {}) {
    this.save = save;
    this.intervalMs = options.intervalMs ?? 60_000;
    this.onError = options.onError ?? (() => undefined);
    if (!Number.isFinite(this.intervalMs) || this.intervalMs <= 0) {
      throw new RangeError("intervalMs harus lebih besar dari 0.");
    }
  }

  start(): void {
    if (this.disposed) throw new Error("AutosaveController sudah dispose.");
    if (this.timerId !== undefined) return;
    this.timerId = globalThis.setInterval(() => {
      void this.saveNow().catch(this.onError);
    }, this.intervalMs);
  }

  async saveNow(): Promise<void> {
    if (this.disposed || this.saving) return;
    this.saving = true;
    try { await this.save(); }
    finally { this.saving = false; }
  }

  stop(): void {
    if (this.timerId === undefined) return;
    globalThis.clearInterval(this.timerId);
    this.timerId = undefined;
  }

  dispose(): void {
    if (this.disposed) return;
    this.stop();
    this.disposed = true;
  }

  get isRunning(): boolean { return this.timerId !== undefined; }
}
