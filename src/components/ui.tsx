import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { Stats } from '../lib/stats';
import { IClose, IHome, IMemorizeTab, IReviseTab } from './icons';

export type Tab = 'home' | 'mem' | 'rev';
export type SheetSpec =
  | { t: 'page'; page: number }
  | { t: 'sora'; n: number }
  | { t: 'mem'; id: number }
  | { t: 'rev'; id: number }
  | { t: 'settings' }
  | { t: 'soras'; pick: boolean }
  | { t: 'import' }
  | { t: 'mastery' }
  | { t: 'masterySettings' }
  | { t: 'masterySora'; n: number };

/** A revision range; sora is set when it came from picking a Sora (its first page may be shared). */
export interface SetupRange {
  start: number;
  end: number;
  sora?: number;
}

export interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  open: (s: SheetSpec) => void;
  close: () => void;
  closeAll: () => void;
  toast: (msg: string) => void;
  /** Revision setup range chosen by the user; null means the default (Q12). */
  setupRange: SetupRange | null;
  setSetupRange: (r: SetupRange | null) => void;
  /** Scrolls the Home screen to a section. */
  homeScroll: string | null;
  setHomeScroll: (id: string | null) => void;
}

export const NavCtx = createContext<Nav>(null as unknown as Nav);
export const StatsCtx = createContext<Stats>(null as unknown as Stats);
export const useNav = () => useContext(NavCtx);
export const useStats = () => useContext(StatsCtx);

/** Vibrates only where the browser supports it; iOS web apps cannot (Platform decision). */
export function buzz(ms: number | number[] = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* unsupported */
  }
}

export function TabBar({ tab, dot }: { tab: Tab; dot: { mem: boolean; rev: boolean } }) {
  const nav = useNav();
  const item = (t: Tab, label: string, icon: ReactNode, hasDot: boolean) => (
    <button className="tab" aria-current={tab === t ? 'page' : undefined} aria-label={label} onClick={() => nav.setTab(t)}>
      {hasDot && <span className="dot" />}
      {icon}
      <span>{label}</span>
    </button>
  );
  return (
    <div className="tabbar">
      <nav aria-label="التنقل">
        {item('home', 'الرئيسية', <IHome size={26} />, false)}
        {item('mem', 'الحفظ', <IMemorizeTab size={26} />, dot.mem)}
        {item('rev', 'المراجعة', <IReviseTab size={26} />, dot.rev)}
      </nav>
    </div>
  );
}

export function Sheet({ title, children, onClose, tall, labelId, head }: {
  title?: ReactNode; children: ReactNode; onClose: () => void; tall?: boolean; labelId: string; head?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className={'sheet' + (tall ? ' tall' : '')} role="dialog" aria-modal="true" aria-labelledby={labelId}>
        <div className="sheet-grip" />
        <div className="sheet-body">
          {head ?? (
            <div className="sheet-head">
              <h2 id={labelId}>{title}</h2>
              <CloseBtn onClick={onClose} />
            </div>
          )}
          {children}
        </div>
      </div>
    </>
  );
}

export const CloseBtn = ({ onClick }: { onClick: () => void }) => (
  <button className="icon-btn" aria-label="إغلاق" onClick={onClick}>
    <IClose />
  </button>
);

export function Confirm({ title, body, yes, no, onYes, onNo, icon }: {
  title: string; body: ReactNode; yes: string; no: string; onYes: () => void; onNo: () => void; icon?: ReactNode;
}) {
  return (
    <div className="dialog-wrap" onClick={onNo}>
      <div className="dialog" role="alertdialog" aria-labelledby="cf-t" onClick={(e) => e.stopPropagation()}>
        {icon}
        <h2 id="cf-t">{title}</h2>
        <p>{body}</p>
        <div className="row2">
          <button className="btn btn-soft" onClick={onNo}>{no}</button>
          <button className="btn btn-danger" onClick={onYes}>{yes}</button>
        </div>
      </div>
    </div>
  );
}

/** Background radial glows used on every screen. */
export const Glow = ({ v = 'top' }: { v?: 'top' | 'center' | 'side' | 'done' }) => {
  const bg = {
    top: 'radial-gradient(420px 380px at 85% -5%, rgba(31,158,104,.45), transparent 70%), radial-gradient(360px 320px at 0% 105%, rgba(15,107,90,.35), transparent 70%)',
    center: 'radial-gradient(440px 420px at 50% 30%, rgba(31,158,104,.32), transparent 70%), radial-gradient(360px 320px at 0% 105%, rgba(15,107,90,.3), transparent 70%)',
    side: 'radial-gradient(440px 380px at 50% 18%, rgba(31,158,104,.3), transparent 70%), radial-gradient(360px 320px at 0% 105%, rgba(15,107,90,.3), transparent 70%)',
    done: 'radial-gradient(420px 420px at 50% 22%, rgba(61,220,151,.28), transparent 70%), radial-gradient(360px 320px at 0% 105%, rgba(15,107,90,.3), transparent 70%)',
  }[v];
  return <div className="glow" aria-hidden="true" style={{ background: bg, position: 'fixed', maxWidth: 480, margin: '0 auto' }} />;
};
