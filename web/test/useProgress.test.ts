import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgress } from '../src/readings/useProgress';

describe('useProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is at rest before it has started', () => {
    const { progress } = useProgress();

    expect(progress.value).toBe(1);
  });

  it('starts at 0, covers most of the way early and comes to rest at 1', () => {
    const { progress, start } = useProgress();

    start();
    expect(progress.value).toBe(0);

    vi.advanceTimersByTime(200);
    expect(progress.value).toBeGreaterThan(0.5);
    expect(progress.value).toBeLessThan(1);

    vi.advanceTimersByTime(1300);
    expect(progress.value).toBe(1);
  });

  it('starts again from 0 when it is started while it runs', () => {
    const { progress, start } = useProgress();
    start();
    vi.advanceTimersByTime(200);

    start();
    expect(progress.value).toBe(0);

    vi.advanceTimersByTime(1500);
    expect(progress.value).toBe(1);
  });

  it('stays at rest with reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    const { progress, start } = useProgress();

    start();

    expect(progress.value).toBe(1);
  });
});
