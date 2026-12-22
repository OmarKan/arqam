import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavCtx, StatsCtx, TabBar, type Nav, type SetupRange, type SheetSpec, type Tab } from './components/ui';
import { startTicker, useActive } from './lib/active';
import { db, getMeta } from './lib/db';
import { computeStats } from './lib/stats';
import { normalizeMastery } from './lib/mastery';
import Home from './screens/Home';
import Memorize from './screens/Memorize';
import Revise from './screens/Revise';
import { SheetHost } from './screens/Sheets';

export default function App() {
  const mems = useLiveQuery(() => db.memorizations.toArray(), []);
  const revs = useLiveQuery(() => db.revisions.toArray(), []);
  const act = useActive();
  const [now, setNow] = useState(Date.now());
  const [tab, setTabState] = useState<Tab>(() => (act.rev ? 'rev' : act.mem ? 'mem' : 'home'));
  const [sheets, setSheets] = useState<SheetSpec[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [setupRange, setSetupRange] = useState<SetupRange | null>(null);
  const [homeScroll, setHomeScroll] = useState<string | null>(null);

  useEffect(() => startTicker(), []);
  // Keep "today" and "days ago" correct when the app stays open across midnight.
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 60_000);
    const onVis = () => document.visibilityState === 'visible' && setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const masteryRaw = useLiveQuery(() => getMeta<unknown>('mastery', null), [], null);
  const mastery = useMemo(() => normalizeMastery(masteryRaw), [masteryRaw]);
  const stats = useMemo(() => computeStats(mems ?? [], revs ?? [], now, mastery), [mems, revs, now, mastery]);

  const setTab = useCallback((t: Tab) => {
    setTabState(t);
    setSheets([]);
  }, []);
  const nav: Nav = useMemo(() => ({
    tab,
    setTab,
    open: (s) => setSheets((st) => [...st, s]),
    close: () => setSheets((st) => st.slice(0, -1)),
    closeAll: () => setSheets([]),
    toast: setToastMsg,
    setupRange,
    setSetupRange,
    homeScroll,
    setHomeScroll: (id) => { if (id) setTabState('home'); setHomeScroll(id); },
  }), [tab, setTab, setupRange, homeScroll]);

  if (!mems || !revs) return <div className="app" />;

  const onRevSummary = tab === 'rev' && act.rev && act.rev.i >= act.rev.pages.length;
  return (
    <NavCtx.Provider value={nav}>
      <StatsCtx.Provider value={stats}>
        <div className="app">
          {tab === 'home' && <Home />}
          {tab === 'mem' && <Memorize />}
          {tab === 'rev' && <Revise />}
          {!onRevSummary && <TabBar tab={tab} dot={{ mem: !!act.mem, rev: !!act.rev }} />}
          {sheets.map((s, i) => <SheetHost key={i + s.t} spec={s} />)}
          {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
        </div>
      </StatsCtx.Provider>
    </NavCtx.Provider>
  );
}
