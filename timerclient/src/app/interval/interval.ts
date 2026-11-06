import { Component, computed, DestroyRef, inject, input, output, signal, WritableSignal } from '@angular/core';

import { ScreenAwake } from '../screen-awake/screen-awake';

const TICK_MS = 100;

export type Phase = 'work' | 'rest';

/** What the stopwatch should do to follow this interval timer. */
export type StopwatchCommand = 'start' | 'stop' | 'reset';

export interface IntervalState {
  phase: Phase;
  /** 1-based count of work/rest cycles. */
  round: number;
  /** Milliseconds left of the current phase. */
  remainingMs: number;
}

/** Works out where in the repeating work/rest cycle we are after `elapsedMs`. */
export function intervalState(elapsedMs: number, workMs: number, restMs: number): IntervalState {
  const cycleMs = workMs + restMs;
  const round = Math.floor(elapsedMs / cycleMs) + 1;
  const inCycle = elapsedMs % cycleMs;
  return inCycle < workMs
    ? { phase: 'work', round, remainingMs: workMs - inCycle }
    : { phase: 'rest', round, remainingMs: cycleMs - inCycle };
}

/** A sound to play: a new work or rest phase starting, or a countdown tick near the end of one. */
export type Cue = Phase | 'countdown';

/** Seconds before the end of a phase that get a countdown beep. */
const COUNTDOWN_SECONDS = 3;

/** Decides which sound, if any, to play when time moves from `before` to `after`. */
export function cueFor(before: IntervalState, after: IntervalState): Cue | null {
  if (after.phase !== before.phase || after.round !== before.round) {
    return after.phase;
  }
  const secondsLeft = Math.ceil(after.remainingMs / 1000);
  const changed = secondsLeft !== Math.ceil(before.remainingMs / 1000);
  return changed && secondsLeft >= 1 && secondsLeft <= COUNTDOWN_SECONDS ? 'countdown' : null;
}

/** Formats a countdown as mm:ss, rounding up so it shows 00:01 until the very end. */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(Math.floor(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
}

@Component({
  selector: 'app-interval',
  templateUrl: './interval.html',
  styleUrl: './interval.css',
})
export class Interval {
  private accumulatedMs = 0;
  private startedAt: number | null = null;
  private intervalId: ReturnType<typeof setInterval> | undefined;
  private audio: AudioContext | undefined;

  protected readonly workMin = signal(3);
  protected readonly workSec = signal(0);
  protected readonly restMin = signal(1);
  protected readonly restSec = signal(0);

  protected readonly workMs = computed(() => (this.workMin() * 60 + this.workSec()) * 1000);
  protected readonly restMs = computed(() => (this.restMin() * 60 + this.restSec()) * 1000);
  protected readonly valid = computed(() => this.workMs() > 0 && this.restMs() > 0);

  /**
   * Asks the stopwatch to follow this timer. Emitted while the two are linked,
   * which happens with "Start + stopwatch" and lasts until reset.
   */
  readonly stopwatch = output<StopwatchCommand>();
  protected readonly linked = signal(false);
  /** The stopwatch's current time, shown under the countdown while linked. */
  readonly stopwatchTime = input('');

  protected readonly elapsedMs = signal(0);
  protected readonly running = signal(false);
  /** Settings are locked once a session has started, until reset. */
  protected readonly locked = computed(() => this.running() || this.elapsedMs() > 0);

  protected readonly state = computed(() =>
    intervalState(this.elapsedMs(), this.workMs(), this.restMs()),
  );
  protected readonly display = computed(() => formatCountdown(this.state().remainingMs));

  private readonly screenAwake = inject(ScreenAwake);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.intervalId);
      this.screenAwake.release(this);
      this.audio?.close();
    });
  }

  start(): void {
    if (this.running() || !this.valid()) {
      return;
    }
    // Create audio on a user gesture so browsers allow it to play later.
    this.audio ??= typeof AudioContext !== 'undefined' ? new AudioContext() : undefined;
    // iPhones suspend audio when the page is in the background; wake it up again.
    void this.audio?.resume();
    if (this.elapsedMs() === 0) {
      this.play('work');
    }
    this.startedAt = Date.now();
    this.running.set(true);
    this.screenAwake.hold(this);
    this.intervalId = setInterval(() => this.tick(), TICK_MS);
    if (this.linked()) {
      this.stopwatch.emit('start');
    }
  }

  /** Starts this timer and the stopwatch together; Stop and Reset then control both. */
  startWithStopwatch(): void {
    if (this.running() || !this.valid()) {
      return;
    }
    this.linked.set(true);
    this.start();
  }

  stop(): void {
    if (!this.running()) {
      return;
    }
    this.tick();
    this.accumulatedMs = this.elapsedMs();
    this.startedAt = null;
    clearInterval(this.intervalId);
    this.running.set(false);
    this.screenAwake.release(this);
    if (this.linked()) {
      this.stopwatch.emit('stop');
    }
  }

  reset(): void {
    clearInterval(this.intervalId);
    this.accumulatedMs = 0;
    this.startedAt = null;
    this.running.set(false);
    this.screenAwake.release(this);
    this.elapsedMs.set(0);
    if (this.linked()) {
      this.stopwatch.emit('reset');
      this.linked.set(false);
    }
  }

  protected setValue(target: WritableSignal<number>, event: Event, max: number): void {
    const value = Math.floor(Number((event.target as HTMLInputElement).value));
    target.set(Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0);
  }

  private tick(): void {
    if (this.startedAt === null) {
      return;
    }
    const before = this.state();
    this.elapsedMs.set(this.accumulatedMs + Date.now() - this.startedAt);
    const after = this.state();
    const cue = cueFor(before, after);
    if (cue) {
      this.play(cue);
    }
  }

  /**
   * Beeps (and vibrates where supported): two high beeps when work starts, one low beep when
   * rest starts, and a short click for each of the last seconds of a phase.
   */
  private play(cue: Cue): void {
    const sound = SOUNDS[cue];
    navigator.vibrate?.(sound.vibrate);
    const ctx = this.audio;
    if (!ctx) {
      return;
    }
    for (const offset of sound.beeps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = sound.frequency;
      gain.gain.value = 0.3;
      osc.connect(gain).connect(ctx.destination);
      const at = ctx.currentTime + offset;
      osc.start(at);
      osc.stop(at + sound.length);
    }
  }
}

const SOUNDS: Record<Cue, { frequency: number; beeps: number[]; length: number; vibrate: number[] }> = {
  work: { frequency: 880, beeps: [0, 0.3], length: 0.2, vibrate: [200, 100, 200] },
  rest: { frequency: 440, beeps: [0], length: 0.2, vibrate: [500] },
  countdown: { frequency: 660, beeps: [0], length: 0.08, vibrate: [80] },
};
