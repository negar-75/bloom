export const CATEGORIES = ['Body', 'Mind', 'Growth', 'Relationships', 'Career', 'Personal life'] as const;
export type Category = typeof CATEGORIES[number];
export type GoalStatus = 'active' | 'paused' | 'archived';
export type Frequency = 'daily' | 'weekly' | 'flexible';
export type ReflectionKind = 'morning' | 'evening' | 'weekly';
export type ActivityKind = 'step' | 'minimum' | 'adjustment' | 'paused' | 'resumed' | 'archived';

export type Milestone = { id: string; title: string; completedAt?: string };
export type Goal = {
  id: string;
  title: string;
  category: Category;
  why: string;
  desiredOutcome: string;
  action: string;
  minimumAction: string;
  frequency: Frequency;
  days: string[];
  timeOfDay: string;
  cue: string;
  obstacles: string[];
  target: number;
  unit: string;
  progress: number;
  color: string;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
  milestones: Milestone[];
};
export type Activity = {
  id: string;
  goalId?: string;
  title: string;
  amount: number;
  unit: string;
  date: string;
  kind: ActivityKind;
  note?: string;
};
export type Reflection = {
  id: string;
  mood: string;
  date: string;
  kind: ReflectionKind;
  note: string;
  answers: Record<string, string>;
};
export type BloomData = {
  schemaVersion: 2;
  displayName: string;
  goals: Goal[];
  checkIns: Reflection[];
  activity: Activity[];
};
export type Barrier = 'busy' | 'low-energy' | 'motivation' | 'too-difficult' | 'unexpected' | 'not-now';
export type ComebackSuggestion = {
  title: string;
  explanation: string;
  minimumAction: string;
  frequency: Frequency;
  timeOfDay: string;
};

export const EMPTY_DATA: BloomData = {
  schemaVersion: 2,
  displayName: 'My garden',
  goals: [],
  checkIns: [],
  activity: []
};

const validCategory = (value: unknown): Category =>
  CATEGORIES.includes(value as Category) ? value as Category : value === 'Personal' ? 'Personal life' : 'Personal life';

const validFrequency = (value: unknown): Frequency =>
  value === 'daily' || value === 'weekly' || value === 'flexible' ? value : 'flexible';

const validStatus = (value: unknown): GoalStatus =>
  value === 'paused' || value === 'archived' ? value : 'active';

const text = (value: unknown, fallback = '') =>
  typeof value === 'string' ? value : fallback;

const finite = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const listOfStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const recordOfStrings = (value: unknown): Record<string, string> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
};

export function normalizeData(value: unknown): BloomData {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const rawGoals = Array.isArray(raw.goals) ? raw.goals : [];
  const goals: Goal[] = rawGoals
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, index) => {
      const target = Math.max(1, finite(item.target, 1));
      const progress = Math.max(0, Math.min(target, finite(item.progress, 0)));
      const rawMilestones = Array.isArray(item.milestones) ? item.milestones : [];
      const milestones = rawMilestones
        .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
        .map((m, milestoneIndex) => ({
          id: text(m.id, 'milestone-' + index + '-' + milestoneIndex),
          title: text(m.title, 'Milestone ' + (milestoneIndex + 1)),
          ...(typeof m.completedAt === 'string' ? { completedAt: m.completedAt } : {})
        }));
      return {
        id: text(item.id, 'goal-' + index),
        title: text(item.title, 'Untitled intention'),
        category: validCategory(item.category),
        why: text(item.why),
        desiredOutcome: text(item.desiredOutcome),
        action: text(item.action),
        minimumAction: text(item.minimumAction, 'Take one small step'),
        frequency: validFrequency(item.frequency),
        days: listOfStrings(item.days),
        timeOfDay: text(item.timeOfDay, 'Any time'),
        cue: text(item.cue),
        obstacles: listOfStrings(item.obstacles),
        target,
        unit: text(item.unit, 'steps'),
        progress,
        color: text(item.color, ['sage', 'lavender', 'sand', 'terracotta'][index % 4]),
        status: validStatus(item.status),
        createdAt: text(item.createdAt),
        updatedAt: text(item.updatedAt),
        milestones
      };
    });

  const goalByTitle = new Map(goals.map(goal => [goal.title.toLocaleLowerCase(), goal.id]));
  const rawActivity = Array.isArray(raw.activity) ? raw.activity : [];
  const activity: Activity[] = rawActivity
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, index) => {
      const titleValue = text(item.title, 'A small step');
      const kind = item.kind;
      return {
        id: text(item.id, 'activity-' + index),
        goalId: text(item.goalId, goalByTitle.get(titleValue.toLocaleLowerCase())),
        title: titleValue,
        amount: finite(item.amount, 0),
        unit: text(item.unit),
        date: text(item.date),
        kind: kind === 'minimum' || kind === 'adjustment' || kind === 'paused' || kind === 'resumed' || kind === 'archived' ? kind : 'step',
        ...(typeof item.note === 'string' ? { note: item.note } : {})
      };
    });

  const rawReflections = Array.isArray(raw.checkIns) ? raw.checkIns : [];
  const checkIns: Reflection[] = rawReflections
    .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
    .map((item, index) => ({
      id: text(item.id, 'reflection-' + index),
      mood: text(item.mood, 'Okay'),
      date: text(item.date),
      kind: item.kind === 'morning' || item.kind === 'weekly' ? item.kind : 'evening',
      note: text(item.note),
      answers: recordOfStrings(item.answers)
    }));

  return {
    schemaVersion: 2,
    displayName: text(raw.displayName, EMPTY_DATA.displayName) || EMPTY_DATA.displayName,
    goals,
    checkIns,
    activity
  };
}

