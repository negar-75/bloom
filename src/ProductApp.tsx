import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js';
import {
  Activity, Archive, ArrowRight, ArrowUpRight, BookOpen, CalendarDays,
  Check, CheckCircle2, Circle, Clock3, Cloud, CloudOff, Download, Flower2, Heart,
  Leaf, Lightbulb, LogOut, MoreHorizontal,
  NotebookPen, Pause, Play, Plus, RotateCcw, Settings, ShieldCheck, Sparkles, Sprout,
  Sun, Target, TrendingUp, X
} from 'lucide-react';
import BloomPrototype from './Prototype';
import {
  CATEGORIES, EMPTY_DATA, goalsForToday, initialDataForAccount, lastActionForGoal, localGreeting,
  meaningfulPatterns, normalizeData, suggestComeback, weekActivityCounts,
  type Activity as ActivityRecord, type ActivityKind, type Barrier, type BloomData, type Category,
  type ComebackSuggestion, type Frequency, type Goal, type GoalStatus,
  type Reflection, type ReflectionKind
} from './model';

type Tab = 'Today' | 'My Garden' | 'Reflect' | 'My Growth';
type Draft = {
  title: string; category: Category; why: string; desiredOutcome: string;
  action: string; minimumAction: string; frequency: Frequency; days: string[];
  timeOfDay: string; cue: string; obstacles: string; target: string; unit: string;
};
type ReflectionAnswers = Record<string, string>;

const STORAGE_KEY = 'bloom-data-v2';
const USER_OWNER_KEY = 'bloom-data-owner-v1';
const LEGACY_STORAGE_KEY = 'bloom-data-v1';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MOODS = [
  { value: 'Radiant', note: 'Bright and energised' },
  { value: 'Good', note: 'Steady and okay' },
  { value: 'Okay', note: 'Taking things as they are' },
  { value: 'Low', note: 'A little less energy' },
  { value: 'Tender', note: 'Needing some gentleness' }
];
const BARRIERS: { value: Barrier; title: string; detail: string }[] = [
  { value: 'busy', title: 'I was too busy', detail: 'There was not enough space in my day.' },
  { value: 'low-energy', title: 'I did not have enough energy', detail: 'My capacity was lower than I expected.' },
  { value: 'motivation', title: 'I lost motivation', detail: 'The reason or next step felt distant.' },
  { value: 'too-difficult', title: 'The goal felt too difficult', detail: 'The plan asked for more than I could manage.' },
  { value: 'unexpected', title: 'Something unexpected happened', detail: 'Life changed the plan for a while.' },
  { value: 'not-now', title: 'I simply did not feel like it', detail: 'I needed something different, or a pause.' }
];

const newId = () => globalThis.crypto?.randomUUID?.() ?? 'bloom-' + Date.now() + '-' + Math.random().toString(16).slice(2);
const isoNow = () => new Date().toISOString();
const shortDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};
const timeLabel = (frequency: Frequency, days: string[]) =>
  frequency === 'daily' ? 'Every day' : frequency === 'weekly' ? days.join(' · ') || 'Choose your days' : 'At your own pace';

function readStoredData(): BloomData {
  try {
    const source = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    return source ? normalizeData(JSON.parse(source)) : EMPTY_DATA;
  } catch {
    return EMPTY_DATA;
  }
}

function blankDraft(): Draft {
  return {
    title: '', category: 'Personal life', why: '', desiredOutcome: '',
    action: '', minimumAction: 'A two-minute version of the action',
    frequency: 'weekly', days: ['Mon', 'Wed', 'Fri'], timeOfDay: 'Morning',
    cue: '', obstacles: '', target: '3', unit: 'sessions'
  };
}

function draftFromGoal(goal: Goal): Draft {
  return {
    title: goal.title, category: goal.category, why: goal.why,
    desiredOutcome: goal.desiredOutcome, action: goal.action,
    minimumAction: goal.minimumAction, frequency: goal.frequency,
    days: goal.days, timeOfDay: goal.timeOfDay, cue: goal.cue,
    obstacles: goal.obstacles.join('\n'), target: String(goal.target),
    unit: goal.unit
  };
}

