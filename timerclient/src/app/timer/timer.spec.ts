import { ComponentFixture, TestBed } from '@angular/core/testing';
import { formatElapsed, Timer } from './timer';

describe('Timer', () => {
  let fixture: ComponentFixture<Timer>;
  let el: HTMLElement;

  const button = (name: string) => el.querySelector<HTMLButtonElement>(`button.${name}`)!;
  const display = () => el.querySelector('.display')!.textContent!.trim();

  const advance = (ms: number) => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(Timer);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts at zero with only Start enabled', () => {
    expect(display()).toBe('00:00.00');
    expect(button('start').disabled).toBe(false);
    expect(button('stop').disabled).toBe(true);
    expect(button('reset').disabled).toBe(true);
  });

  it('counts while running', () => {
    button('start').click();
    advance(1500);
    expect(display()).toBe('00:01.50');
    expect(button('start').disabled).toBe(true);
    expect(button('stop').disabled).toBe(false);
  });

  it('freezes on stop and continues from the same value on start', () => {
    button('start').click();
    advance(2000);
    button('stop').click();
    advance(5000);
    expect(display()).toBe('00:02.00');

    button('start').click();
    advance(1000);
    expect(display()).toBe('00:03.00');
  });

  it('resets to zero and stops', () => {
    button('start').click();
    advance(3000);
    button('reset').click();
    advance(1000);
    expect(display()).toBe('00:00.00');
    expect(button('start').disabled).toBe(false);
    expect(button('stop').disabled).toBe(true);
  });
});

describe('formatElapsed', () => {
  it('formats minutes, seconds and hundredths', () => {
    expect(formatElapsed(0)).toBe('00:00.00');
    expect(formatElapsed(61_234)).toBe('01:01.23');
  });

  it('adds hours once an hour has passed', () => {
    expect(formatElapsed(3_723_450)).toBe('1:02:03.45');
  });
});