export function initialDataForAccount(localData: BloomData, previousUserId: string | null, nextUserId: string): BloomData {
  return previousUserId && previousUserId !== nextUserId
    ? normalizeData(EMPTY_DATA)
    : normalizeData(localData);
}

export function getWeekday(date = new Date()): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
}

export function isScheduledToday(goal: Goal, date = new Date()): boolean {
  if (goal.status !== 'active') return false;
  if (goal.frequency === 'daily') return true;
  if (goal.frequency === 'weekly') return goal.days.includes(getWeekday(date));
  return false;
}

export function goalsForToday(goals: Goal[], date = new Date()): Goal[] {
  const active = goals.filter(goal => goal.status === 'active');
  const scheduled = active.filter(goal => isScheduledToday(goal, date));
  const flexible = active.filter(goal => goal.frequency === 'flexible');
  return [...scheduled, ...flexible.filter(goal => !scheduled.some(item => item.id === goal.id))].slice(0, 3);
}

export function lastActionForGoal(goal: Goal, activity: Activity[]): Activity | undefined {
  return activity
    .filter(item => item.goalId === goal.id || item.title.toLocaleLowerCase() === goal.title.toLocaleLowerCase())
    .filter(item => item.kind === 'step' || item.kind === 'minimum')
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
}

export function weekActivityCounts(activity: Activity[], today = new Date()): number[] {
  const dates: string[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    dates.push(date.toDateString());
  }
  return dates.map(dateKey => activity.filter(item =>
    (item.kind === 'step' || item.kind === 'minimum') &&
    new Date(item.date).toDateString() === dateKey
  ).length);
}

export function suggestComeback(goal: Goal, barrier: Barrier): ComebackSuggestion {
  const gentleStep = goal.minimumAction || 'Take one small step toward ' + goal.title.toLocaleLowerCase();
  switch (barrier) {
    case 'busy':
      return {
        title: 'Make it fit the time you have',
        explanation: 'A shorter action can keep this intention close without asking too much of your day.',
        minimumAction: 'Spend two minutes on: ' + (goal.action || goal.title.toLocaleLowerCase()),
        frequency: 'flexible',
        timeOfDay: 'Any time'
      };
    case 'low-energy':
      return {
        title: 'Lower the effort, not the meaning',
        explanation: 'Choose a version that respects your energy today. A gentle step still counts.',
        minimumAction: gentleStep,
        frequency: 'flexible',
        timeOfDay: 'When energy allows'
      };
    case 'motivation':
      return {
        title: 'Reconnect with your reason',
        explanation: goal.why ? 'You said this matters because: “' + goal.why + '”. Start with the smallest action.' : 'You do not need to feel motivated first. Start with a step that feels almost effortless.',
        minimumAction: gentleStep,
        frequency: 'flexible',
        timeOfDay: goal.timeOfDay || 'Any time'
      };
    case 'too-difficult':
      return {
        title: 'Reduce the size of the first step',
        explanation: 'The current plan may be asking too much. Make the first action easier to begin.',
        minimumAction: 'Try a two-minute version of: ' + (goal.action || goal.title.toLocaleLowerCase()),
        frequency: 'flexible',
        timeOfDay: 'Any time'
      };
    case 'unexpected':
      return {
        title: 'Give the plan some room',
        explanation: 'Unexpected things happen. You can return without catching up or making up missed sessions.',
        minimumAction: gentleStep,
        frequency: 'flexible',
        timeOfDay: 'When it works for you'
      };
    case 'not-now':
      return {
        title: 'Keep the door open',
        explanation: 'You can pause or take a smaller step. There is no need to force this today.',
        minimumAction: gentleStep,
        frequency: 'flexible',
        timeOfDay: 'No fixed time'
      };
  }
}

export function meaningfulPatterns(goals: Goal[], activity: Activity[], today = new Date()): string[] {
  const patterns: string[] = [];
  const recent = activity.filter(item => {
    const age = today.getTime() - Date.parse(item.date);
    return age >= 0 && age <= 7 * 24 * 60 * 60 * 1000 && (item.kind === 'step' || item.kind === 'minimum');
  });
  if (recent.length) patterns.push('You recorded ' + recent.length + (recent.length === 1 ? ' small action' : ' small actions') + ' in the past seven days.');
  for (const goal of goals) {
    const entries = activity
      .filter(item => item.goalId === goal.id || item.title.toLocaleLowerCase() === goal.title.toLocaleLowerCase())
      .filter(item => item.kind === 'step' || item.kind === 'minimum')
      .map(item => Date.parse(item.date))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    for (let index = 1; index < entries.length; index += 1) {
      if (entries[index] - entries[index - 1] >= 7 * 24 * 60 * 60 * 1000) {
        patterns.push('You returned to “' + goal.title + '” after a pause.');
        break;
      }
    }
    if (activity.some(item => item.goalId === goal.id && item.kind === 'adjustment')) {
      patterns.push('You adjusted “' + goal.title + '” to better fit your life.');
    }
  }
  return patterns;
}

export function localGreeting(date = new Date()): string {
  const hour = date.getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}