function IconButton({ label, onClick, children, className = '' }: { label: string; onClick: () => void; children: ReactNode; className?: string }) {
  return <button type="button" className={'icon-button ' + className} aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

function SectionHeading({ eyebrow, title, description, action }: { eyebrow: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return <div className="section-heading">
    <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="section-description">{description}</p>}</div>
    {action && <div className="section-heading-action">{action}</div>}
  </div>;
}

function EmptyGarden({ onCreate }: { onCreate: () => void }) {
  return <div className="empty-garden">
    <div className="empty-garden-art"><Sprout size={48} strokeWidth={1.1}/><span><i/><i/><i/></span></div>
    <p className="eyebrow">A FRESH PAGE</p>
    <h2>There is room for something<br/><em>meaningful to grow.</em></h2>
    <p>Start with one intention. It does not need to be ambitious to matter.</p>
    <button className="button button-primary" onClick={onCreate}><Plus size={16}/> Plant your first intention</button>
  </div>;
}

function ProgressBar({ value, target, tone = 'sage' }: { value: number; target: number; tone?: string }) {
  const percent = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return <div className={'progress-track tone-' + tone} role="progressbar" aria-label="Intention progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: percent + '%' }}/>
  </div>;
}

function MoodPicker({ value, onChange }: { value: string; onChange: (mood: string) => void }) {
  return <div className="mood-picker" role="group" aria-label="Choose how you feel">
    {MOODS.map((mood, index) => <button type="button" key={mood.value} className={value === mood.value ? 'selected' : ''} onClick={() => onChange(mood.value)} aria-pressed={value === mood.value}>
      <span className={'mood-orb mood-' + index}/><b>{mood.value}</b>
    </button>)}
  </div>;
}

function TodayScreen({
  data, onLog, onCreate, onReflect, onComeBack, onQuickMood, onOpenGoal, onGarden
}: {
  data: BloomData; onLog: (goal: Goal, kind: 'step' | 'minimum') => void;
  onCreate: () => void; onReflect: () => void; onComeBack: (goal: Goal) => void;
  onQuickMood: (mood: string) => void; onOpenGoal: (goal: Goal) => void; onGarden: () => void;
}) {
  const todays = useMemo(() => goalsForToday(data.goals), [data.goals]);
  const active = data.goals.filter(goal => goal.status === 'active');
  const focus = todays[0];
  const [mood, setMood] = useState('');
  const currentDate = new Date();
  const dateText = currentDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const completedThisWeek = weekActivityCounts(data.activity).reduce((sum, count) => sum + count, 0);

  return <div className="screen screen-today">
    <div className="today-masthead">
      <div>
        <p className="eyebrow">{dateText.toUpperCase()}</p>
        <h1>{localGreeting()},<br/><em>there is room to grow.</em></h1>
        <p className="masthead-copy">You do not need to do everything today. Just begin with what matters.</p>
      </div>
      <div className="today-illustration" aria-hidden="true">
        <div className="today-illustration-halo"/>
        <div className="today-illustration-orbit"/>
        <div className="today-illustration-plant"><Sprout size={118} strokeWidth={0.8}/><Flower2 size={37} strokeWidth={1.1}/></div>
        <span className="today-illustration-caption">A QUIETER KIND OF PROGRESS</span>
      </div>
    </div>

    {!focus ? (active.length ? <section className="today-quiet-card"><span><Leaf size={22}/></span><div><p className="eyebrow">A LITTLE SPACE, JUST FOR YOU</p><h2>Nothing is scheduled today.</h2><p>Your weekly intentions are resting until the days you chose. Leave this space open, or choose something yourself.</p></div><button className="button button-soft" onClick={onGarden}>Visit your garden <ArrowRight size={15}/></button></section> : <EmptyGarden onCreate={onCreate}/>) : <section className="today-focus-section">
      <div className="section-kicker-row"><p className="eyebrow">ONE THING WORTH TENDING</p><span><Sun size={13}/> TODAY</span></div>
      <article className="focus-card">
        <div className="focus-card-top"><span className="category-label">{focus.category}</span><button type="button" className="text-button" onClick={() => onOpenGoal(focus)}>View intention <ArrowUpRight size={14}/></button></div>
        <div className="focus-card-main">
          <div className="focus-card-copy">
            <h2>{focus.title}</h2>
            <p className="focus-action">{focus.action || focus.title}</p>
            {focus.why && <p className="focus-why"><span>YOUR WHY</span>{focus.why}</p>}
            {focus.cue && <p className="focus-cue"><Clock3 size={14}/>{focus.cue}</p>}
            <div className="focus-card-buttons">
              <button type="button" className="button button-primary" onClick={() => onLog(focus, 'step')}><Check size={16}/> I did this</button>
              <button type="button" className="button button-soft" onClick={() => onLog(focus, 'minimum')}><Leaf size={15}/> Smallest version</button>
            </div>
          </div>
          <div className="focus-card-side">
            <div className="focus-plant"><Sprout size={56} strokeWidth={1.05}/></div>
            <span className="focus-frequency">{timeLabel(focus.frequency, focus.days)}</span>
            <small>{focus.progress} {focus.unit} recorded</small>
          </div>
        </div>
        {focus.minimumAction && <div className="minimum-note"><span><Leaf size={14}/></span><div><b>On a difficult day</b><p>{focus.minimumAction}</p></div></div>}
      </article>
    </section>}

    {todays.length > 1 && <section className="today-list-section">
      <div className="section-kicker-row"><p className="eyebrow">ALSO ON YOUR MIND</p><span>{todays.length - 1} MORE</span></div>
      <div className="today-list">{todays.slice(1, 4).map(goal => <article className="today-list-item" key={goal.id}>
        <span className="list-plant"><Sprout size={20}/></span>
        <div className="today-list-copy"><b>{goal.title}</b><small>{goal.action || goal.minimumAction}</small></div>
        <button type="button" className="small-log-button" onClick={() => onLog(goal, 'step')} aria-label={'Log a step for ' + goal.title}><Plus size={17}/></button>
      </article>)}</div>
    </section>}

    {active.length > 0 && <section className="soft-return-card">
      <div className="soft-return-icon"><RotateCcw size={19}/></div>
      <div><p className="eyebrow">WHEN LIFE GETS IN THE WAY</p><h3>There is no catching up to do.</h3><p>Would a gentler version of one intention make it easier to return?</p></div>
      <button className="text-button" onClick={() => onComeBack(active[0])}>Find a softer step <ArrowRight size={15}/></button>
    </section>}

    <section className="today-mood">
      <div className="today-mood-copy"><p className="eyebrow">A MOMENT WITH YOURSELF</p><h2>How are you <em>arriving today?</em></h2><p>No need to explain. Just notice.</p></div>
      <div className="today-mood-action"><MoodPicker value={mood} onChange={setMood}/><div className="quick-mood-save"><span>{mood ? 'A small check-in is enough.' : 'Choose how you are feeling. No words needed.'}</span><button type="button" className="text-button" disabled={!mood} onClick={() => { onQuickMood(mood); setMood(''); }}>Save check-in <Check size={14}/></button></div></div>
      <button type="button" className="reflection-link" onClick={onReflect}><NotebookPen size={16}/> Take a moment to reflect <ArrowRight size={15}/></button>
    </section>

    <div className="today-footnote"><span><Leaf size={14}/></span><p>{completedThisWeek > 0 ? 'You have recorded ' + completedThisWeek + ' small actions this week. They count, even when they are quiet.' : 'Your pace is allowed to change. You can begin again whenever you are ready.'}</p></div>
  </div>;
}

function GoalCard({ goal, lastAction, onOpen, onLog }: {
  goal: Goal; lastAction?: ActivityRecord; onOpen: () => void; onLog: () => void;
}) {
  const progress = goal.target > 0 ? Math.min(100, Math.round(goal.progress / goal.target * 100)) : 0;
  return <article className={'goal-card goal-' + goal.color}>
    <button type="button" className="goal-card-open" onClick={onOpen} aria-label={'Open ' + goal.title + ' details'}>
      <div className="goal-card-art"><span/><Sprout size={50} strokeWidth={1}/></div>
      <div className="goal-card-meta"><span>{goal.category}</span><MoreHorizontal size={17}/></div>
      <h3>{goal.title}</h3>
      <p className="goal-card-action">{goal.action || goal.minimumAction}</p>
      <div className="goal-card-frequency"><CalendarDays size={13}/>{timeLabel(goal.frequency, goal.days)}</div>
      <div className="goal-card-progress-copy"><b>{goal.progress}</b><span> / {goal.target} {goal.unit}</span><small>{progress >= 100 ? 'Target reached' : progress + '% of your first target'}</small></div>
      <ProgressBar value={goal.progress} target={goal.target} tone={goal.color}/>
      <small className="goal-card-last">{lastAction ? 'Last step ' + shortDate(lastAction.date) : 'A new beginning'}</small>
    </button>
    <button type="button" className="goal-card-log" onClick={onLog}><Plus size={15}/> Log a step</button>
  </article>;
}

function GardenScreen({ data, onCreate, onOpenGoal, onLog }: {
  data: BloomData; onCreate: () => void; onOpenGoal: (goal: Goal) => void; onLog: (goal: Goal) => void;
}) {
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState<GoalStatus | 'all'>('active');
  const visible = data.goals.filter(goal =>
    (status === 'all' || goal.status === status) &&
    (category === 'All' || goal.category === category)
  );
  return <div className="screen">
    <SectionHeading eyebrow="YOUR PERSONAL LANDSCAPE" title={<>A garden of <em>intentions.</em></>} description="A place for the things you are choosing to nurture." action={<button className="button button-primary" onClick={onCreate}><Plus size={16}/> New intention</button>}/>
    <div className="garden-intro-strip"><div className="garden-intro-plant"><Flower2 size={24}/></div><p><b>Give your intentions room to change.</b><span>Pause, adjust or revisit them as life shifts. Nothing here is fixed forever.</span></p><span className="garden-intro-count">{data.goals.filter(goal => goal.status === 'active').length.toString().padStart(2, '0')} <small>ACTIVE</small></span></div>
    <div className="garden-filters"><div className="filter-group" aria-label="Filter by status">
      {(['active', 'paused', 'archived', 'all'] as const).map(item => <button key={item} className={status === item ? 'selected' : ''} onClick={() => setStatus(item)}>{item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}</button>)}
    </div><div className="category-filters" aria-label="Filter by category">
      {['All', ...CATEGORIES].map(item => <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item}</button>)}
    </div></div>
    {visible.length === 0 ? (data.goals.length === 0 ? <EmptyGarden onCreate={onCreate}/> : <div className="empty-filter"><Flower2 size={30}/><p>No {status === 'all' ? '' : status + ' '}intentions in this view.</p><button className="text-button" onClick={() => { setStatus('all'); setCategory('All'); }}>View all intentions <ArrowRight size={14}/></button></div>) : <div className="goal-grid">
      {visible.map(goal => <GoalCard key={goal.id} goal={goal} lastAction={lastActionForGoal(goal, data.activity)} onOpen={() => onOpenGoal(goal)} onLog={() => onLog(goal)}/>)}
    </div>}
  </div>;
}

