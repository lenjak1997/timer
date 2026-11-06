import { DOCUMENT, inject, Injectable } from '@angular/core';

/**
 * Keeps the screen from turning off while any timer is running, so the page
 * keeps ticking and beeping (phones pause pages once the screen locks).
 *
 * Each timer calls hold() when it starts and release() when it stops; the
 * screen is kept awake while at least one of them holds it.
 */
@Injectable({ providedIn: 'root' })
export class ScreenAwake {
  private readonly document = inject(DOCUMENT);
  private readonly holders = new Set<object>();
  private sentinel: WakeLockSentinel | null = null;
  private busy = false;

  constructor() {
    // The browser drops the lock whenever the page is hidden; take it again on return.
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') {
        this.update();
      }
    });
  }

  hold(holder: object): void {
    this.holders.add(holder);
    this.update();
  }

  release(holder: object): void {
    this.holders.delete(holder);
    this.update();
  }

  /** Takes or drops the lock until it matches what the holders want. Runs one at a time. */
  private async update(): Promise<void> {
    const wakeLock = this.document.defaultView?.navigator.wakeLock;
    if (!wakeLock || this.busy) {
      return;
    }
    this.busy = true;
    try {
      while ((this.holders.size > 0) !== (this.sentinel !== null)) {
        if (this.sentinel) {
          const sentinel = this.sentinel;
          this.sentinel = null;
          await sentinel.release();
        } else {
          const sentinel = await wakeLock.request('screen');
          sentinel.addEventListener('release', () => {
            if (this.sentinel === sentinel) {
              this.sentinel = null;
            }
          });
          this.sentinel = sentinel;
        }
      }
    } catch {
      // Not allowed right now (e.g. page hidden or low battery); tried again on the next change.
    } finally {
      this.busy = false;
    }
  }
}
