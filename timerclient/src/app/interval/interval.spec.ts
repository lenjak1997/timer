import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { completedRounds, cueFor, formatCountdown, Interval, intervalState } from './interval';

describe('Interval', () => {
  let fixture: ComponentFixture<Interval>;
  let el: HTMLElement;

  const button = (name: string) => el.querySelector<HTMLButtonElement>(`button.${name}`)!;
  const text = (selector: string) => el.querySelector(selector)?.textContent?.trim();
  const input = (name: string) => el.querySelector<HTMLInputElement>(`input.${name}`)!;

  const setInput = (name: string, value: string) => {
    input(name).value = value;
    input(name).dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  const advance = (ms: number) => {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(Interval);
    el = fixture.nativeElement;
    fixture.detectChanges();
    // 10 s work, 5 s rest.
    setInput('work-min', '0');
    setInput('work-sec', '10');
    setInput('rest-min', '0');
    setInput('rest-sec', '5');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the full work time before starting', () => {
    expect(text('.display')).toBe('00:10');
    expect(text('.phase')).toBe('Work');
    expect(text('.round')).toBe('Round 1');
    expect(button('stop').disabled).toBe(true);
    expect(button('reset').disabled).toBe(true);
  });

  it('counts down work, then rest, then repeats with the next round', () => {
    button('start').click();
    advance(3000);
    expect(text('.display')).toBe('00:07');
    expect(text('.phase')).toBe('Work');

    advance(7000);
    expect(text('.phase')).toBe('Rest');
    expect(text('.display')).toBe('00:05');

    advance(5000);
    expect(text('.phase')).toBe('Work');
    expect(text('.round')).toBe('Round 2');
    expect(text('.display')).toBe('00:10');
  });

  it('keeps going until stopped, and resumes from the same point', () => {
    button('start').click();
    advance(32_000);
    expect(text('.round')).toBe('Round 3');

    button('stop').click();
    advance(60_000);
    expect(text('.round')).toBe('Round 3');
    expect(text('.display')).toBe('00:08');

    button('start').click();
    advance(1000);
    expect(text('.display')).toBe('00:07');
  });

  it('locks settings once started and unlocks them on reset', () => {
    button('start').click();
    advance(1000);
    button('stop').click();
    fixture.detectChanges();
    expect(input('work-sec').matches(':disabled')).toBe(true);

    button('reset').click();
    fixture.detectChanges();
    expect(input('work-sec').matches(':disabled')).toBe(false);
    expect(text('.display')).toBe('00:10');
    expect(text('.round')).toBe('Round 1');
  });

  it('cannot start when a time is zero', () => {
    setInput('rest-sec', '0');
    expect(button('start').disabled).toBe(true);
    expect(el.querySelector('.hint')).toBeTruthy();
  });

  it('clamps seconds to 59', () => {
    setInput('work-sec', '75');
    expect(input('work-sec').value).toBe('59');
  });

  describe('saving', () => {
    let http: HttpTestingController;

    const saved = (id: string, body: object) => ({ id, ...body });

    beforeEach(() => {
      http = TestBed.inject(HttpTestingController);
      vi.setSystemTime(new Date('2026-11-19T17:32:05Z'));
    });

    afterEach(() => http.verify());

    /** Starts, runs for `ms`, and stops. */
    const run = (ms: number) => {
      button('start').click();
      advance(ms);
      button('stop').click();
      fixture.detectChanges();
    };

    const save = () => {
      button('save').click();
      fixture.detectChanges();
    };

    it('is disabled before starting and while running', () => {
      expect(button('save').disabled).toBe(true);
      button('start').click();
      advance(1000);
      expect(button('save').disabled).toBe(true);
      button('stop').click();
      fixture.detectChanges();
      expect(button('save').disabled).toBe(false);
    });

    it('sends the session and says when it is saved', () => {
      // Halfway through round 3's work phase: 2 rounds done.
      run(35_000);
      save();

      const req = http.expectOne('/api/sessions');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        startedAt: '2026-11-19T17:32:05.000Z',
        totalMs: 35_000,
        rounds: 2,
        workMs: 10_000,
        restMs: 5_000,
      });
      expect(text('.save-status')).toBe('Saving…');
      expect(button('save').disabled).toBe(true);

      req.flush(saved('abc', req.request.body));
      fixture.detectChanges();
      expect(text('.save-status')).toBe('Saved');
      expect(button('save').disabled).toBe(true);
    });

    it('updates the same session when saved again after resuming', () => {
      run(12_000);
      save();
      const first = http.expectOne('/api/sessions');
      first.flush(saved('abc', first.request.body));

      run(3_000);
      expect(text('.save-status')).toBe('');
      expect(button('save').disabled).toBe(false);
      save();

      const second = http.expectOne('/api/sessions/abc');
      expect(second.request.method).toBe('PUT');
      expect(second.request.body).toEqual(
        expect.objectContaining({
          startedAt: '2026-11-19T17:32:05.000Z',
          totalMs: 15_000,
          rounds: 1,
        }),
      );
      second.flush(saved('abc', second.request.body));
    });

    it('starts a new session after reset', () => {
      run(12_000);
      save();
      const first = http.expectOne('/api/sessions');
      first.flush(saved('abc', first.request.body));

      button('reset').click();
      fixture.detectChanges();
      expect(text('.save-status')).toBe('');

      vi.setSystemTime(new Date('2026-11-19T18:00:00Z'));
      run(4_000);
      save();

      const second = http.expectOne('/api/sessions');
      expect(second.request.method).toBe('POST');
      expect(second.request.body).toEqual(
        expect.objectContaining({
          startedAt: '2026-11-19T18:00:00.000Z',
          totalMs: 4_000,
          rounds: 0,
        }),
      );
      second.flush(saved('def', second.request.body));
    });

    it('shows an error when the request fails, and can try again', () => {
      run(12_000);
      save();
      http.expectOne('/api/sessions').flush(null, { status: 0, statusText: 'Unknown Error' });
      fixture.detectChanges();

      expect(text('.save-status')).toBe("Couldn't save. Is the server running?");
      expect(el.querySelector('.save-status')!.classList).toContain('error');
      expect(button('save').disabled).toBe(false);

      save();
      http.expectOne('/api/sessions').flush(saved('abc', { totalMs: 12_000 }));
    });
  });
});

