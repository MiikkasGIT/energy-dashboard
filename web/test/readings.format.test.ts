import { describe, expect, it } from 'vitest';
import { formatTime } from '../src/readings/readings.format';

describe('formatTime', () => {
  it('shows the weekday, the day and the time in 24 hours, without the year', () => {
    expect(formatTime(new Date(2026, 10, 16, 0, 0))).toBe('Mon 16 Nov, 00:00');
    expect(formatTime(new Date(2026, 10, 22, 18, 0))).toBe('Sun 22 Nov, 18:00');
  });
});
