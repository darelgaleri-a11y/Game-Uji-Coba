export interface PerformanceManagerOptions {
  readonly targetFps?: number;
  readonly sampleSize?: number;
  readonly now?: () => number;
}

export interface PerformanceSnapshot {
  readonly fps: number;
  readonly averageFrameTimeMs: number;
  readonly p95FrameTimeMs: number;
  readonly frameCount: number;
  readonly slowFrameCount: number;
  readonly sampleCount: number;
  readonly targetFps: number;
  readonly targetFrameTimeMs: number;
}

function defaultClock(): number {
  if (typeof globalThis.performance !== "undefined") {
    return globalThis.performance.now();
  }

  return Date.now();
}

export class PerformanceManager {
  private readonly samples: number[] = [];

  private readonly targetFps: number;

  private readonly sampleSize: number;

  private readonly now: () => number;

  private frameStartedAt: number | undefined;

  private totalFrameCount = 0;

  private totalSlowFrameCount = 0;

  constructor(options: PerformanceManagerOptions = {}) {
    this.targetFps = options.targetFps ?? 30;
    this.sampleSize = options.sampleSize ?? 120;
    this.now = options.now ?? defaultClock;

    if (!Number.isFinite(this.targetFps) || this.targetFps <= 0) {
      throw new Error("targetFps harus berupa angka lebih besar dari 0.");
    }

    if (
      !Number.isInteger(this.sampleSize) ||
      this.sampleSize <= 0
    ) {
      throw new Error("sampleSize harus berupa bilangan bulat positif.");
    }
  }

  beginFrame(): void {
    if (this.frameStartedAt !== undefined) {
      throw new Error("Frame sebelumnya belum diselesaikan.");
    }

    const timestamp = this.now();

    if (!Number.isFinite(timestamp)) {
      throw new Error("Clock menghasilkan timestamp yang tidak valid.");
    }

    this.frameStartedAt = timestamp;
  }

  endFrame(): number {
    if (this.frameStartedAt === undefined) {
      throw new Error("beginFrame() harus dipanggil sebelum endFrame().");
    }

    const startedAt = this.frameStartedAt;
    this.frameStartedAt = undefined;

    const duration = this.now() - startedAt;

    this.recordFrameTime(duration);

    return duration;
  }

  recordFrameTime(durationMs: number): void {
    if (!Number.isFinite(durationMs) || durationMs < 0) {
      throw new Error(
        "Durasi frame harus berupa angka finite dan tidak negatif.",
      );
    }

    this.samples.push(durationMs);

    if (this.samples.length > this.sampleSize) {
      this.samples.shift();
    }

    this.totalFrameCount += 1;

    if (durationMs > 1000 / this.targetFps) {
      this.totalSlowFrameCount += 1;
    }
  }

  getSnapshot(): PerformanceSnapshot {
    const sampleCount = this.samples.length;

    if (sampleCount === 0) {
      return {
        fps: 0,
        averageFrameTimeMs: 0,
        p95FrameTimeMs: 0,
        frameCount: this.totalFrameCount,
        slowFrameCount: this.totalSlowFrameCount,
        sampleCount: 0,
        targetFps: this.targetFps,
        targetFrameTimeMs: 1000 / this.targetFps,
      };
    }

    const total = this.samples.reduce(
      (sum, duration) => sum + duration,
      0,
    );

    const averageFrameTimeMs = total / sampleCount;

    const sortedSamples = [...this.samples].sort(
      (left, right) => left - right,
    );

    const p95Index = Math.ceil(sampleCount * 0.95) - 1;
    const p95FrameTimeMs = sortedSamples[p95Index] ?? 0;

    return {
      fps:
        averageFrameTimeMs > 0
          ? 1000 / averageFrameTimeMs
          : 0,
      averageFrameTimeMs,
      p95FrameTimeMs,
      frameCount: this.totalFrameCount,
      slowFrameCount: this.totalSlowFrameCount,
      sampleCount,
      targetFps: this.targetFps,
      targetFrameTimeMs: 1000 / this.targetFps,
    };
  }

  reset(): void {
    this.samples.length = 0;
    this.totalFrameCount = 0;
    this.totalSlowFrameCount = 0;
    this.frameStartedAt = undefined;
  }
}
