import { describe, expect, it } from 'vitest';
import { validateChristmasAttendanceCounts } from '@/lib/christmasRegistration';

describe('Christmas Sunday attendee counts', () => {
  it('requires at least one adult, including the person registering', () => {
    expect(validateChristmasAttendanceCounts('1', '0')).toBeNull();
    expect(validateChristmasAttendanceCounts('0', '0')).toBe('adult-count');
  });

  it('accepts zero children and rejects negative or fractional counts', () => {
    expect(validateChristmasAttendanceCounts('2', '0')).toBeNull();
    expect(validateChristmasAttendanceCounts('2', '-1')).toBe('child-count');
    expect(validateChristmasAttendanceCounts('2', '1.5')).toBe('child-count');
  });
});