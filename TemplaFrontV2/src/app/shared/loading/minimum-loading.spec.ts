import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { minimumLoading } from './minimum-loading';

@Component({ template: '' })
class LoadingHost {
  readonly source = signal(false);
  readonly duration = signal(850);
  readonly loading = minimumLoading(this.source, this.duration);
}

describe('minimumLoading', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup() {
    const fixture = TestBed.createComponent(LoadingHost);
    fixture.detectChanges();
    return fixture;
  }

  it('holds skeletons for 850ms from the start, rather than 850ms after the response', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.source.set(true);
    fixture.detectChanges();
    vi.advanceTimersByTime(300);
    host.source.set(false);
    fixture.detectChanges();
    expect(host.loading()).toBe(true);
    vi.advanceTimersByTime(549);
    expect(host.loading()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(host.loading()).toBe(false);
  });

  it('does not add a delay when the request already exceeded the minimum', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.source.set(true);
    fixture.detectChanges();
    vi.advanceTimersByTime(1200);
    host.source.set(false);
    fixture.detectChanges();
    expect(host.loading()).toBe(false);
  });

  it('cancels a pending hide when another request starts', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.source.set(true);
    fixture.detectChanges();
    host.source.set(false);
    fixture.detectChanges();
    vi.advanceTimersByTime(400);
    host.source.set(true);
    fixture.detectChanges();
    vi.advanceTimersByTime(1000);
    expect(host.loading()).toBe(true);
    host.source.set(false);
    fixture.detectChanges();
    expect(host.loading()).toBe(false);
  });

  it('clears loading immediately when minimum delay is zero', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.duration.set(0);
    host.source.set(true);
    fixture.detectChanges();
    host.source.set(false);
    fixture.detectChanges();
    expect(host.loading()).toBe(false);
  });

  it('cleans up its timer when the screen is destroyed', () => {
    const fixture = setup();
    const host = fixture.componentInstance;
    host.source.set(true);
    fixture.detectChanges();
    host.source.set(false);
    fixture.detectChanges();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });
});
