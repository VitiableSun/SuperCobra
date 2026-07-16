'use strict';

const {
  createMilestone,
  updateMilestone,
  getMilestoneMessage,
  formatMileage,
  MILESTONE_INTERVAL,
  MESSAGE_DURATION,
} = require('../src/milestone');

describe('createMilestone', () => {
  test('returns correct initial shape', () => {
    const m = createMilestone();
    expect(m.lastMileage).toBe(0);
    expect(m.message).toBe('');
    expect(m.messageTimer).toBe(0);
  });

  test('each call returns a distinct object', () => {
    const a = createMilestone();
    const b = createMilestone();
    expect(a).not.toBe(b);
  });
});

describe('formatMileage', () => {
  test('3000px -> "3,000"', () => {
    expect(formatMileage(3000)).toBe('3,000');
  });

  test('6000px -> "6,000"', () => {
    expect(formatMileage(6000)).toBe('6,000');
  });

  test('12000px -> "12,000"', () => {
    expect(formatMileage(12000)).toBe('12,000');
  });

  test('1000px -> "1,000"', () => {
    expect(formatMileage(1000)).toBe('1,000');
  });

  test('100000px -> "100,000"', () => {
    expect(formatMileage(100000)).toBe('100,000');
  });
});

describe('updateMilestone — no trigger at worldX=0', () => {
  test('no message before first milestone', () => {
    const m = createMilestone();
    updateMilestone(m, 0, 0.016);
    expect(m.message).toBe('');
    expect(m.messageTimer).toBe(0);
  });

  test('no message at worldX just below first milestone', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL - 1, 0.016);
    expect(m.message).toBe('');
  });
});

describe('updateMilestone — first milestone trigger', () => {
  test('message set when worldX reaches MILESTONE_INTERVAL', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0.016);
    expect(m.message).toBe('3,000 Miles Cleared');
  });

  test('messageTimer set to MESSAGE_DURATION on trigger', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    expect(m.messageTimer).toBe(MESSAGE_DURATION);
  });

  test('lastMileage updated on trigger', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    expect(m.lastMileage).toBe(MILESTONE_INTERVAL);
  });
});

describe('updateMilestone — timer countdown', () => {
  test('messageTimer decrements with dt', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    updateMilestone(m, MILESTONE_INTERVAL + 10, 0.5);
    expect(m.messageTimer).toBeCloseTo(MESSAGE_DURATION - 0.5, 5);
  });

  test('messageTimer does not go below 0', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    updateMilestone(m, MILESTONE_INTERVAL + 10, MESSAGE_DURATION + 10);
    expect(m.messageTimer).toBe(0);
  });

  test('message cleared when timer reaches 0', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    updateMilestone(m, MILESTONE_INTERVAL + 10, MESSAGE_DURATION + 1);
    expect(m.message).toBe('');
  });
});

describe('updateMilestone — second milestone', () => {
  test('triggers at 2x MILESTONE_INTERVAL', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    updateMilestone(m, MILESTONE_INTERVAL * 2, 0);
    expect(m.message).toBe('6,000 Miles Cleared');
    expect(m.lastMileage).toBe(MILESTONE_INTERVAL * 2);
  });

  test('does not re-trigger when within same sector', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    const msg1 = m.message;
    updateMilestone(m, MILESTONE_INTERVAL + 100, 0);
    expect(m.message).toBe(msg1);
    expect(m.lastMileage).toBe(MILESTONE_INTERVAL);
  });
});

describe('getMilestoneMessage', () => {
  test('returns message when timer > 0', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    expect(getMilestoneMessage(m)).toBe('3,000 Miles Cleared');
  });

  test('returns empty string when timer is 0', () => {
    const m = createMilestone();
    expect(getMilestoneMessage(m)).toBe('');
  });

  test('returns empty string after timer expires', () => {
    const m = createMilestone();
    updateMilestone(m, MILESTONE_INTERVAL, 0);
    updateMilestone(m, MILESTONE_INTERVAL + 1, MESSAGE_DURATION + 1);
    expect(getMilestoneMessage(m)).toBe('');
  });
});

describe('constants', () => {
  test('MILESTONE_INTERVAL is 3000', () => {
    expect(MILESTONE_INTERVAL).toBe(3000);
  });

  test('MESSAGE_DURATION is 2', () => {
    expect(MESSAGE_DURATION).toBe(2.0);
  });
});
