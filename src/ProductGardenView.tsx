import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, BookOpen, Check, ChevronRight, CirclePlus, Download, Flower2, Leaf, Plus, RotateCcw, Settings, ShieldCheck, Sparkles, Sprout, TrendingUp, X } from 'lucide-react';
import './prototype.css';
import './product-prototype.css';
import {
  CATEGORIES, goalsForToday, meaningfulPatterns, weekActivityCounts,
  type BloomData, type Barrier, type Goal, type GoalStatus, type Reflection, type ReflectionKind
} from './model';

type Tab = 'Garden' | 'Insights' | 'Reflect';
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };
type Props = {
  data: BloomData;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  onCreate: () => void;
  onLog: (goal: Goal, kind: 'step' | 'minimum') => void;
  onOpenGoal: (goal: Goal) => void;
  onComeBack: (goal: Goal) => void;
  onSaveReflection: (reflection: Reflection) => void;
  onSettings: () => void;
  syncStatus: 'local' | 'loading' | 'synced' | 'syncing' | 'error';
};

function PlantArt({ small = false }: { small?: boolean }) {
  return <svg className={small ? 'p-plant-art p-small' : 'p-plant-art'} viewBox="0 0 170 190" fill="none" aria-hidden="true">
    <path d="M84 178C81 147 91 119 83 90C78 70 67 52 51 39M86 139C109 124 120 104 126 80M82 153C59 142 44 126 37 105M85 97C101 73 101 49 88 26" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M52 42C29 39 18 21 25 7C48 9 61 24 52 42Z" fill="currentColor"/>
    <path d="M125 82C131 57 150 48 164 57C159 81 141 93 125 82Z" fill="currentColor" opacity=".8"/>
    <path d="M38 107C16 110 4 95 8 79C29 76 43 88 38 107Z" fill="currentColor" opacity=".8"/>
    <path d="M88 29C72 13 76 -3 90 -13C106 4 105 19 88 29Z" fill="currentColor"/>
    <path d="M84 179C65 180 53 184 47 188M84 179C102 179 115 184 122 188" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".55"/>
  </svg>;
}


function GoalArt({ goal }: { goal: Goal }) {
  const descriptor = [goal.title, goal.category, goal.action].filter(Boolean).join(' ').toLowerCase();
  if (/read|book|chapter|novel|literature|study/.test(descriptor)) {
    return <svg className="p-goal-art p-goal-art-book" viewBox="0 0 100 82" fill="none" aria-hidden="true">
      <path d="M50 24C36 14 21 13 8 18V64C24 59 39 61 50 73C61 61 76 59 92 64V18C79 13 64 14 50 24Z" fill="#eaf0e4" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
      <path d="M50 24V73" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M15 27C26 24 36 27 44 32M15 37C27 34 36 37 44 42M15 48C27 45 36 48 44 53" stroke="#90a98a" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M56 32C65 26 75 25 85 28M56 42C65 36 75 35 85 38M56 53C65 47 75 46 85 49" stroke="#90a98a" strokeWidth="1.5" strokeLinecap="round"/>
      <g className="p-goal-book-flip"><path d="M50 24C62 16 77 14 92 18V64C76 59 62 61 50 73V24Z" fill="#f8faf4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/><path d="M57 32C67 26 77 25 85 28M57 43C67 37 77 36 85 39M57 54C67 48 77 47 85 50" stroke="#91a88b" strokeWidth="1.4" strokeLinecap="round"/></g>
      <path d="M11 15C22 10 38 12 50 20C62 12 78 10 89 15" stroke="#b6c5a5" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>;
  }
  if (/workout|work out|gym|strength|exercise|fitness|run|running|body|muscle|train/.test(descriptor)) {
    return <svg className="p-goal-art p-goal-art-fitness" viewBox="0 0 100 82" fill="none" aria-hidden="true">
      <path d="M22 30V52M15 34V48M8 38V44M78 30V52M85 34V48M92 38V44M22 41H78" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
      <path d="M34 22C43 17 57 17 66 22M34 60C43 65 57 65 66 60" stroke="#9bb58b" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="50" cy="41" r="27" stroke="#b8c9aa" strokeWidth="1.2" strokeDasharray="2 5"/>
    </svg>;
  }
  if (/relationship|friend|family|partner|connect|love|social/.test(descriptor)) {
    return <svg className="p-goal-art p-goal-art-connection" viewBox="0 0 100 82" fill="none" aria-hidden="true">
      <path d="M50 67C43 52 33 37 22 26M50 67C56 50 67 34 80 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M24 28C9 25 8 12 17 8C25 5 31 12 31 18C36 10 46 11 48 19C51 29 38 37 24 28Z" fill="#c6d6b8" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M76 25C63 23 61 11 70 7C78 4 84 11 84 17C89 9 98 11 99 19C100 28 87 34 76 25Z" fill="#e5c7ba" stroke="#9a8276" strokeWidth="1.4" transform="translate(-5 0)"/>
      <path d="M50 67V76M39 76H61" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>;
  }
  if (/career|work|business|project|professional|finance/.test(descriptor)) {
    return <svg className="p-goal-art p-goal-art-career" viewBox="0 0 100 82" fill="none" aria-hidden="true">
      <path d="M50 8L57 29L79 30L62 44L68 66L50 53L32 66L38 44L21 30L43 29L50 8Z" fill="#e8ecdc" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
      <circle cx="50" cy="39" r="8" fill="#c4d2b2" stroke="currentColor" strokeWidth="1.4"/>
      <path d="M50 2V9M13 68L20 62M87 68L80 62" stroke="#9cb391" strokeWidth="1.7" strokeLinecap="round"/>
    </svg>;
  }
  return <PlantArt small/>;
}