function ReflectScreen({ data, onSave }: { data: BloomData; onSave: (reflection: Reflection) => void }) {
  const [kind, setKind] = useState<ReflectionKind>('evening');
  const [mood, setMood] = useState('Okay');
  const [answers, setAnswers] = useState<ReflectionAnswers>({});
  const prompts: Record<ReflectionKind, { key: string; title: string; hint: string }[]> = {
    morning: [
      { key: 'focus', title: 'What matters to me today?', hint: 'One thing is enough.' },
      { key: 'obstacle', title: 'What might get in my way?', hint: 'Naming it can make it easier to work around.' }
    ],
    evening: [
      { key: 'well', title: 'What went well today?', hint: 'It can be something very small.' },
      { key: 'learned', title: 'What did I learn?', hint: 'About the day, your energy or yourself.' },
      { key: 'grateful', title: 'What am I grateful for?', hint: 'A moment, a person, or something you noticed.' }
    ],
    weekly: [
      { key: 'helped', title: 'What helped me follow through?', hint: 'Notice the conditions that made it easier.' },
      { key: 'difficult', title: 'What made things difficult?', hint: 'A barrier is information, not a verdict.' },
      { key: 'adjust', title: 'Which intention could use an adjustment?', hint: 'You are allowed to change the plan.' },
      { key: 'proud', title: 'What am I proud of?', hint: 'Include the small returns.' }
    ]
  };
  const labels: Record<ReflectionKind, string> = { morning: 'A little clarity for the day', evening: 'A gentle close to the day', weekly: 'A wider view of your week' };
  const promptsForKind = prompts[kind];
  const savedCount = data.checkIns.filter(item => item.kind === kind).length;
  function submit(e: FormEvent) {
    e.preventDefault();
    onSave({ id: newId(), mood, date: isoNow(), kind, note: '', answers });
    setAnswers({});
    setMood('Okay');
  }
  return <div className="screen">
    <SectionHeading eyebrow="A PRIVATE SPACE TO NOTICE" title={<>Come back to <em>yourself.</em></>} description="Reflection is optional. There is no perfect answer, and no need to write every day."/>
    <div className="reflect-layout">
      <form className="reflection-form" onSubmit={submit}>
        <div className="reflect-kind-tabs" role="tablist" aria-label="Reflection type">
          {(['morning', 'evening', 'weekly'] as ReflectionKind[]).map(item => <button type="button" role="tab" aria-selected={kind === item} key={item} className={kind === item ? 'selected' : ''} onClick={() => setKind(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
        </div>
        <div className="reflect-form-heading"><span className="reflect-form-icon"><BookOpen size={19}/></span><div><p className="eyebrow">{kind.toUpperCase()} REFLECTION</p><h2>{labels[kind]}</h2></div><small>{savedCount} saved</small></div>
        <div className="reflect-mood-block"><label>How are you feeling?</label><MoodPicker value={mood} onChange={setMood}/></div>
        {promptsForKind.map((prompt, index) => <label className="reflect-prompt" key={prompt.key}>
          <span><b>{String(index + 1).padStart(2, '0')}</b>{prompt.title}</span><small>{prompt.hint}</small>
          <textarea rows={3} value={answers[prompt.key] ?? ''} onChange={e => setAnswers(current => ({ ...current, [prompt.key]: e.target.value }))} placeholder="Write a few words, or leave this blank..."/>
        </label>)}
        <div className="reflect-submit-row"><p><ShieldCheck size={15}/> Your reflections stay private to your Bloom account.</p><button className="button button-primary" type="submit"><Check size={16}/> Save this moment</button></div>
      </form>
      <aside className="reflect-aside">
        <div className="reflect-aside-art"><div/><Flower2 size={40}/><Sprout size={72}/></div>
        <p className="eyebrow">A NOTE TO YOURSELF</p>
        <h3>You are allowed to<br/><em>be a work in progress.</em></h3>
        <p>Some days bring clarity. Others only bring questions. Both belong in your story.</p>
        <div className="reflect-history"><b>Your recent moments</b>{data.checkIns.slice(0, 3).map(item => <div key={item.id}><span>{item.mood}</span><small>{shortDate(item.date)}</small></div>)}{data.checkIns.length === 0 && <small>Your reflections will gently collect here.</small>}</div>
      </aside>
    </div>
  </div>;
}

function GrowthScreen({ data }: { data: BloomData }) {
  const counts = weekActivityCounts(data.activity);
  const recentActions = counts.reduce((sum, value) => sum + value, 0);
  const maxCount = Math.max(1, ...counts);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    return date.toLocaleDateString(undefined, { weekday: 'short' });
  });
  const patterns = meaningfulPatterns(data.goals, data.activity);
  const reached = data.goals.filter(goal => goal.progress >= goal.target && goal.status !== 'archived');
  const adjustments = data.activity.filter(item => item.kind === 'adjustment').length;
  const recent = data.activity.slice(0, 8);
  return <div className="screen">
    <SectionHeading eyebrow="EVIDENCE OF YOUR BECOMING" title={<>Your growth, <em>in its own rhythm.</em></>} description="Not a score. A collection of steps, pauses, returns and choices."/>
    <div className="growth-overview">
      <article className="growth-feature">
        <div><p className="eyebrow">SMALL ACTIONS · LAST 7 DAYS</p><strong>{recentActions}</strong><p>{recentActions === 1 ? 'One moment of showing up.' : recentActions > 1 ? 'A collection of moments that add up.' : 'There is no target to catch up with. A new beginning is always available.'}</p></div>
        <div className="growth-flower"><Flower2 size={54} strokeWidth={0.85}/><span/></div>
      </article>
      <article className="growth-stat"><span><Sprout size={17}/></span><small>ACTIVE INTENTIONS</small><b>{data.goals.filter(goal => goal.status === 'active').length}</b><p>Things you are nurturing</p></article>
      <article className="growth-stat"><span><BookOpen size={17}/></span><small>REFLECTIONS SAVED</small><b>{data.checkIns.length}</b><p>Moments you chose to notice</p></article>
      <article className="growth-stat"><span><Target size={17}/></span><small>FIRST TARGETS REACHED</small><b>{reached.length}</b><p>Markers you set for yourself</p></article>
    </div>

    <div className="growth-grid">
      <article className="surface-card activity-chart">
        <div className="surface-card-heading"><div><p className="eyebrow">A WEEK IN SMALL STEPS</p><h2>Showing up, in your own rhythm.</h2></div><span>7 DAYS</span></div>
        <div className="week-chart" role="img" aria-label="Number of small actions recorded on each of the last seven days">
          {counts.map((count, index) => <div className="week-chart-column" key={index}><b>{count || ''}</b><div className="week-chart-track"><span style={{ height: Math.max(count ? 10 : 3, (count / maxCount) * 100) + '%' }}/></div><small>{dates[index]}</small></div>)}
        </div>
        <p className="chart-caption">Only the actions you recorded are shown. Quiet days are part of the picture too.</p>
      </article>
      <article className="surface-card growth-patterns">
        <p className="eyebrow">PATTERNS, NOT GRADES</p><h2>What your history can show.</h2>
        {patterns.length ? patterns.slice(0, 4).map((pattern, index) => <div className="pattern-item" key={index}><span><Leaf size={15}/></span><p>{pattern}</p></div>) : <div className="pattern-empty"><Lightbulb size={24}/><p>As you record small actions, this space will reflect what is actually happening in your garden. No guesses, no generic labels.</p></div>}
        {adjustments > 0 && <small className="adjustment-count">{adjustments} plan adjustments recorded. Adapting is part of the process.</small>}
      </article>
    </div>

    <div className="growth-lower-grid">
      <article className="surface-card">
        <div className="surface-card-heading"><div><p className="eyebrow">YOUR RECENT STEPS</p><h2>A record of the little things.</h2></div><Activity size={18}/></div>
        {recent.length ? <div className="growth-timeline">{recent.map(item => <div key={item.id} className="growth-timeline-item"><span className={'timeline-mark timeline-' + item.kind}><Sprout size={14}/></span><div><b>{item.title}</b><p>{activityDescription(item)}</p></div><small>{shortDate(item.date)}</small></div>)}</div> : <p className="empty-inline">Your first step will appear here. It does not need to be a big one.</p>}
      </article>
      <article className="surface-card">
        <div className="surface-card-heading"><div><p className="eyebrow">CHANGES ARE PROGRESS TOO</p><h2>Every intention has seasons.</h2></div><Flower2 size={19}/></div>
        <div className="status-summary"><div><span className="status-dot active-dot"/><b>{data.goals.filter(goal => goal.status === 'active').length}</b><small>Active</small></div><div><span className="status-dot paused-dot"/><b>{data.goals.filter(goal => goal.status === 'paused').length}</b><small>Paused</small></div><div><span className="status-dot archived-dot"/><b>{data.goals.filter(goal => goal.status === 'archived').length}</b><small>Archived</small></div></div>
        <p className="growth-gentle-note">You can change direction, take a pause or begin again. All of it belongs to your growth.</p>
        {data.checkIns[0] && <div className="growth-reflection-highlight"><p className="eyebrow">A RECENT REFLECTION</p><b>{data.checkIns[0].mood} · {shortDate(data.checkIns[0].date)}</b><p>{data.checkIns[0].note || Object.values(data.checkIns[0].answers).find(Boolean) || 'A moment you chose to keep.'}</p></div>}
      </article>
    </div>
  </div>;
}

function activityDescription(item: ActivityRecord) {
  if (item.kind === 'minimum') return 'You took the smallest version of the step.';
  if (item.kind === 'adjustment') return 'You adjusted the plan to make it more workable.';
  if (item.kind === 'paused') return 'You gave this intention a pause.';
  if (item.kind === 'resumed') return 'You chose to return to this intention.';
  if (item.kind === 'archived') return 'You closed this chapter intentionally.';
  return 'You recorded ' + item.amount + ' ' + (item.unit || 'small step') + '.';
}

function GoalDetailModal({ goal, lastAction, onClose, onEdit, onLog, onComeBack, onStatus }: {
  goal: Goal; lastAction?: ActivityRecord; onClose: () => void; onEdit: () => void;
  onLog: (goal: Goal, kind: 'step' | 'minimum') => void; onComeBack: () => void;
  onStatus: (status: GoalStatus) => void;
}) {
  const pct = Math.min(100, Math.round(goal.progress / goal.target * 100));
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="product-modal goal-detail-modal" role="dialog" aria-modal="true" aria-labelledby="goal-detail-title">
      <IconButton label="Close intention details" onClick={onClose} className="modal-close"><X size={18}/></IconButton>
      <p className="eyebrow">{goal.category.toUpperCase()} · {goal.status.toUpperCase()}</p>
      <div className="detail-illustration"><Sprout size={56} strokeWidth={1}/></div>
      <h2 id="goal-detail-title">{goal.title}</h2>
      <p className="detail-action">{goal.action || 'An intention you are choosing to nurture.'}</p>
      <div className="detail-progress"><div><b>{goal.progress}</b><span> / {goal.target} {goal.unit}</span><small>{pct >= 100 ? 'Your first marker has been reached.' : 'Your own first marker'}</small></div><ProgressBar value={goal.progress} target={goal.target} tone={goal.color}/></div>
      <div className="detail-plan">
        {goal.why && <div><small>WHY IT MATTERS</small><p>{goal.why}</p></div>}
        {goal.desiredOutcome && <div><small>WHAT YOU ARE MOVING TOWARDS</small><p>{goal.desiredOutcome}</p></div>}
        <div><small>WHEN</small><p>{timeLabel(goal.frequency, goal.days)} · {goal.timeOfDay}</p></div>
        {goal.cue && <div><small>YOUR CUE</small><p>{goal.cue}</p></div>}
        <div><small>YOUR MINIMUM COMMITMENT</small><p>{goal.minimumAction}</p></div>
        {goal.obstacles.length > 0 && <div><small>WHAT MIGHT GET IN THE WAY</small><p>{goal.obstacles.join(' · ')}</p></div>}
      </div>
      {lastAction && <p className="detail-last-action">Last recorded step: {shortDate(lastAction.date)}</p>}
      <div className="detail-actions">
        {goal.status === 'active' && <button className="button button-primary" onClick={() => onLog(goal, 'step')}><Check size={16}/> Log a step</button>}
        <button className="button button-soft" onClick={onEdit}>Adjust intention</button>
        <button className="button button-quiet" onClick={onComeBack}><RotateCcw size={15}/> Come back gently</button>
      </div>
      <div className="detail-secondary-actions">
        {goal.status === 'active' && <button onClick={() => onStatus('paused')}><Pause size={14}/> Pause</button>}
        {goal.status === 'paused' && <button onClick={() => onStatus('active')}><Play size={14}/> Resume</button>}
        {goal.status !== 'archived' && <button onClick={() => onStatus('archived')}><Archive size={14}/> Archive</button>}
        {goal.status === 'archived' && <button onClick={() => onStatus('active')}><RotateCcw size={14}/> Restore to garden</button>}
      </div>
    </section>
  </div>;
}

function GoalEditor({ draft, setDraft, step, setStep, editing, onClose, onSave }: {
  draft: Draft; setDraft: (draft: Draft) => void; step: number; setStep: (step: number) => void;
  editing: boolean; onClose: () => void; onSave: () => void;
}) {
  const titles = ['Name what matters', 'Give it a shape', 'Make space for real life'];
  const descriptions = [
    'Start with something meaningful. The reason is yours; it does not need to impress anyone.',
    'A clear action is easier to return to than a vague ambition.',
    'Choose the smallest version you could do on a difficult day.'
  ];
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft({ ...draft, [key]: value });
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <form className="product-modal goal-editor" onSubmit={e => { e.preventDefault(); if (step < 2) setStep(step + 1); else onSave(); }}>
      <IconButton label="Close intention editor" onClick={onClose} className="modal-close"><X size={18}/></IconButton>
      <p className="eyebrow">{editing ? 'TEND THIS INTENTION' : 'GENTLE START · A NEW INTENTION'}</p>
      <div className="editor-progress"><span style={{ width: ((step + 1) / 3 * 100) + '%' }}/></div>
      <small className="editor-step-label">STEP {step + 1} OF 3</small>
      <h2>{titles[step]}<em>.</em></h2><p className="editor-description">{descriptions[step]}</p>
      {step === 0 && <div className="editor-fields">
        <label>WHAT WOULD YOU LIKE TO GROW?<input autoFocus value={draft.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Feel stronger" required/></label>
        <label>AREA OF LIFE<select value={draft.category} onChange={e => update('category', e.target.value as Category)}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>WHY DOES THIS MATTER TO YOU?<textarea rows={3} value={draft.why} onChange={e => update('why', e.target.value)} placeholder="What would this make possible for you? (Optional)"/></label>
        <label>WHAT WOULD YOU LIKE TO MOVE TOWARDS?<textarea rows={2} value={draft.desiredOutcome} onChange={e => update('desiredOutcome', e.target.value)} placeholder="A feeling, an experience or an outcome (Optional)"/></label>
      </div>}
      {step === 1 && <div className="editor-fields">
        <label>WHAT ACTION WILL YOU TAKE?<textarea autoFocus rows={3} value={draft.action} onChange={e => update('action', e.target.value)} placeholder="e.g. Walk outside for 20 minutes" required/></label>
        <label>HOW OFTEN FEELS REALISTIC?<select value={draft.frequency} onChange={e => update('frequency', e.target.value as Frequency)}><option value="daily">Every day</option><option value="weekly">On chosen days</option><option value="flexible">Flexibly, when it fits</option></select></label>
        {draft.frequency === 'weekly' && <fieldset className="weekday-picker"><legend>WHICH DAYS?</legend>{WEEKDAYS.map(day => <button type="button" key={day} className={draft.days.includes(day) ? 'selected' : ''} onClick={() => update('days', draft.days.includes(day) ? draft.days.filter(item => item !== day) : [...draft.days, day])} aria-pressed={draft.days.includes(day)}>{day}</button>)}</fieldset>}
        <label>WHEN WOULD YOU PREFER TO DO IT?<select value={draft.timeOfDay} onChange={e => update('timeOfDay', e.target.value)}><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Any time</option><option>When energy allows</option></select></label>
        <label>WHAT COULD REMIND YOU?<input value={draft.cue} onChange={e => update('cue', e.target.value)} placeholder="e.g. After making my morning tea"/></label>
        <label>FIRST MARKER <span className="label-soft">(OPTIONAL MEASURE)</span><div className="inline-fields"><input type="number" min="1" value={draft.target} onChange={e => update('target', e.target.value)}/><input value={draft.unit} onChange={e => update('unit', e.target.value)} placeholder="sessions, pages..."/></div></label>
      </div>}
      {step === 2 && <div className="editor-fields">
        <label>WHAT IS THE SMALLEST VERSION?<textarea autoFocus rows={3} value={draft.minimumAction} onChange={e => update('minimumAction', e.target.value)} placeholder="e.g. Put on my shoes and step outside for two minutes"/></label>
        <label>WHAT MIGHT MAKE THIS DIFFICULT?<textarea rows={3} value={draft.obstacles} onChange={e => update('obstacles', e.target.value)} placeholder="Time, energy, access, competing priorities... (Optional)"/></label>
        <div className="gentle-prompt-box"><Leaf size={17}/><p><b>Your plan can change.</b><span>Bloom will help you make it smaller or more flexible when life asks for something different.</span></p></div>
        <div className="editor-review"><small>YOUR ACTION</small><b>{draft.action || draft.title || 'Your next small step'}</b><small>YOUR MINIMUM COMMITMENT</small><b>{draft.minimumAction}</b><small>YOUR RHYTHM</small><b>{timeLabel(draft.frequency, draft.days)} · {draft.timeOfDay}</b></div>
      </div>}
      <div className="editor-actions">
        {step > 0 ? <button type="button" className="button button-quiet" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="button button-quiet" onClick={onClose}>Not now</button>}
        <button type="submit" className="button button-primary">{step < 2 ? <>Continue <ArrowRight size={15}/></> : <>{editing ? 'Save changes' : 'Plant this intention'} <Sprout size={16}/></>}</button>
      </div>
    </form>
  </div>;
}

function ComeBackModal({ goal, onClose, onApply }: {
  goal: Goal; onClose: () => void; onApply: (barrier: Barrier, suggestion: ComebackSuggestion) => void;
}) {
  const [barrier, setBarrier] = useState<Barrier | null>(null);
  const suggestion = barrier ? suggestComeback(goal, barrier) : null;
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="product-modal comeback-modal" role="dialog" aria-modal="true" aria-labelledby="comeback-title">
      <IconButton label="Close return flow" onClick={onClose} className="modal-close"><X size={18}/></IconButton>
      <p className="eyebrow">A GENTLER WAY BACK</p>
      <span className="comeback-mark"><RotateCcw size={21}/></span>
      <h2 id="comeback-title">You do not have to<br/><em>make up for lost time.</em></h2>
      <p className="comeback-intro">What made this intention difficult to return to? There is no wrong answer.</p>
      <div className="barrier-options">{BARRIERS.map(item => <button type="button" key={item.value} onClick={() => setBarrier(item.value)} className={barrier === item.value ? 'selected' : ''}><span>{item.title}</span><small>{item.detail}</small><i>{barrier === item.value ? <CheckCircle2 size={17}/> : <Circle size={17}/>}</i></button>)}</div>
      {suggestion && <div className="comeback-suggestion"><p className="eyebrow">A POSSIBLE ADJUSTMENT</p><h3>{suggestion.title}</h3><p>{suggestion.explanation}</p><div><small>SMALLEST VERSION</small><b>{suggestion.minimumAction}</b></div><button className="button button-primary" onClick={() => onApply(barrier!, suggestion)}>Use this gentler plan <ArrowRight size={15}/></button></div>}
      <button className="button button-quiet comeback-cancel" onClick={onClose}>I just needed a moment</button>
    </section>
  </div>;
}

function SettingsModal({ data, email, syncStatus, client, onClose, onRename, onAuthChange, onSignOut, message, setMessage }: {
  data: BloomData; email: string; syncStatus: 'local' | 'loading' | 'synced' | 'syncing' | 'error';
  client: SupabaseClient | null; onClose: () => void; onRename: (name: string) => void;
  onAuthChange: (email: string, password: string, mode: 'signin' | 'signup') => Promise<void>;
  onSignOut: () => void; message: string; setMessage: (value: string) => void;
}) {
  const [name, setName] = useState(data.displayName);
  const [address, setAddress] = useState(email);
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [working, setWorking] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setWorking(true); setMessage('');
    await onAuthChange(address, password, mode);
    setWorking(false);
  }
  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'bloom-backup.json'; anchor.click();
    URL.revokeObjectURL(url);
  }
  const statusText = syncStatus === 'synced' ? 'Your private garden is synced' : syncStatus === 'syncing' ? 'Saving your changes…' : syncStatus === 'loading' ? 'Connecting your garden…' : syncStatus === 'error' ? 'Cloud sync needs attention' : 'Saved on this device';
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="product-modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <IconButton label="Close settings" onClick={onClose} className="modal-close"><X size={18}/></IconButton>
      <p className="eyebrow">YOUR SPACE, YOUR WAY</p><h2 id="settings-title">A garden that<br/><em>feels like yours.</em></h2>
      <label className="settings-field">GARDEN NAME<input value={name} onChange={e => setName(e.target.value)}/></label>
      <button className="button button-soft settings-save" onClick={() => onRename(name)}>Save garden name</button>
      <div className="settings-divider"/>
      <div className="settings-sync-row"><span><Cloud size={18}/></span><div><b>{statusText}</b><small>{email || 'Connect an account to keep your data available across devices.'}</small></div><i className={'sync-dot sync-' + syncStatus}/></div>
      {email ? <button className="button button-soft settings-signout" onClick={onSignOut}><LogOut size={15}/> Sign out</button> : <form className="settings-auth" onSubmit={submit}>
        {!client && <p className="auth-note"><CloudOff size={15}/> Cloud sync is not configured in this deployment. Your garden remains saved on this device.</p>}
        <div className="auth-tabs"><button type="button" className={mode === 'signin' ? 'selected' : ''} onClick={() => setMode('signin')}>Sign in</button><button type="button" className={mode === 'signup' ? 'selected' : ''} onClick={() => setMode('signup')}>Create account</button></div>
        <label>EMAIL<input type="email" autoComplete="email" value={address} onChange={e => setAddress(e.target.value)} placeholder="you@example.com" required/></label>
        <label>PASSWORD<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} minLength={6} required/></label>
        <button className="button button-primary" disabled={!client || working}>{working ? 'Please wait…' : mode === 'signin' ? 'Sign in to Bloom' : 'Create my account'}</button>
        {message && <p className="auth-message" role="status">{message}</p>}
      </form>}
      <div className="settings-divider"/>
      <div className="settings-export"><div><b>Your data belongs to you.</b><small>Export a private JSON backup whenever you need one.</small></div><button className="button button-quiet" onClick={exportData}><Download size={15}/> Export</button></div>
      <p className="settings-privacy"><ShieldCheck size={14}/> Your cloud garden is protected by account-level access policies.</p>
    </section>
  </div>;
}