describe('intervalState', () => {
  it('works first, then rests, then starts a new round', () => {
    expect(intervalState(0, 10_000, 5_000)).toEqual({ phase: 'work', round: 1, remainingMs: 10_000 });
    expect(intervalState(10_000, 10_000, 5_000)).toEqual({ phase: 'rest', round: 1, remainingMs: 5_000 });
    expect(intervalState(16_000, 10_000, 5_000)).toEqual({ phase: 'work', round: 2, remainingMs: 9_000 });
  });
});

describe('completedRounds', () => {
  // 10 s work + 5 s rest = 15 s per cycle.
  it('counts a round once its work phase is finished', () => {
    expect(completedRounds(0, 10_000, 5_000)).toBe(0);
    expect(completedRounds(5_000, 10_000, 5_000)).toBe(0);
    expect(completedRounds(10_000, 10_000, 5_000)).toBe(1);
    expect(completedRounds(12_000, 10_000, 5_000)).toBe(1);
  });

  it('adds up several cycles', () => {
    expect(completedRounds(15_000, 10_000, 5_000)).toBe(1);
    expect(completedRounds(35_000, 10_000, 5_000)).toBe(2);
    expect(completedRounds(40_000, 10_000, 5_000)).toBe(3);
    expect(completedRounds(45_000, 10_000, 5_000)).toBe(3);
  });
});

describe('cueFor', () => {
  const at = (elapsedMs: number) => intervalState(elapsedMs, 10_000, 5_000);

  it('beeps as the display reaches 00:03, 00:02 and 00:01', () => {
    const cues = [];
    for (let ms = 100; ms <= 15_000; ms += 100) {
      cues.push([ms, cueFor(at(ms - 100), at(ms))]);
    }
    expect(cues.filter(([, cue]) => cue !== null)).toEqual([
      [7_000, 'countdown'],
      [8_000, 'countdown'],
      [9_000, 'countdown'],
      [10_000, 'rest'],
      [12_000, 'countdown'],
      [13_000, 'countdown'],
      [14_000, 'countdown'],
      [15_000, 'work'],
    ]);
  });

  it('stays quiet when nothing changes', () => {
    expect(cueFor(at(1_000), at(1_000))).toBeNull();
    expect(cueFor(at(4_000), at(4_500))).toBeNull();
  });
});

describe('formatCountdown', () => {
  it('rounds up to whole seconds', () => {
    expect(formatCountdown(180_000)).toBe('03:00');
    expect(formatCountdown(59_001)).toBe('01:00');
    expect(formatCountdown(400)).toBe('00:01');
  });
});