function HeroBranch({ className }: { className: string }) {
  return <svg className={className} viewBox="0 0 430 520" fill="none" aria-hidden="true">
    <path d="M37 510C93 427 103 348 151 281C194 220 247 164 368 37" stroke="#527b59" strokeWidth="5" strokeLinecap="round" opacity=".8"/>
    <path d="M121 344C81 324 54 286 52 242M174 271C219 258 248 224 256 179M232 208C189 182 176 140 187 101M286 148C332 147 366 123 385 83" stroke="#527b59" strokeWidth="3" strokeLinecap="round" opacity=".72"/>
    <g className="p-hero-leaf">
      <path d="M57 247C8 236-8 193 8 151C57 160 83 202 57 247Z" fill="#78996f"/>
      <path d="M15 163C34 191 46 218 57 247" stroke="#dce8d1" strokeWidth="2" opacity=".75"/>
    </g>
    <g className="p-hero-leaf">
      <path d="M254 184C264 129 310 105 352 122C345 177 302 207 254 184Z" fill="#9bb58a"/>
      <path d="M345 130C311 151 281 166 254 184" stroke="#edf2e5" strokeWidth="2" opacity=".8"/>
    </g>
    <g className="p-hero-leaf">
      <path d="M190 105C161 64 176 20 213 0C250 39 240 83 190 105Z" fill="#5f8762"/>
      <path d="M211 9C202 43 196 75 190 105" stroke="#dce8d1" strokeWidth="2" opacity=".75"/>
    </g>
    <g className="p-hero-leaf">
      <path d="M145 294C94 296 64 263 68 221C118 211 155 244 145 294Z" fill="#b0c39a"/>
      <path d="M76 228C101 251 122 272 145 294" stroke="#eff3e8" strokeWidth="2" opacity=".8"/>
    </g>
    <g className="p-hero-leaf">
      <path d="M365 87C365 38 397 9 430 12C437 61 410 94 365 87Z" fill="#78996f"/>
      <path d="M425 20C405 45 385 66 365 87" stroke="#e8efdf" strokeWidth="2" opacity=".75"/>
    </g>
  </svg>;
}

function ButterflyArt() {
  return <svg className="p-butterfly-svg" viewBox="0 0 160 126" fill="none" aria-hidden="true">
    <g className="p-butterfly-wing p-butterfly-wing-left">
      <path d="M76 59C55 20 18 2 8 23C-4 49 23 72 69 70C43 76 31 97 48 109C65 118 77 91 80 68Z" fill="#dbe7d2" stroke="#56745d" strokeWidth="2"/>
      <path d="M16 28C39 39 57 51 76 61M15 35C31 58 47 67 70 69M50 104C58 88 68 77 79 66" stroke="#91aa86" strokeWidth="1.5" strokeLinecap="round" opacity=".9"/>
      <path d="M27 27C35 24 44 29 47 38C39 42 29 37 27 27Z" fill="#f3e7d4" opacity=".9"/>
    </g>
    <g className="p-butterfly-wing p-butterfly-wing-right">
      <path d="M84 59C105 20 142 2 152 23C164 49 137 72 91 70C117 76 129 97 112 109C95 118 83 91 80 68Z" fill="#e9ddc9" stroke="#56745d" strokeWidth="2"/>
      <path d="M144 28C121 39 103 51 84 61M145 35C129 58 113 67 90 69M110 104C102 88 92 77 81 66" stroke="#9eaa85" strokeWidth="1.5" strokeLinecap="round" opacity=".9"/>
      <path d="M133 27C125 24 116 29 113 38C121 42 131 37 133 27Z" fill="#f5eee2" opacity=".95"/>
    </g>
    <path d="M79 51C74 39 68 31 60 26M81 51C86 39 92 31 100 26" stroke="#405c49" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M79 52C76 65 77 79 81 91C85 79 86 65 82 52Z" fill="#405c49"/>
    <circle cx="80" cy="48" r="3.5" fill="#405c49"/>
    <path d="M78 91L73 100M83 91L88 100" stroke="#405c49" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

function Ring({ value }: { value: number }) {
  return <svg className="p-ring" viewBox="0 0 100 100" aria-label={value + '% grown'}>
    <circle cx="50" cy="50" r="41" fill="none" stroke="#e5e9dd" strokeWidth="7"/>
    <circle cx="50" cy="50" r="41" fill="none" stroke="#b9d778" strokeWidth="7" strokeLinecap="round" strokeDasharray="258" strokeDashoffset={258 - 2.58 * value} transform="rotate(-90 50 50)"/>
    <text x="50" y="49" textAnchor="middle" className="p-ring-num">{value}%</text>
    <text x="50" y="62" textAnchor="middle" className="p-ring-label">GROWN</text>
  </svg>;
}

const todayKey = (date: Date) => date.toDateString();
const shortDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};
const makeId = () => globalThis.crypto?.randomUUID?.() ?? 'reflection-' + Date.now();