export default function ProductApp() {
  const [data, setData] = useState<BloomData>(readStoredData);
  const [tab, setTab] = useState<Tab>('Today');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [editorStep, setEditorStep] = useState(0);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [comebackGoalId, setComebackGoalId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [cloudReady, setCloudReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local' | 'loading' | 'synced' | 'syncing' | 'error'>('local');
  const [client] = useState<SupabaseClient | null>(() => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    return url && key && !url.includes('YOUR_PROJECT') ? createClient(url, key) : null;
  });
  const loadedUser = useRef<string | null>(null);
  const loadingUser = useRef<string | null>(null);
  const currentAuthUser = useRef<string | null>(null);

  const activeGoals = useMemo(() => data.goals.filter(goal => goal.status === 'active'), [data.goals]);
  const detailGoal = data.goals.find(goal => goal.id === detailGoalId) ?? null;
  const comebackGoal = data.goals.find(goal => goal.id === comebackGoalId) ?? null;

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { setToast('Bloom could not save to this device. Check your available storage.'); }
  }, [data]);

  useEffect(() => {
    if (!client) return;
    let mounted = true;
    const applySession = async (session: Session | null) => {
      if (!mounted) return;
      if (!session) {
        currentAuthUser.current = null;
        setUserId(null); setEmail(''); setCloudReady(false); setSyncStatus('local');
        loadedUser.current = null; loadingUser.current = null;
        return;
      }
      const id = session.user.id;
      currentAuthUser.current = id;
      setUserId(id); setEmail(session.user.email ?? '');
      if (loadedUser.current === id) { setCloudReady(true); setSyncStatus('synced'); return; }
      setCloudReady(false); setSyncStatus('loading');
      if (loadingUser.current === id) return;
      loadingUser.current = id;
      const { data: row, error } = await client.from('bloom_user_data').select('payload').eq('user_id', id).maybeSingle();
      if (!mounted || currentAuthUser.current !== id) { if (loadingUser.current === id) loadingUser.current = null; return; }
      if (error) {
        setSyncStatus('error'); setMessage('Your cloud garden could not be loaded. ' + error.message);
        loadingUser.current = null; return;
      }
      if (row?.payload) {
        const next = normalizeData(row.payload);
        setData(next);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          localStorage.setItem(USER_OWNER_KEY, id);
        } catch { /* Cloud remains the source of truth. */ }
      } else {
        let previousOwner: string | null = null;
        try { previousOwner = localStorage.getItem(USER_OWNER_KEY); } catch { /* Use an empty local owner marker when storage is unavailable. */ }
        const seedData = initialDataForAccount(data, previousOwner, id);
        const { error: insertError } = await client.from('bloom_user_data').upsert({ user_id: id, payload: seedData, updated_at: isoNow() }, { onConflict: 'user_id' });
        if (!mounted || currentAuthUser.current !== id) { if (loadingUser.current === id) loadingUser.current = null; return; }
        if (insertError) {
          setSyncStatus('error'); setMessage('Your first cloud save could not be created. ' + insertError.message);
          loadingUser.current = null; return;
        }
        setData(seedData);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(seedData));
          localStorage.setItem(USER_OWNER_KEY, id);
        } catch { /* The new cloud row is still safe and saved. */ }
      }
      loadedUser.current = id; loadingUser.current = null;
      setCloudReady(true); setSyncStatus('synced');
    };
    client.auth.getSession().then(({ data: sessionData, error }) => {
      if (error) { setSyncStatus('error'); setMessage(error.message); return; }
      void applySession(sessionData.session);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => { void applySession(session); });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [client]);

  useEffect(() => {
    if (!client || !userId || !cloudReady) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      const { error } = await client.from('bloom_user_data').upsert({ user_id: userId, payload: data, updated_at: isoNow() }, { onConflict: 'user_id' });
      if (cancelled) return;
      if (error) { setSyncStatus('error'); setMessage('Cloud save needs attention. ' + error.message); }
      else { setSyncStatus('synced'); setMessage(''); }
    }, 850);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [data, client, userId, cloudReady]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function logAction(goal: Goal, kind: 'step' | 'minimum') {
    if (goal.status !== 'active') return;
    const activity: ActivityRecord = {
      id: newId(), goalId: goal.id, title: goal.title, amount: 1,
      unit: goal.unit, date: isoNow(), kind
    };
    setData(current => ({
      ...current,
      goals: current.goals.map(item => item.id === goal.id ? { ...item, progress: item.progress + 1, updatedAt: isoNow() } : item),
      activity: [activity, ...current.activity]
    }));
    setToast(kind === 'minimum' ? 'The smallest step counts.' : 'One step, recorded.');
  }

  function saveGoal() {
    if (!draft.title.trim() || !draft.action.trim()) return;
    if (draft.frequency === 'weekly' && draft.days.length === 0) { setToast('Choose at least one day, or make the plan flexible.'); return; }
    const now = isoNow();
    const previous = editingGoal;
    const goal: Goal = {
      id: previous?.id ?? newId(), title: draft.title.trim(), category: draft.category,
      why: draft.why.trim(), desiredOutcome: draft.desiredOutcome.trim(),
      action: draft.action.trim(), minimumAction: draft.minimumAction.trim() || 'Take one small step',
      frequency: draft.frequency, days: draft.frequency === 'weekly' ? draft.days : [],
      timeOfDay: draft.timeOfDay, cue: draft.cue.trim(),
      obstacles: draft.obstacles.split(/\n|,/).map(item => item.trim()).filter(Boolean),
      target: Math.max(1, Number(draft.target) || 1), unit: draft.unit.trim() || 'steps',
      progress: previous?.progress ?? 0, color: previous?.color ?? ['sage', 'lavender', 'sand', 'terracotta'][data.goals.length % 4],
      status: previous?.status ?? 'active', createdAt: previous?.createdAt ?? now,
      updatedAt: now, milestones: previous?.milestones ?? []
    };
    setData(current => ({
      ...current,
      goals: previous ? current.goals.map(item => item.id === previous.id ? goal : item) : [goal, ...current.goals]
    }));
    setEditorOpen(false); setEditingGoal(null); setDraft(blankDraft()); setEditorStep(0);
    setToast(previous ? 'Your intention has been adjusted.' : 'A new intention has taken root.');
  }

  function openCreate() {
    setEditingGoal(null); setDraft(blankDraft()); setEditorStep(0); setEditorOpen(true);
  }

  function openEdit(goal: Goal) {
    setEditingGoal(goal); setDraft(draftFromGoal(goal)); setEditorStep(0);
    setDetailGoalId(null); setEditorOpen(true);
  }

  function updateGoalStatus(goal: Goal, status: GoalStatus) {
    const now = isoNow();
    const kind: ActivityKind = status === 'paused' ? 'paused' : status === 'archived' ? 'archived' : 'resumed';
    setData(current => ({
      ...current,
      goals: current.goals.map(item => item.id === goal.id ? { ...item, status, updatedAt: now } : item),
      activity: [{ id: newId(), goalId: goal.id, title: goal.title, amount: 0, unit: goal.unit, date: now, kind }, ...current.activity]
    }));
    setDetailGoalId(null);
    setToast(status === 'paused' ? 'This intention is resting. You can return any time.' : status === 'archived' ? 'This chapter has been kept in your history.' : 'Welcome back to this intention.');
  }

  function applyComeback(barrier: Barrier, suggestion: ComebackSuggestion) {
    if (!comebackGoal) return;
    const goal = comebackGoal; const now = isoNow();
    setData(current => ({
      ...current,
      goals: current.goals.map(item => item.id === goal.id ? {
        ...item, minimumAction: suggestion.minimumAction, frequency: suggestion.frequency,
        days: [], timeOfDay: suggestion.timeOfDay, status: 'active', updatedAt: now
      } : item),
      activity: [{
        id: newId(), goalId: goal.id, title: goal.title, amount: 0, unit: goal.unit,
        date: now, kind: 'adjustment', note: barrier
      }, ...current.activity]
    }));
    setComebackGoalId(null); setToast('Your gentler plan is ready. No catch-up needed.');
  }

  function saveReflection(reflection: Reflection) {
    setData(current => ({ ...current, checkIns: [reflection, ...current.checkIns] }));
    setToast('This moment has been saved with care.');
  }

  function saveQuickMood(mood: string) {
    const hour = new Date().getHours();
    const kind: ReflectionKind = hour < 12 ? 'morning' : 'evening';
    saveReflection({ id: newId(), mood, date: isoNow(), kind, note: '', answers: {} });
  }

  async function handleAuth(address: string, password: string, mode: 'signin' | 'signup') {
    if (!client) { setMessage('Cloud sync is not configured. Your garden is saved on this device.'); return; }
    const result = mode === 'signup'
      ? await client.auth.signUp({ email: address, password })
      : await client.auth.signInWithPassword({ email: address, password });
    setMessage(result.error?.message ?? (mode === 'signup' && !result.data.session ? 'Check your email to confirm your account.' : 'Welcome to Bloom.'));
  }

  async function signOut() {
    if (!client || !userId) return;
    if (!cloudReady) {
      setMessage('Bloom is still connecting your garden. Please wait until it has loaded before signing out.');
      return;
    }
    setSyncStatus('syncing');
    const { error: saveError } = await client.from('bloom_user_data').upsert(
      { user_id: userId, payload: data, updated_at: isoNow() },
      { onConflict: 'user_id' }
    );
    if (saveError) {
      setSyncStatus('error');
      setMessage('Bloom could not confirm the latest cloud save. Export a backup and try again before signing out.');
      return;
    }
    const { error } = await client.auth.signOut();
    if (error) { setSyncStatus('error'); setMessage(error.message); return; }
    setData(normalizeData(EMPTY_DATA));
    setSettingsOpen(false);
    setMessage('');
    setToast('Signed out. Your private garden remains in your account.');
  }

  function renameGarden(name: string) {
    setData(current => ({ ...current, displayName: name.trim() || 'My garden' }));
    setToast('Your garden name has been saved.');
  }

  const nav = [
    { label: 'Today' as Tab, icon: Sun, note: 'Your next small step' },
    { label: 'My Garden' as Tab, icon: Sprout, note: 'Intentions and plans' },
    { label: 'Reflect' as Tab, icon: BookOpen, note: 'A moment for yourself' },
    { label: 'My Growth' as Tab, icon: TrendingUp, note: 'Your story over time' }
  ];
  const statusLabel = syncStatus === 'synced' ? 'Synced' : syncStatus === 'syncing' ? 'Saving' : syncStatus === 'loading' ? 'Connecting' : syncStatus === 'error' ? 'Needs attention' : 'On this device';

  return <div className="bloom-app">
    <aside className="bloom-sidebar">
      <a className="bloom-wordmark" href="/" aria-label="Bloom home"><span className="wordmark-icon"><Flower2 size={20}/></span><span>bloom<em>.</em></span></a>
      <div className="sidebar-garden-name"><span><Leaf size={17}/></span><div><b>{data.displayName}</b><small>YOUR PRIVATE SPACE</small></div></div>
      <p className="sidebar-label">YOUR SPACE</p>
      <nav className="primary-nav">{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={tab === item.label ? 'active' : ''} onClick={() => setTab(item.label)}><Icon size={18}/><span>{item.label}</span>{tab === item.label && <i/>}</button>; })}</nav>
      <div className="sidebar-bottom-quote"><div className="sidebar-botanical"><Sprout size={78} strokeWidth={0.8}/></div><b>Become,<br/><em>at your own pace.</em></b><small>Growth is not a race.</small></div>
      <button className="sidebar-settings" onClick={() => setSettingsOpen(true)}><Settings size={17}/> Your account & data</button>
      <div className="sidebar-sync"><span className={'sync-dot sync-' + syncStatus}/><span>{statusLabel}</span></div>
    </aside>

    <div className="bloom-main">
      <header className="bloom-topbar">
        <div className="topbar-context"><span>YOUR PERSONAL GROWTH SPACE</span><b>/ {tab.toUpperCase()}</b></div>
        <div className="topbar-actions"><span className="topbar-date"><Sun size={14}/>{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span><button className="topbar-settings" onClick={() => setSettingsOpen(true)} aria-label="Open account and settings"><Settings size={18}/></button></div>
      </header>

      <main className="bloom-content">
        {tab === 'Today' && <TodayScreen data={data} onLog={logAction} onCreate={openCreate} onReflect={() => setTab('Reflect')} onComeBack={goal => setComebackGoalId(goal.id)} onQuickMood={saveQuickMood} onOpenGoal={goal => setDetailGoalId(goal.id)} onGarden={() => setTab('My Garden')}/>}
        {tab === 'My Garden' && <GardenScreen data={data} onCreate={openCreate} onOpenGoal={goal => setDetailGoalId(goal.id)} onLog={goal => logAction(goal, 'step')}/>}
        {tab === 'Reflect' && <ReflectScreen data={data} onSave={saveReflection}/>}
        {tab === 'My Growth' && <GrowthScreen data={data}/>}
      </main>
      <footer className="bloom-footer"><span>bloom<em>.</em> · A softer way to grow.</span><span>MADE FOR THE IN-BETWEEN MOMENTS <Leaf size={13}/></span></footer>
    </div>

    <nav className="mobile-bottom-nav" aria-label="Main navigation">{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={tab === item.label ? 'active' : ''} onClick={() => setTab(item.label)}><Icon size={19}/><span>{item.label}</span></button>; })}</nav>

    {editorOpen && <GoalEditor draft={draft} setDraft={setDraft} step={editorStep} setStep={setEditorStep} editing={!!editingGoal} onClose={() => setEditorOpen(false)} onSave={saveGoal}/>}
    {detailGoal && <GoalDetailModal goal={detailGoal} lastAction={lastActionForGoal(detailGoal, data.activity)} onClose={() => setDetailGoalId(null)} onEdit={() => openEdit(detailGoal)} onLog={logAction} onComeBack={() => { setComebackGoalId(detailGoal.id); setDetailGoalId(null); }} onStatus={status => updateGoalStatus(detailGoal, status)}/>}
    {comebackGoal && <ComeBackModal goal={comebackGoal} onClose={() => setComebackGoalId(null)} onApply={applyComeback}/>}
    {settingsOpen && <SettingsModal data={data} email={email} syncStatus={syncStatus} client={client} onClose={() => setSettingsOpen(false)} onRename={renameGarden} onAuthChange={handleAuth} onSignOut={() => void signOut()} message={message} setMessage={setMessage}/>}
    {toast && <div className="bloom-toast" role="status"><CheckCircle2 size={16}/>{toast}</div>}
  </div>;
}
