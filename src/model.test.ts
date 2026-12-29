import { describe, expect, it } from 'vitest';
import {
  goalsForToday, initialDataForAccount, meaningfulPatterns, normalizeData, suggestComeback,
  weekActivityCounts, type Activity, type Goal
} from './model';

const legacy = {
  displayName: 'My garden',
  goals: [{
    id: 'legacy-1', title: 'Feel stronger', category: 'Body',
    target: 12, unit: 'workouts', progress: 5, color: 'sage'
  }],
  checkIns: [{ id: 'reflection-1', mood: 'Good', note: 'A quiet day', date: '2026-12-28T09:00:00.000Z' }],
  activity: [{ id: 'step-1', title: 'Feel stronger', amount: 1, unit: 'workouts', date: '2026-12-28T10:00:00.000Z' }]
};

const goal: Goal = {
  id: 'goal-1', title: 'Read more', category: 'Mind', why: 'I enjoy learning',
  desiredOutcome: 'Make reading part of my week', action: 'Read for ten minutes',
  minimumAction: 'Read two pages', frequency: 'weekly', days: ['Mon', 'Wed'],
  timeOfDay: 'Evening', cue: 'After dinner', obstacles: ['Late meetings'],
  target: 3, unit: 'sessions', progress: 1, color: 'sage', status: 'active',
  createdAt: '2026-12-01T10:00:00.000Z', updatedAt: '2026-12-01T10:00:00.000Z',
  milestones: []
};

describe('Bloom data migration', () => {
  it('upgrades the existing local/cloud payload without losing the user’s goals or reflections', () => {
    const migrated = normalizeData(legacy);
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.goals).toHaveLength(1);
    expect(migrated.goals[0]).toMatchObject({
      id: 'legacy-1', title: 'Feel stronger', category: 'Body',
      progress: 5, target: 12, unit: 'workouts', minimumAction: 'Take one small step',
      status: 'active'
    });
    expect(migrated.checkIns[0].note).toBe('A quiet day');
    expect(migrated.activity[0].goalId).toBe('legacy-1');
  });

  it('maps the former Personal category and clamps invalid progress safely', () => {
    const migrated = normalizeData({ goals: [{ id: 'p', title: 'A goal', category: 'Personal', target: 4, progress: 9 }] });
    expect(migrated.goals[0].category).toBe('Personal life');
    expect(migrated.goals[0].progress).toBe(4);
  });

  it('returns an empty, valid profile for missing data', () => {
    expect(normalizeData(null)).toMatchObject({ schemaVersion: 2, goals: [], activity: [], checkIns: [] });
  });
});

describe('Planning and return support', () => {
  it('only treats chosen weekly days as scheduled', () => {
    expect(goalsForToday([goal], new Date('2026-12-28T12:00:00.000Z'))).toHaveLength(1); // Monday
    expect(goalsForToday([goal], new Date('2026-12-29T12:00:00.000Z'))).toHaveLength(0); // Tuesday
  });

  it('keeps daily plans visible every day and does not schedule paused intentions', () => {
    const daily = { ...goal, frequency: 'daily' as const };
    const paused = { ...daily, id: 'paused', status: 'paused' as const };
    expect(goalsForToday([daily, paused], new Date('2026-12-29T12:00:00.000Z')).map(item => item.id)).toEqual(['goal-1']);
  });

  it('suggests a smaller and more flexible step for a busy week without changing the goal itself', () => {
    const suggestion = suggestComeback(goal, 'busy');
    expect(suggestion.frequency).toBe('flexible');
    expect(suggestion.minimumAction).toContain('two minutes');
    expect(goal.minimumAction).toBe('Read two pages');
  });

  it('reconnects a motivation barrier to the user-provided reason only', () => {
    const suggestion = suggestComeback(goal, 'motivation');
    expect(suggestion.explanation).toContain('I enjoy learning');
    expect(suggestion.explanation).not.toContain('You are becoming');
  });
});

describe('Growth evidence', () => {
  const events: Activity[] = [
    { id: '1', goalId: goal.id, title: goal.title, amount: 1, unit: goal.unit, date: '2026-12-21T18:00:00.000Z', kind: 'step' },
    { id: '2', goalId: goal.id, title: goal.title, amount: 1, unit: goal.unit, date: '2026-12-29T18:00:00.000Z', kind: 'minimum' },
    { id: '3', goalId: goal.id, title: goal.title, amount: 0, unit: goal.unit, date: '2026-12-29T18:05:00.000Z', kind: 'adjustment' }
  ];

  it('counts only recorded steps, not plan adjustments', () => {
    const counts = weekActivityCounts(events, new Date('2026-12-29T20:00:00.000Z'));
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(1);
  });

  it('derives return and adjustment insights from actual activity records', () => {
    const patterns = meaningfulPatterns([goal], events, new Date('2026-12-29T20:00:00.000Z'));
    expect(patterns.some(pattern => pattern.includes('returned to'))).toBe(true);
    expect(patterns.some(pattern => pattern.includes('adjusted'))).toBe(true);
    expect(patterns.some(pattern => pattern.includes('recorded 1 small action'))).toBe(true);
  });

  it('does not generate a personal pattern when there is no evidence', () => {
    expect(meaningfulPatterns([goal], [], new Date('2026-12-29T20:00:00.000Z'))).toEqual([]);
  });
});

describe('Account-local data boundaries', () => {
  it('keeps anonymous local data when the first account is connected', () => {
    const local = normalizeData(legacy);
    expect(initialDataForAccount(local, null, 'user-a').goals[0].id).toBe('legacy-1');
  });

  it('does not seed a new account with another account’s local garden', () => {
    const local = normalizeData(legacy);
    expect(initialDataForAccount(local, 'user-a', 'user-b')).toMatchObject({
      schemaVersion: 2, displayName: 'My garden', goals: [], activity: [], checkIns: []
    });
  });

  it('retains the same account’s local data if its remote row needs repair', () => {
    const local = normalizeData(legacy);
    expect(initialDataForAccount(local, 'user-a', 'user-a').goals[0].id).toBe('legacy-1');
  });
});
