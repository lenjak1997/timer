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
});