export default function ProductGardenView({
  data, tab, onTabChange, onCreate, onLog, onOpenGoal, onComeBack,
  onSaveReflection, onSettings, syncStatus
}: Props) {
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState<GoalStatus | 'all'>('active');
  const [kind, setKind] = useState<ReflectionKind>('evening');
  const [mood, setMood] = useState('Okay');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const isIosDevice = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const gardenPagesRef = useRef<HTMLDivElement | null>(null);
  const scrollSceneRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallHelp(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  function installBloom() {
    if (!installPrompt) {
      setShowInstallHelp(true);
      return;
    }
    void installPrompt.prompt()
      .then(() => installPrompt.userChoice)
      .then((choice) => {
        if (choice.outcome === 'accepted') setIsInstalled(true);
        setInstallPrompt(null);
      })
      .catch(() => setShowInstallHelp(true));
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tab]);

  useEffect(() => {
    if (tab !== 'Garden') return;
    const scene = scrollSceneRef.current;
    if (!scene) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;

    const update = () => {
      raf = 0;
      const rect = scene.getBoundingClientRect();
      const progressStart = window.innerHeight - rect.top;
      const progress = Math.min(1, Math.max(0,
        progressStart / (window.innerHeight + scene.offsetHeight)
      ));
      if (reducedMotion) return;
      const drift = progress - .5;
      const flightY = 69 - progress * 35 + Math.sin(progress * Math.PI) * 3;
      scene.style.setProperty('--flight-progress', progress.toFixed(4));
      scene.style.setProperty('--flight-x', (84 + progress * 8) + '%');
      scene.style.setProperty('--flight-y', flightY + '%');
      scene.style.setProperty('--flight-tilt', (-15 + progress * 29) + 'deg');
      scene.style.setProperty('--far-shift', (drift * -42) + 'px');
      scene.style.setProperty('--mid-shift', (drift * -88) + 'px');
      scene.style.setProperty('--front-shift', (drift * -132) + 'px');
      scene.style.setProperty('--copy-shift', (drift * 22) + 'px');
    };
    const onScroll = () => { if (!raf) raf = window.requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'Garden') return;
    const pages = gardenPagesRef.current?.querySelectorAll<HTMLElement>(
      '.p-garden-page-intro, .p-garden-page-note'
    );
    if (!pages?.length || typeof IntersectionObserver === 'undefined') return;

    const setCurrent = (current: Element) => {
      pages.forEach(page => page.classList.toggle('is-current', page === current));
    };
    setCurrent(pages[0]);
    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter(entry => entry.isIntersecting && entry.intersectionRatio >= .5)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setCurrent(current.target);
    }, { root: null, threshold: [.25, .5, .7, .9] });
    pages.forEach(page => observer.observe(page));
    return () => observer.disconnect();
  }, [tab]);

  const activeGoals = useMemo(() => data.goals.filter(goal => goal.status === 'active'), [data.goals]);
  const todayGoals = useMemo(() => goalsForToday(data.goals), [data.goals]);
  const trackedGoals = data.goals.filter(goal => goal.status !== 'archived');
  const average = trackedGoals.length
    ? Math.round(trackedGoals.reduce((sum, goal) => sum + Math.min(goal.progress / goal.target, 1), 0) / trackedGoals.length * 100)
    : 0;
  const reached = trackedGoals.filter(goal => goal.progress >= goal.target).length;
  const weekCounts = weekActivityCounts(data.activity);
  const weekTotal = weekCounts.reduce((sum, count) => sum + count, 0);
  const maxBars = Math.max(1, ...weekCounts);
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return { label: date.toLocaleDateString(undefined, { weekday: 'short' }), date: todayKey(date), isToday: index === 6 };
  });
  const visibleGoals = data.goals.filter(goal =>
    (status === 'all' || goal.status === status) &&
    (category === 'All' || goal.category === category)
  );
  const bars = weekCounts.map((count, index) => ({
    count, day: weekDays[index], height: Math.max(count ? 10 : 3, (count / maxBars) * 100)
  }));
  const completedThisWeek = weekTotal;
  const savedCount = data.checkIns.filter(item => item.kind === kind).length;

  const promptSets: Record<ReflectionKind, { key: string; title: string; hint: string }[]> = {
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
  const reflectionTitles: Record<ReflectionKind, string> = {
    morning: 'A little clarity for the day',
    evening: 'A gentle close to the day',
    weekly: 'A wider view of your week'
  };
  const patterns = meaningfulPatterns(data.goals, data.activity);
  const recent = data.activity.slice(0, 8);
  const done = data.goals.filter(goal => goal.progress >= goal.target && goal.status !== 'archived').length;
  const nav = [
    { name: 'Garden' as Tab, icon: Sprout },
    { name: 'Insights' as Tab, icon: TrendingUp },
    { name: 'Reflect' as Tab, icon: BookOpen }
  ];
  const syncLabel = syncStatus === 'synced' ? 'YOUR GARDEN IS SYNCED' : syncStatus === 'syncing' ? 'SAVING YOUR GARDEN' : syncStatus === 'loading' ? 'CONNECTING YOUR GARDEN' : syncStatus === 'error' ? 'SYNC NEEDS ATTENTION' : 'SAVED ON THIS DEVICE';

  function saveReflection(event: FormEvent) {
    event.preventDefault();
    onSaveReflection({ id: makeId(), mood, date: new Date().toISOString(), kind, note: '', answers });
    setAnswers({});
    setMood('Okay');
  }

  return <div className="p-shell">
    <aside className="p-sidebar">
      <a href="/" className="p-brand"><span><Flower2 size={21}/></span>bloom<span className="p-dot">.</span></a>
      <div className="p-garden-label"><span><Leaf size={17}/></span><div><b>{data.displayName || 'My little world'}</b><small>PERSONAL GROWTH SPACE</small></div><ChevronRight size={14}/></div>
      <small className="p-nav-caption">YOUR SPACE</small>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.name} className={tab === item.name ? 'active' : ''} onClick={() => onTabChange(item.name)}><Icon size={18}/>{item.name}<i/></button>; })}</nav>
      <div className="p-side-quote"><div className="p-side-plant"><PlantArt/></div><b>There is no rush<br/>to become.</b><small>Grow at your own pace.</small></div>
      <div className="p-side-foot">01 / 03 <span>THE BLOOM METHOD</span></div>
      <button className="p-sidebar-account" onClick={onSettings}><Settings size={15}/> Account & data</button>
    </aside>

    <main className="p-main">
      <header className="p-top">
        <span className="p-top-location">YOUR SPACE <b>/ {tab.toUpperCase()}</b></span>
        <nav className="p-inline-nav" aria-label="Main navigation">{nav.map(item => { const Icon = item.icon; return <button type="button" key={item.name} className={tab === item.name ? 'active' : ''} onClick={() => onTabChange(item.name)} aria-current={tab === item.name ? 'page' : undefined}><Icon size={18}/><span>{item.name}</span></button>; })}</nav>
        <div className="p-top-tools">
          {!isInstalled && <button type="button" className="p-install-btn" onClick={installBloom} aria-label="Install Bloom"><Download size={15}/><span>Install</span></button>}
          <span className="p-sync-label"><i/> {syncLabel}</span>
          <button type="button" onClick={onSettings} aria-label="Open account and settings">{(data.displayName || 'N').slice(0, 1).toUpperCase()}</button>
        </div>
      </header>

      {tab === 'Garden' && <div className="p-content p-garden-pages" ref={gardenPagesRef}>
        <section className="p-hero p-hero-immersive p-garden-page p-garden-page-intro is-current" aria-label="Welcome to Bloom">
          <div className="p-hero-atmosphere" aria-hidden="true"/>
          <HeroBranch className="p-hero-branch p-hero-branch-left"/>
          <HeroBranch className="p-hero-branch p-hero-branch-right"/>
          <div className="p-hero-copy">
            <small className="p-kicker"><i/> A LITTLE MORE YOU, EVERY DAY</small>
            <h1>There is no rush<br/><em>to become.</em></h1>
            <p>Grow at your own pace. Small intentions, tended with care.</p>
            <div className="p-hero-actions">
              <button className="p-dark-btn" onClick={onCreate}><Plus size={16}/> Plant an intention</button>
              <button className="p-link" onClick={() => onTabChange('Insights')}>Explore your growth <ArrowUpRight size={16}/></button>
            </div>
          </div>
          <div className="p-butterfly-perch-leaf" aria-hidden="true"><span/></div>
          <div className="p-hero-butterfly p-butterfly-perched" aria-hidden="true"><ButterflyArt/></div>
          <div className="p-hero-foreground-leaves" aria-hidden="true"><span/><span/><span/></div>
          <div className="p-hero-bottom-note">GROW AT YOUR OWN PACE <Leaf size={14}/></div>
        </section>

        <section className="p-scroll-story p-garden-page p-garden-page-note" ref={scrollSceneRef} aria-label="A layered view of your growing garden">
          <div className="p-scroll-stage">
            <div className="p-parallax-layer p-parallax-far" style={{ transform: 'translate3d(0,var(--far-shift,0px),0)' }}>
              <div className="p-scroll-sun"/><div className="p-scroll-ridge p-ridge-back"/><div className="p-scroll-ridge p-ridge-front"/>
              <div className="p-scroll-tree p-scroll-tree-left"><PlantArt small/></div><div className="p-scroll-tree p-scroll-tree-right"><PlantArt small/></div>
              <span className="p-scroll-star p-scroll-star-one"/><span className="p-scroll-star p-scroll-star-two"/>
            </div>
            <div className="p-parallax-layer p-parallax-mid" style={{ transform: 'translate3d(0,var(--mid-shift,0px),0)' }}>
              <div className="p-scroll-meadow p-meadow-back"/><div className="p-scroll-tree p-scroll-tree-middle"><PlantArt/></div><div className="p-scroll-tree p-scroll-tree-coral"><PlantArt small/></div>
              <div className="p-scroll-flower p-flower-one"/><div className="p-scroll-flower p-flower-two"/>
            </div>
            <div className="p-parallax-layer p-parallax-front" style={{ transform: 'translate3d(0,var(--front-shift,0px),0)' }}>
              <div className="p-scroll-meadow p-meadow-front"/><div className="p-scroll-grass p-grass-left"/><div className="p-scroll-grass p-grass-right"/><div className="p-scroll-leaf p-leaf-left"/><div className="p-scroll-leaf p-leaf-right"/>
            </div>
            <svg className="p-butterfly-trail" viewBox="0 0 1000 450" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="1000" d="M840 310 C865 280 885 340 900 250 S915 155 930 130"/>
            </svg>
            <div className="p-scroll-butterfly" aria-hidden="true"><ButterflyArt/></div>
            <div className="p-scroll-copy" style={{ transform: 'translate3d(0,var(--copy-shift,0px),0)' }}>
              <small>THE ART OF GROWING · FIELD NOTE 01</small><h2>Slow growth<br/>is <em>still growth.</em></h2><p>Let the world unfold at its own pace. You can, too.</p><span><i/> A LITTLE FURTHER, A LITTLE CLOSER</span>
            </div>
            <div className="p-scroll-index">01 <i/> 03</div><div className="p-scroll-bottom">A WORLD THAT GROWS WITH YOU <Leaf size={13}/></div>
          </div>
        </section>

        <section className="p-today-card p-garden-page p-garden-page-today">
          <div className="p-today-heading"><small>YOUR GARDEN · TODAY</small><span>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
          {todayGoals.length ? <div className="p-today-focus">
            <span className="p-today-leaf"><Leaf size={18}/></span>
            <div className="p-today-copy">
              <small>ONE THING WORTH TENDING</small>
              <h2>{todayGoals[0].title}</h2>
              <p>{todayGoals[0].action || todayGoals[0].minimumAction}</p>
              <div className="p-today-minimum">
                <small>YOUR SMALLER STEP</small>
                <p>{todayGoals[0].minimumAction || 'Choose a manageable version when you need one.'}</p>
              </div>
            </div>
            <div className="p-today-actions">
              <button className="p-dark-btn" onClick={() => onLog(todayGoals[0], 'step')}><Check size={14}/> I did this</button>
              <button className="p-action-choice" onClick={() => onLog(todayGoals[0], 'minimum')}>
                <span>I did the smaller step</span>
                <small>Logs the easier action shown beside this card.</small>
              </button>
              <button className="p-action-choice" onClick={() => onComeBack(todayGoals[0])}>
                <span>Adjust my plan</span>
                <small>Tell Bloom what is getting in the way and choose an easier version.</small>
              </button>
            </div>
          </div> : <div className="p-today-empty"><span className="p-today-leaf"><Leaf size={18}/></span><div><small>A LITTLE SPACE, JUST FOR YOU</small><h2>{activeGoals.length ? 'Nothing is scheduled today.' : 'There is room for something to grow.'}</h2><p>{activeGoals.length ? 'Your intentions are resting until the days you chose. Leave this space open, or choose something yourself.' : 'Start with one intention. It does not need to be ambitious to matter.'}</p></div>{!activeGoals.length && <button className="p-dark-btn" onClick={onCreate}><Plus size={14}/> Plant your first intention</button>}</div>}
          {todayGoals.length > 1 && <div className="p-today-more"><span>ALSO ON YOUR MIND</span>{todayGoals.slice(1).map(goal => <button key={goal.id} onClick={() => onOpenGoal(goal)}>{goal.title}<ChevronRight size={13}/></button>)}</div>}
        </section>

        <section className="p-overview p-garden-page p-garden-page-overview">
          <div className="p-section-head"><div><small>YOUR GROWING SEASON</small><h2>A little progress, <em>beautifully counted.</em></h2></div><span>YOUR GARDEN · TODAY</span></div>
          <div className="p-stats">
            <article className="p-stat-feature"><Ring value={average}/><div><small>OVERALL GROWTH</small><b>{average}%</b><span>Your efforts are taking shape.</span></div><Sparkles className="p-spark"/></article>
            <article className="p-stat"><span className="p-stat-icon"><Sprout size={17}/></span><small>ACTIVE INTENTIONS</small><b>{String(activeGoals.length).padStart(2, '0')}</b><span>Things you are nurturing</span></article>
            <article className="p-stat"><span className="p-stat-icon p-icon-rose"><Flower2 size={17}/></span><small>IN FULL BLOOM</small><b>{String(done).padStart(2, '0')}</b><span>First markers reached</span></article>
            <article className="p-week"><div><b>YOUR WEEK</b><small>7 DAYS</small></div><div className="p-bars">{bars.map((bar, index) => <i key={index} className={bar.day.isToday ? 'today' : ''} style={{ height: bar.height + '%', animationDelay: index * 80 + 'ms' }}/>)}</div><div className="p-days">{bars.map((bar, index) => <i key={index}>{bar.day.label.slice(0, 1)}</i>)}</div><span className="p-week-total">{weekTotal} small actions recorded</span></article>
          </div>
        </section>

        <section className="p-intentions p-garden-page p-garden-page-goals">
          <div className="p-section-head"><div><small>THE THINGS YOU'RE TENDING</small><h2>Your intentions<span>.</span></h2></div><button className="p-add-link" onClick={onCreate}><CirclePlus size={17}/> Add new</button></div>
          <div className="p-filters">{['All', ...CATEGORIES].map(item => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item === 'All' ? 'Everything' : item}</button>)}</div>
          <div className="p-status-filters" aria-label="Filter intentions by status">{(['active', 'paused', 'archived', 'all'] as const).map(item => <button key={item} className={status === item ? 'active' : ''} onClick={() => setStatus(item)}>{item === 'all' ? 'All statuses' : item[0].toUpperCase() + item.slice(1)}</button>)}</div>
          <div className="p-goals">{visibleGoals.map((goal, index) => {
            const pct = Math.min(100, Math.round(goal.progress / goal.target * 100));
            const tone = goal.color === 'lavender' || goal.color === 'terracotta' ? 'rose' : goal.color === 'sand' ? 'lime' : 'moss';
            return <article key={goal.id} className={'p-goal p-tone-' + tone} style={{ animationDelay: index * 70 + 'ms' }}>
              <span className={'p-goal-state p-goal-status-outside p-state-' + goal.status}>{goal.status === 'active' ? 'ACTIVE' : goal.status.toUpperCase()}</span>
              <button className="p-goal-open" onClick={() => onOpenGoal(goal)} aria-label={'Open intention ' + goal.title}>
                <span className="p-goal-meta">
                  <b>{goal.category.toUpperCase()}</b>
                </span>
                <span className="p-goal-plant"><GoalArt goal={goal}/></span>
                <span className="p-goal-title">{goal.title}</span>
                <span className="p-goal-action">{goal.action || 'A small intention you are choosing to nurture.'}</span>
                <span className="p-count"><b>{goal.progress}</b><span>/ {goal.target} {goal.unit}</span><small>{pct}% of your first target</small></span>
                <span className="p-track"><i style={{ width: pct + '%' }}/></span>
              </button>
              {goal.status === 'active' && <button className="p-goal-log" onClick={() => onLog(goal, 'step')} aria-label={'Log a step for ' + goal.title}><Plus size={15}/> Log a step</button>}
            </article>;
          })}
          <button className="p-new" onClick={onCreate}><span><Plus size={22}/></span><b>Something new<br/>is taking shape.</b><small>Make a little room for it <ArrowUpRight size={13}/></small></button></div>
          {!visibleGoals.length && <p className="p-empty">Nothing in this view yet. You can change the filters or add a new intention.</p>}
        </section>

        <section className="p-quote p-garden-page p-garden-page-quote"><b>“</b><div><small>A NOTE TO COME BACK TO</small><p>You don't have to bloom all at once.<br/><em>Even the quiet days are part of your becoming.</em></p></div><i>bloom.</i></section>
      </div>}

      {tab === 'Insights' && <div className="p-content p-sub">
        <small className="p-section-tag">THE SHAPE OF YOUR PROGRESS</small><h1>Your growth,<br/><em>in its own rhythm.</em></h1><p>A gentle look at the things you've been tending. Only recorded actions appear here.</p>
        <div className="p-insights p-insights-product">
          <article className="p-insight-dark"><small>SMALL ACTIONS · LAST 7 DAYS</small><b>{weekTotal}</b><span>{weekTotal === 0 ? 'There is no target to catch up with. A new beginning is always available.' : 'A collection of moments that add up.'}</span><Ring value={average}/></article>
          <article className="p-insight-list"><small>YOUR INTENTIONS</small>{activeGoals.length ? activeGoals.map(goal => <div key={goal.id}><span>{goal.title}</span><b>{Math.min(100, Math.round(goal.progress / goal.target * 100))}%</b><i><em style={{ width: Math.min(100, goal.progress / goal.target * 100) + '%' }}/></i></div>) : <p className="p-insight-empty">Your active intentions will appear here when you plant one.</p>}</article>
          <article className="p-insight-week"><small>A WEEK OF SHOWING UP</small><div className="p-big-bars">{bars.map((bar, index) => <i key={index} className={bar.day.isToday ? 'today' : ''} style={{ height: bar.height + '%' }}/>)}</div><div className="p-insight-days">{bars.map(bar => <span key={bar.day.date}>{bar.day.label}</span>)}</div><p>Consistency isn't a straight line. It's returning, again and again.</p></article>
          <article className="p-history-card"><small>PATTERNS, NOT GRADES</small><h2>What your history can show.</h2>{patterns.length ? patterns.slice(0, 5).map((pattern, index) => <p key={index}><Leaf size={14}/>{pattern}</p>) : <p><Leaf size={14}/>As you record small actions, this space will reflect what is actually happening in your garden. No guesses, no generic labels.</p>}</article>
          <article className="p-history-card"><small>YOUR RECENT STEPS</small><h2>A record of the little things.</h2>{recent.length ? recent.map(item => <div className="p-history-item" key={item.id}><span>{item.title}</span><small>{item.kind === 'minimum' ? 'Smaller step' : item.kind === 'adjustment' ? 'Plan adjusted' : item.kind === 'paused' ? 'Intention paused' : item.kind === 'resumed' ? 'Intention resumed' : item.kind === 'archived' ? 'Intention archived' : 'Step recorded'}{item.kind === 'minimum' && item.note ? ': ' + item.note : ''} · {shortDate(item.date)}</small></div>) : <p className="p-insight-empty">Your first small action will appear here. It does not need to be a big one.</p>}</article>
          <article className="p-history-card"><small>CHANGES ARE PROGRESS TOO</small><h2>Every intention has seasons.</h2><div className="p-status-summary"><span>{activeGoals.length} active</span><span>{data.goals.filter(goal => goal.status === 'paused').length} paused</span><span>{data.goals.filter(goal => goal.status === 'archived').length} archived</span></div><p>You can change direction, take a pause or begin again. All of it belongs to your growth.</p>{data.checkIns[0] && <blockquote>{data.checkIns[0].mood} · {shortDate(data.checkIns[0].date)}<br/>{data.checkIns[0].note || Object.values(data.checkIns[0].answers).find(Boolean) || 'A moment you chose to keep.'}</blockquote>}</article>
          <article className="p-history-card"><small>PRIVATE MOMENTS</small><h2>Reflections saved.</h2><b className="p-history-number">{data.checkIns.length}</b><p>Moments you chose to notice and keep.</p><button className="p-link" onClick={() => onTabChange('Reflect')}>Visit your reflections <ArrowUpRight size={14}/></button></article>
        </div>
      </div>}

      {tab === 'Reflect' && <div className="p-content p-sub">
        <small className="p-section-tag">A MOMENT TO PAUSE</small><h1>Come back<br/><em>to yourself.</em></h1><p>There's nothing to fix right now. Just notice how you feel.</p>
        <div className="p-reflect-layout">
          <form className="p-reflect p-reflect-product" onSubmit={saveReflection}>
            <div className="p-reflection-tabs" role="tablist" aria-label="Reflection type">{(['morning', 'evening', 'weekly'] as ReflectionKind[]).map(item => <button type="button" key={item} role="tab" aria-selected={kind === item} className={kind === item ? 'active' : ''} onClick={() => setKind(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
            <div className="p-reflect-intro"><small>{kind.toUpperCase()} REFLECTION · {savedCount} SAVED</small><h2>{reflectionTitles[kind]}</h2><p>Reflection is optional. There is no perfect answer, and no need to write every day.</p></div>
            <label className="p-mood-label">HOW ARE YOU FEELING?</label>
            <div className="p-moods">{['Radiant', 'Good', 'Okay', 'Low', 'Tender'].map((item, index) => <button type="button" key={item} className={mood === item ? 'active' : ''} onClick={() => setMood(item)}><i className={'mood-' + index}/><b>{item}</b></button>)}</div>
            {promptSets[kind].map((prompt, index) => <label className="p-reflect-prompt" key={prompt.key}><span><b>{String(index + 1).padStart(2, '0')}</b>{prompt.title}</span><small>{prompt.hint}</small><textarea rows={3} value={answers[prompt.key] ?? ''} onChange={event => setAnswers(current => ({ ...current, [prompt.key]: event.target.value }))} placeholder="Write a few words, or leave this blank..."/></label>)}
            <div className="p-reflect-foot"><small><ShieldCheck size={14}/> Your reflections stay private to your Bloom account.</small><button className="p-dark-btn" type="submit"><Check size={15}/> Save this moment</button></div>
          </form>
          <aside className="p-reflect-aside"><div className="p-reflect-art"><PlantArt/></div><small>A NOTE TO YOURSELF</small><h2>You are allowed to<br/><em>be a work in progress.</em></h2><p>Some days bring clarity. Others only bring questions. Both belong in your story.</p><div className="p-reflect-history"><b>Your recent moments</b>{data.checkIns.slice(0, 4).map(item => <div key={item.id}><span>{item.mood}</span><small>{shortDate(item.date)}</small></div>)}{!data.checkIns.length && <small>Your reflections will gently collect here.</small>}</div></aside>
        </div>
      </div>}

      <footer className="p-footer"><span>Bloom — a softer way to grow.</span><span>MADE FOR THE IN-BETWEEN MOMENTS <Leaf size={13}/></span></footer>
    </main>

    <nav className="p-bottom-tab-bar" aria-label="Main navigation">
      {nav.map(item => {
        const Icon = item.icon;
        return <button type="button" key={item.name} className={tab === item.name ? 'active' : ''} onClick={() => onTabChange(item.name)} aria-current={tab === item.name ? 'page' : undefined}>
          <Icon size={21}/><span>{item.name}</span>
        </button>;
      })}
    </nav>

    {showInstallHelp && <div className="p-install-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowInstallHelp(false); }}>
      <section className="p-install-dialog" role="dialog" aria-modal="true" aria-labelledby="p-install-title">
        <button type="button" className="p-install-close" onClick={() => setShowInstallHelp(false)} aria-label="Close install instructions"><X size={18}/></button>
        <span className="p-install-mark"><Download size={22}/></span>
        <small>MAKE BLOOM YOUR OWN</small>
        <h2 id="p-install-title">Keep Bloom close.</h2>
        {isIosDevice ? <ol>
          <li><b>Open Bloom in Safari.</b> Home Screen installation is available from Safari on iPhone and iPad.</li>
          <li><b>Tap the Share button.</b> It is the square with the upward arrow.</li>
          <li><b>Choose “Add to Home Screen”,</b> then tap “Add”. Bloom will appear alongside your other apps.</li>
        </ol> : <ol>
          <li><b>Open your browser menu.</b> Look for “Install app” or “Add to Home Screen”.</li>
          <li><b>Confirm Install.</b> Bloom will open in its own app window and keep its home-screen icon.</li>
        </ol>}
        <button type="button" className="p-dark-btn" onClick={() => setShowInstallHelp(false)}>Got it</button>
      </section>
    </div>}
    <div className="p-toast-region" aria-live="polite"/>
  </div>;
}
