import { Component, computed, DestroyRef, inject, signal } from '@angular/core';

import { ScreenAwake } from '../screen-awake/screen-awake';

const TICK_MS = 10;

@Component({
  selector: 'app-timer',
  templateUrl: './timer.html',
  styleUrl: './timer.css',
})
export class Timer {
  /** Time accumulated by earlier start/stop runs, in milliseconds. */
  private accumulatedMs = 0;
  /** Date.now() when the current run started, or null when stopped. */
  private startedAt: number | null = null;
  private intervalId: ReturnType<typeof setInterval> | undefined;

  protected readonly elapsedMs = signal(0);
  private readonly runningState = signal(false);
  /** Whether the timer is ticking. Read by the app shell to lock the History tab. */
  readonly running = this.runningState.asReadonly();
  readonly display = computed(() => formatElapsed(this.elapsedMs()));

  private readonly screenAwake = inject(ScreenAwake);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.intervalId);
      this.screenAwake.release(this);
    });
  }

  start(): void {
    if (this.running()) {
      return;
    }
    this.startedAt = Date.now();
    this.runningState.set(true);
    this.screenAwake.hold(this);
    this.intervalId = setInterval(() => this.tick(), TICK_MS);
  }

  stop(): void {
    if (!this.running()) {
      return;
    }
    this.tick();
    this.accumulatedMs = this.elapsedMs();
    this.startedAt = null;
    clearInterval(this.intervalId);
    this.runningState.set(false);
    this.screenAwake.release(this);
  }

  reset(): void {
    clearInterval(this.intervalId);
    this.accumulatedMs = 0;
    this.startedAt = null;
    this.runningState.set(false);
    this.screenAwake.release(this);
    this.elapsedMs.set(0);
  }

  private tick(): void {
    if (this.startedAt !== null) {
      this.elapsedMs.set(this.accumulatedMs + Date.now() - this.startedAt);
    }
  }
}

/** Formats milliseconds as mm:ss.cc, or h:mm:ss.cc once an hour has passed. */
export function formatElapsed(ms: number): string {
  const centis = Math.floor(ms / 10) % 100;
  const totalSeconds = Math.floor(ms / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n: number) => n.toString().padStart(2, '0');
  const base = `${pad(minutes)}:${pad(seconds)}.${pad(centis)}`;
  return hours > 0 ? `${hours}:${base}` : base;
}
