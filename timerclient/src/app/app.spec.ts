import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('should render the timer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Timer');
    expect(compiled.querySelector('app-timer')).toBeTruthy();
  });

  it('switches between stopwatch and interval', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const stopwatch = el.querySelector<HTMLElement>('app-timer')!;
    const interval = el.querySelector<HTMLElement>('app-interval')!;
    expect(stopwatch.hidden).toBe(false);
    expect(interval.hidden).toBe(true);

    el.querySelector<HTMLButtonElement>('.mode-interval')!.click();
    await fixture.whenStable();
    expect(stopwatch.hidden).toBe(true);
    expect(interval.hidden).toBe(false);
  });

  describe('History tab', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('links to the History app, but not while a timer runs', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const history = el.querySelector<HTMLAnchorElement>('a.mode-history')!;
      const click = (selector: string) => {
        el.querySelector<HTMLButtonElement>(selector)!.click();
        fixture.detectChanges();
      };

      expect(history.getAttribute('href')).toBe('history/');
      expect(history.getAttribute('aria-disabled')).toBe('false');

      click('app-timer .start');
      expect(history.hasAttribute('href')).toBe(false);
      expect(history.getAttribute('aria-disabled')).toBe('true');
      click('app-timer .stop');
      expect(history.getAttribute('href')).toBe('history/');

      click('.mode-interval');
      click('app-interval .start');
      expect(history.hasAttribute('href')).toBe(false);
      click('app-interval .stop');
      expect(history.getAttribute('href')).toBe('history/');
    });
  });

  describe('Start + stopwatch', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('runs the stopwatch along with the interval, and Stop and Reset control both', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const click = (selector: string) => {
        el.querySelector<HTMLButtonElement>(selector)!.click();
        fixture.detectChanges();
      };
      const advance = (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
      };
      const stopwatchTime = () => el.querySelector('app-timer .display')!.textContent!.trim();

      click('.mode-interval');
      click('app-interval .start-both');
      advance(2000);
      expect(stopwatchTime()).toBe('00:02.00');
      expect(el.querySelector('app-interval .linked')!.classList).not.toContain('off');
      expect(el.querySelector('app-interval .stopwatch-time')!.textContent!.trim()).toBe('Stopwatch 00:02.00');

      click('app-interval .stop');
      advance(3000);
      expect(stopwatchTime()).toBe('00:02.00');

      click('app-interval .start');
      advance(1000);
      expect(stopwatchTime()).toBe('00:03.00');

      click('app-interval .reset');
      expect(stopwatchTime()).toBe('00:00.00');
      expect(el.querySelector('app-interval .linked')!.classList).toContain('off');
      expect(el.querySelector('app-interval .stopwatch-time')!.classList).toContain('off');
    });

    it('leaves the stopwatch alone when the interval is started on its own', () => {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      el.querySelector<HTMLButtonElement>('app-interval .start')!.click();
      vi.advanceTimersByTime(2000);
      fixture.detectChanges();
      expect(el.querySelector('app-timer .display')!.textContent!.trim()).toBe('00:00.00');
    });
  });
});
