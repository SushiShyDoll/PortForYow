/**
 * Pure, testable debounced autosave controller.
 * - Debounces idle saves (default 1,500 ms) with a max-wait ceiling (default 10,000 ms).
 * - Automatically defers while an interactive drag/scrub transaction is open (`isBlocked()`).
 * - Never creates permanent `portfolio_versions` checkpoints on autosave.
 */

export interface AutosaveControllerOptions {
  debounceMs?: number;
  maxWaitMs?: number;
  isBlocked: () => boolean;
  onSave: () => Promise<void> | void;
}

export class AutosaveController {
  private readonly debounceMs: number;
  private readonly maxWaitMs: number;
  private readonly isBlocked: () => boolean;
  private readonly onSave: () => Promise<void> | void;

  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private maxWaitTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private inFlight = false;
  private disposed = false;

  constructor(opts: AutosaveControllerOptions) {
    this.debounceMs = opts.debounceMs ?? 1500;
    this.maxWaitMs = opts.maxWaitMs ?? 10_000;
    this.isBlocked = opts.isBlocked;
    this.onSave = opts.onSave;
  }

  public notifyDirty(): void {
    if (this.disposed) return;
    this.dirty = true;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      void this.tryFlush();
    }, this.debounceMs);

    if (!this.maxWaitTimer) {
      this.maxWaitTimer = setTimeout(() => {
        this.maxWaitTimer = null;
        void this.tryFlush();
      }, this.maxWaitMs);
    }
  }

  public async flushNow(): Promise<void> {
    if (this.disposed) return;
    this.clearTimers();
    await this.tryFlush();
  }

  public cancel(): void {
    this.dirty = false;
    this.clearTimers();
  }

  public dispose(): void {
    this.disposed = true;
    this.cancel();
  }

  public isDirty(): boolean {
    return this.dirty;
  }

  private clearTimers(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.maxWaitTimer) {
      clearTimeout(this.maxWaitTimer);
      this.maxWaitTimer = null;
    }
  }

  private async tryFlush(): Promise<void> {
    if (this.disposed || !this.dirty || this.inFlight) return;

    // Defer cleanly while a drag/scrub transaction is active
    if (this.isBlocked()) {
      this.debounceTimer = setTimeout(() => {
        this.debounceTimer = null;
        void this.tryFlush();
      }, 400);
      return;
    }

    this.clearTimers();
    this.dirty = false;
    this.inFlight = true;
    try {
      await this.onSave();
    } finally {
      this.inFlight = false;
      // If more edits arrived while saving, schedule one clean trailing save
      if (this.dirty && !this.disposed && !this.debounceTimer) {
        this.debounceTimer = setTimeout(() => {
          this.debounceTimer = null;
          void this.tryFlush();
        }, this.debounceMs);
      }
    }
  }
}
