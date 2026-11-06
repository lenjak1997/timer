import { TestBed } from '@angular/core/testing';
import { ScreenAwake } from './screen-awake';

describe('ScreenAwake', () => {
  let requests: number;
  let releases: number;
  let service: ScreenAwake;

  /** Lets the service's async request/release calls finish. */
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  beforeEach(() => {
    requests = 0;
    releases = 0;
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async () => {
          requests++;
          return {
            addEventListener: () => {},
            release: async () => {
              releases++;
            },
          };
        },
      },
    });
    service = TestBed.inject(ScreenAwake);
  });

  afterEach(() => {
    delete (navigator as { wakeLock?: unknown }).wakeLock;
  });

  it('keeps one lock while any holder needs it', async () => {
    const stopwatch = {};
    const interval = {};

    service.hold(stopwatch);
    service.hold(interval);
    await settle();
    expect(requests).toBe(1);

    service.release(stopwatch);
    await settle();
    expect(releases).toBe(0);

    service.release(interval);
    await settle();
    expect(releases).toBe(1);
  });

  it('ends up released when stopped right after starting', async () => {
    const timer = {};
    service.hold(timer);
    service.release(timer);
    await settle();
    await settle();
    expect(requests).toBe(releases);
  });
});
