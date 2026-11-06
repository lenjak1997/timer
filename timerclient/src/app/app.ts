import { Component, signal, viewChild } from '@angular/core';
import { Interval, StopwatchCommand } from './interval/interval';
import { Timer } from './timer/timer';

export type Mode = 'stopwatch' | 'interval';

@Component({
  imports: [Timer, Interval],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly mode = signal<Mode>('stopwatch');
  private readonly stopwatch = viewChild.required(Timer);

  /** Lets the interval timer drive the stopwatch when they are started together. */
  protected followInterval(command: StopwatchCommand): void {
    this.stopwatch()[command]();
  }
}
