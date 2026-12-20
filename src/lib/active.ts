// In-progress sessions. They live in localStorage so a session survives iOS closing the app,
// and they are written every second. Time only counts while the app is open and visible (Q8).
import { useSyncExternalStore } from 'react';
import { emptyMistakes, type Mistakes } from './db';

export interface ActiveMem {
  page: number;
  elapsed: number;
  running: boolean;
}

export interface ActiveRevPage {
  page: number;
  sec: number;
  m: Mistakes;
}

export interface ActiveRev {
  start: number;
  end: number;
  pages: ActiveRevPage[];
  /** Index of the page on screen; pages.length means the summary card. */
  i: number;
  running: boolean;
}

interface State {
  mem: ActiveMem | null;
  rev: ActiveRev | null;
}

const KEY = 'arqam.active.v1';
let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { mem: null, rev: null, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable or corrupt: start clean */
  }
  return { mem: null, rev: null };
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors; the session still works in memory */
  }
  listeners.forEach((l) => l());
}

export const active = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  setMem(mem: ActiveMem | null) {
    commit({ ...state, mem });
  },
  setRev(rev: ActiveRev | null) {
    commit({ ...state, rev });
  },
  startRev(start: number, end: number) {
    const pages = [];
    for (let p = start; p <= end; p++) pages.push({ page: p, sec: 0, m: emptyMistakes() });
    commit({ ...state, rev: { start, end, pages, i: 0, running: true } });
  },
  /** Adds elapsed seconds to whatever timer is running. */
  tick(sec: number) {
    let { mem, rev } = state;
    let changed = false;
    if (mem?.running) {
      mem = { ...mem, elapsed: mem.elapsed + sec };
      changed = true;
    }
    if (rev?.running && rev.i < rev.pages.length) {
      const pages = rev.pages.slice();
      pages[rev.i] = { ...pages[rev.i], sec: pages[rev.i].sec + sec };
      rev = { ...rev, pages };
      changed = true;
    }
    if (changed) commit({ mem, rev });
  },
};

export function useActive(): State {
  return useSyncExternalStore(active.subscribe, active.get);
}

/** Drives the timers. Ticks only while the page is visible, and never counts a gap longer
 * than two seconds, so time while the app is closed or suspended is not counted (Q8). */
export function startTicker() {
  let last = performance.now();
  const iv = setInterval(() => {
    const now = performance.now();
    const delta = Math.min(2000, now - last);
    last = now;
    if (document.visibilityState === 'visible') active.tick(delta / 1000);
  }, 1000);
  const onVis = () => {
    last = performance.now();
  };
  document.addEventListener('visibilitychange', onVis);
  return () => {
    clearInterval(iv);
    document.removeEventListener('visibilitychange', onVis);
  };
}
