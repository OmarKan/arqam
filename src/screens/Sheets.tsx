import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AyahFrame, IAward, IChevronLeft, ICheck, IDownload, IRevise, ISearch, ITable, ITrash, IUpload, Ring, IInfo } from '../components/icons';
import { GradeBadge, MasterySettingsSheet, MasterySheet, MasterySoraSheet } from '../components/Mastery';
import { pageMastery, revisedColor, soraMastery } from '../lib/mastery';
import { CloseBtn, Confirm, Sheet, useNav, useStats, type SheetSpec } from '../components/ui';
import { useActive } from '../lib/active';
import { exportCsv, exportJson, restoreBackup, validateBackup, type BackupFile } from '../lib/backup';
import { db, getMeta, MISTAKE_SHORT, setMeta, type Mistakes, type Revision } from '../lib/db';
import { ar, dateLabel, dateTime, daysAgo, daysBetween, dur, durShort, fullDate, pagesPhrase, parseDur, timeLabel, toWestern } from '../lib/format';
import { detectSheet, importSheet, type ImportResult, type SheetKind } from '../lib/importSheet';
import { FIRST_REVISION_PAGE, firstSoraOfPage, mainSoraOfRange, juzOfPage, soraNamesOnPage, soras, sorasOnPage, TOTAL_PAGES } from '../lib/quran';
import { computeStats, defaultRange, memorizedInSora, soraRange, soraStats } from '../lib/stats';

export function SheetHost({ spec }: { spec: SheetSpec }) {
  switch (spec.t) {
    case 'page': return <PageDetail page={spec.page} />;
    case 'sora': return <SoraDetail n={spec.n} />;
    case 'soras': return <SoraList pick={spec.pick} />;
    case 'mem': return <MemEdit id={spec.id} />;
    case 'rev': return <RevEdit id={spec.id} />;
    case 'settings': return <Settings />;
    case 'import': return <ImportSheet />;
    case 'mastery': return <MasterySheet />;
    case 'masterySettings': return <MasterySettingsSheet />;
    case 'masterySora': return <MasterySoraSheet n={spec.n} />;
  }
}

/* ---------- Page detail (Q21) ---------- */

function PageDetail({ page }: { page: number }) {
  const st = useStats();
  const nav = useNav();
  const revs = st.revsByPage.get(page) ?? [];
  const last = revs[0];
  const mem = st.memByPage.get(page);
  const bars = revs.slice(0, 8).reverse();
  const mx = Math.max(1, ...bars.map((b) => b.sec));
  const tile = { borderRadius: 16, padding: '10px 12px' } as const;
  return (
    <Sheet labelId="pd-t" onClose={nav.close} tall head={
      <div className="sheet-head">
        <AyahFrame size={56} label={ar(page)} fontSize={15} detailed={false} />
        <div style={{ flex: 1 }}>
          <h2 id="pd-t" style={{ fontSize: 21, fontWeight: 700 }}>الصفحة {ar(page)}</h2>
          <div className="muted" style={{ fontSize: 13 }}><span className="quran" style={{ fontSize: 16, color: 'var(--text)' }}>{soraNamesOnPage(page)}</span> · الجزء {ar(juzOfPage(page))}</div>
        </div>
        <CloseBtn onClick={nav.close} />
      </div>
    }>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
        <div className="gl" style={tile}>
          <div className="muted" style={{ fontSize: 12 }}>آخر مراجعة</div>
          <b style={{ fontSize: 15 }}>{last ? dateLabel(last.rev.at, st.now) : '—'}</b>
          <div className="muted" style={{ fontSize: 12 }}>{last ? timeLabel(last.rev.at) : 'لم تراجع'}</div>
        </div>
        <div className="gl" style={tile}>
          <div className="muted" style={{ fontSize: 12 }}>مدتها</div>
          <b style={{ fontSize: 15 }}>{last ? durShort(last.sec) : '—'}</b>
          <div className="muted" style={{ fontSize: 12 }}>{last ? (last.rev.imported ? 'متوسط الجلسة' : 'وقت الصفحة') : ''}</div>
        </div>
        <div className="gl" style={tile}>
          <div className="muted" style={{ fontSize: 12 }}>المراجعات</div>
          <b style={{ fontSize: 15 }}>{ar(revs.length)}</b>
          <div className="muted" style={{ fontSize: 12 }}>{mem ? 'منذ الحفظ' : 'كلها'}</div>
        </div>
      </div>

      <div className="gl" style={{ borderRadius: 18, padding: '12px 14px' }}>
        <div className="kv" style={{ fontSize: 13 }}>
          <b style={{ fontWeight: 600 }}>أخطاء آخر مراجعة</b>
          {last && last.mistakes && <GradeBadge g={pageMastery(st, page).grade} size={12} />}
          {last && !last.mistakes && <span className="muted">جلسة مستوردة بلا أخطاء</span>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6, marginTop: 8, textAlign: 'center' }}>
          {MISTAKE_SHORT.map((l, j) => {
            const v = last?.mistakes?.[j];
            return (
              <div key={j} style={{ padding: '6px 2px', borderRadius: 10, background: 'rgba(255,255,255,.05)' }}>
                <b style={{ display: 'block', fontSize: 17, color: v ? '#ffb0b0' : 'var(--muted)' }}>{v === undefined || v === null ? '—' : ar(v)}</b>
                <span className="muted" style={{ fontSize: 11 }}>{l}</span>
              </div>
            );
          })}
        </div>
      </div>

      {bars.length > 0 && (
        <div className="gl" style={{ borderRadius: 18, padding: '12px 14px' }}>
          <div className="kv" style={{ fontSize: 13 }}><b style={{ fontWeight: 600 }}>زمن الصفحة في آخر {ar(bars.length)} مراجعات</b><span className="muted">بالثواني</span></div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 58, marginTop: 10, direction: 'ltr' }}>
            {bars.map((b, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <span className="muted" style={{ fontSize: 10 }}>{ar(Math.round(b.sec))}</span>
                <i className="bar-up" style={{ display: 'block', width: '100%', height: Math.max(3, Math.round((b.sec / mx) * 40)), borderRadius: '4px 4px 2px 2px', background: b.sec === mx ? '#d9b66f' : i === bars.length - 1 ? '#3ddc97' : 'rgba(61,220,151,.38)' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="kv" style={{ alignItems: 'baseline', margin: '2px 4px 0' }}>
        <b style={{ fontWeight: 600 }}>كل المراجعات</b>
        {mem && <span className="muted" style={{ fontSize: 13 }}>حُفظت {fullDate(mem.at)}</span>}
      </div>
      <div className="gl list" style={{ borderRadius: 18 }}>
        {revs.length === 0 && <div className="li muted">لا مراجعات لهذه الصفحة بعد</div>}
        {revs.map((r) => (
          <button key={r.rev.id} className="li row-press" onClick={() => nav.open({ t: 'rev', id: r.rev.id! })} style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', cursor: 'pointer', textAlign: 'start' }}>
            <div style={{ flex: 1 }}>
              <b style={{ fontWeight: 500, fontSize: 14 }}>{dateTime(r.rev.at, st.now)}</b>
              <div className="muted" style={{ fontSize: 12 }}>مراجعة {ar(r.rev.start)}–{ar(r.rev.end)}{r.rev.imported ? ' · مستورد' : ''}{r.mistakes && r.mistakes.some(Boolean) ? ` · ${ar(r.mistakes.reduce((a, b) => a + b, 0))} أخطاء` : ''}</div>
            </div>
            <span className="tnum" style={{ fontSize: 14 }}>{durShort(r.sec)}</span>
          </button>
        ))}
      </div>
      {mem && (
        <button className="btn btn-soft" onClick={() => nav.open({ t: 'mem', id: mem.id! })}>جلسة حفظ هذه الصفحة</button>
      )}
    </Sheet>
  );
}

/* ---------- Sora detail (Q19, Q20) ---------- */

function SoraDetail({ n }: { n: number }) {
  const st = useStats();
  const nav = useNav();
  const { rev } = useActive();
  const sora = soras[n - 1];
  const ss = soraStats(st, sora);
  const mast = soraMastery(st, sora);
  const lastFull = mast.lastWhole;
  const fullAgo = lastFull ? daysBetween(lastFull.at, st.now) : null;
  const pages = [];
  for (let p = sora.start; p <= sora.end; p++) pages.push(p);
  const canRevise = ss.memorized > 0 && sora.end >= FIRST_REVISION_PAGE;
  const revise = () => {
    nav.closeAll();
    if (!rev) nav.setSetupRange({ ...soraRange(st, sora), sora: sora.n });
    nav.setTab('rev');
  };
  return (
    <Sheet labelId="sd-t" onClose={nav.close} tall head={<div style={{ display: 'flex', justifyContent: 'flex-end' }}><CloseBtn onClick={nav.close} /></div>}>
      <svg aria-hidden="true" width="260" height="260" viewBox="0 0 120 120" fill="none" stroke="#d9b66f" strokeOpacity=".08" style={{ position: 'absolute', top: -70, left: -80 }}>
        <rect x="25" y="25" width="70" height="70" /><rect x="25" y="25" width="70" height="70" transform="rotate(45 60 60)" /><circle cx="60" cy="60" r="27" />
      </svg>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '-10px 0 4px', position: 'relative' }}>
        <Ring size={100} r={40} sw={7} value={ss.memorized / sora.pages} gradId="sg">
          {ss.complete ? <ICheck size={34} style={{ color: 'var(--green)' }} /> : <b style={{ fontSize: 22 }}>{ar(Math.round((ss.memorized / sora.pages) * 100))}٪</b>}
        </Ring>
        <div>
          <div className="muted" style={{ fontSize: 13 }}>سورة · رقم {ar(sora.n)}</div>
          <h2 id="sd-t" className="quran" style={{ fontSize: 40, lineHeight: 1.2 }}>{sora.name}</h2>
          <div className="muted" style={{ fontSize: 13 }}>الصفحات {ar(sora.start)}–{ar(sora.end)} · {ar(ss.memorized)} من {ar(sora.pages)} محفوظة</div>
        </div>
      </div>

      <div className="gl list" style={{ borderRadius: 20 }}>
        {mast.pages.length > 0 && (
          <button className="li kv row-press" onClick={() => nav.open({ t: 'masterySora', n })} style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', cursor: 'pointer', font: 'inherit' }}>
            <span className="muted">درجة الإتقان</span><GradeBadge g={mast.grade} />
          </button>
        )}
        <div className="li kv"><span className="muted">جلسات المراجعة</span><b>{ar(ss.sessions.length)}</b></div>
        <div className="li kv"><span className="muted">متوسط زمن الصفحة (آخر جلسة)</span><b>{ss.lastAvg === null ? '—' : durShort(ss.lastAvg)}</b></div>
        <div className="li kv">
          <span className="muted">آخر مراجعة كاملة</span>
          <b>{lastFull ? <>{dateLabel(lastFull.at, st.now)} · <span style={{ color: revisedColor(fullAgo) }}>{daysAgo(fullAgo!)}</span>{lastFull.sessions.length > 1 ? <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}> · {ar(lastFull.sessions.length)} جلسات</span> : null}</> : <span style={{ color: revisedColor(null) }}>لم تراجع كاملة</span>}</b>
        </div>
      </div>

      <div className="kv" style={{ alignItems: 'baseline', margin: '0 4px' }}>
        <b style={{ fontWeight: 600 }}>صفحات السورة</b>
        <span className="muted" style={{ fontSize: 13 }}>اضغط صفحة لتفاصيلها</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, minmax(0,1fr))', gap: 6 }}>
        {pages.map((p) => {
          const m = st.memorized.has(p);
          const shared = sorasOnPage(p).length > 1;
          return (
            <button key={p} className="press" aria-label={`الصفحة ${ar(p)}`} disabled={!m} onClick={() => nav.open({ t: 'page', page: p })}
              style={{ display: 'grid', placeItems: 'center', height: 38, borderRadius: 10, fontSize: 13, color: m ? 'var(--text)' : 'var(--dim)', cursor: m ? 'pointer' : 'default',
                background: m ? 'rgba(61,220,151,.2)' : 'rgba(255,255,255,.04)', border: `1px solid ${m ? 'rgba(61,220,151,.22)' : 'rgba(255,255,255,.06)'}`,
                ...(shared ? { outline: '1px solid rgba(217,182,111,.6)', outlineOffset: 1 } : {}) }}>
              {ar(p)}
            </button>
          );
        })}
      </div>

      {ss.fullRevisions.length > 0 && (
        <>
          <b style={{ fontWeight: 600, margin: '0 4px' }}>آخر المراجعات الكاملة</b>
          <div className="gl list" style={{ borderRadius: 18 }}>
            {ss.fullRevisions.slice(0, 5).map((r) => (
              <button key={r.id} className="li row-press" onClick={() => nav.open({ t: 'rev', id: r.id! })} style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', cursor: 'pointer', textAlign: 'start' }}>
                <div style={{ flex: 1 }}>
                  <b style={{ fontWeight: 500, fontSize: 14 }}>{dateTime(r.at, st.now)}</b>
                  <div className="muted" style={{ fontSize: 12 }}>{ar(r.start)}–{ar(r.end)} · {pagesPhrase(r.pages.length)}</div>
                </div>
                <span className="tnum">{dur(r.sec)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {canRevise && (
        <button className="btn btn-primary press" onClick={revise}><IRevise size={20} />{rev ? 'العودة للمراجعة الجارية' : `راجع سورة ${sora.name}`}</button>
      )}
    </Sheet>
  );
}

/* ---------- Sora list / picker ---------- */

function SoraList({ pick }: { pick: boolean }) {
  const st = useStats();
  const nav = useNav();
  const [q, setQ] = useState('');
  const selRef = useRef<HTMLButtonElement>(null);
  const selected = pick ? nav.setupRange?.sora ?? firstSoraOfPage(nav.setupRange?.start ?? defaultRange(st).start).n : 0;
  const list = useMemo(() => {
    const t = toWestern(q.trim()).replace(/[أإآ]/g, 'ا');
    if (!t) return soras;
    return soras.filter((s) => String(s.n) === t || s.name.replace(/[أإآ]/g, 'ا').includes(t));
  }, [q]);
  useEffect(() => {
    selRef.current?.scrollIntoView({ block: 'center' });
  }, []);
  const choose = (n: number) => {
    if (!pick) { nav.open({ t: 'sora', n }); return; }
    nav.setSetupRange({ ...soraRange(st, soras[n - 1]), sora: n });
    nav.close();
  };
  return (
    <Sheet labelId="sp-t" title={pick ? 'اختر السورة' : 'السور'} onClose={nav.close} tall>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', height: 44, borderRadius: 14, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)', color: 'var(--muted)', flex: 'none' }}>
        <ISearch />
        <label htmlFor="sp-q" className="sr">ابحث عن سورة</label>
        <input id="sp-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم السورة أو رقمها"
          style={{ flex: 1, background: 'none', border: 0, color: 'var(--text)', fontSize: 16, outline: 'none' }} />
      </div>
      <div>
        {list.map((s) => {
          const have = memorizedInSora(st, s);
          // Al-Fatiha is never revised, and a Sora must have a memorized page to start from.
          const dis = pick && (s.start > st.lastPage || s.end < FIRST_REVISION_PAGE);
          const sel = s.n === selected;
          return (
            <button key={s.n} ref={sel ? selRef : undefined} className="row-press" aria-disabled={dis} disabled={dis} onClick={() => choose(s.n)}
              style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 62, padding: '4px 6px', width: '100%', borderRadius: 14, color: 'var(--text)', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', textAlign: 'start', cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.4 : 1, background: sel ? 'rgba(61,220,151,.08)' : 'none' }}>
              <span style={{ position: 'relative', width: 38, height: 38, flex: 'none', display: 'grid', placeItems: 'center', fontSize: 13 }} className="muted">
                <svg width="38" height="38" viewBox="0 0 120 120" fill="none" stroke="#d9b66f" strokeOpacity=".5" strokeWidth="4" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
                  <rect x="25" y="25" width="70" height="70" rx="4" /><rect x="25" y="25" width="70" height="70" rx="4" transform="rotate(45 60 60)" />
                </svg>
                <span style={{ position: 'relative' }}>{ar(s.n)}</span>
              </span>
              <div style={{ flex: 1 }}>
                <b className="quran" style={{ fontSize: 21, lineHeight: 1.35, color: sel ? 'var(--green)' : 'var(--text)' }}>{s.name}</b>
                <div className="muted" style={{ fontSize: 13 }}>{have ? `${ar(have)} من ${ar(s.pages)} محفوظة` : 'لم تُحفظ بعد'} · ص {ar(s.start)}</div>
              </div>
              {sel && <ICheck size={22} style={{ color: 'var(--green)' }} />}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}


/* ---------- Session edit and delete (Q23) ---------- */

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : NaN);
const durInput = (sec: number | null) => (sec === null ? '' : `${pad(Math.floor(Math.round(sec) / 60))}:${pad(Math.round(sec) % 60)}`);

function Row({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="li" style={{ justifyContent: 'space-between' }}>
      <label htmlFor={htmlFor} className="muted">{label}</label>
      {children}
    </div>
  );
}

function MemEdit({ id }: { id: number }) {
  const nav = useNav();
  const st = useStats();
  const m = useLiveQuery(() => db.memorizations.get(id), [id]);
  const [page, setPage] = useState('');
  const [when, setWhen] = useState('');
  const [time, setTime] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (m) { setPage(ar(m.page)); setWhen(toLocalInput(m.at)); setTime(m.sec === null ? '' : ar(durInput(m.sec))); }
  }, [m]);
  if (!m) return null;
  const save = async () => {
    const p = Number(toWestern(page));
    const at = fromLocalInput(when);
    const sec = time.trim() ? parseDur(time) : null;
    if (!Number.isInteger(p) || p < 2 || p > TOTAL_PAGES) return setErr('رقم الصفحة غير صحيح.');
    if (p !== m.page && st.memByPage.has(p)) return setErr(`الصفحة ${ar(p)} لها جلسة حفظ أخرى.`);
    if (!Number.isFinite(at)) return setErr('التاريخ غير صحيح.');
    if (time.trim() && sec === null) return setErr('اكتب المدة بالشكل دقائق:ثوانٍ.');
    await db.memorizations.update(id, { page: p, at, sec });
    nav.toast('حُفظت التعديلات');
    nav.close();
  };
  const del = async () => {
    await db.memorizations.delete(id);
    nav.toast(`حُذفت جلسة حفظ الصفحة ${ar(m.page)}`);
    nav.close();
  };
  const becomesNext = m.page < st.nextPage;
  return (
    <>
      <Sheet labelId="se-t" onClose={nav.close} head={
        <div className="sheet-head">
          <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(61,220,151,.14)', color: 'var(--green)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 6.5C9.8 5 6.8 4.6 4 5v11c2.8-.4 5.8 0 8 1.5 2.2-1.5 5.2-1.9 8-1.5V5c-2.8-.4-5.8 0-8 1.5z" /><path d="M12 6.5v11" /></svg>
          </div>
          <div style={{ flex: 1 }}>
            <h2 id="se-t" style={{ fontSize: 20 }}>جلسة حفظ</h2>
            <div className="muted" style={{ fontSize: 13 }}>{soraNamesOnPage(m.page)}{m.imported ? ' · مستوردة من جدولك' : ''}</div>
          </div>
          <CloseBtn onClick={nav.close} />
        </div>
      }>
        <div className="gl list">
          <Row label="الصفحة" htmlFor="se-p"><input id="se-p" className="field" style={{ width: 150 }} inputMode="numeric" value={page} onChange={(e) => setPage(e.target.value)} /></Row>
          <Row label="التاريخ" htmlFor="se-d"><input id="se-d" className="field" style={{ width: 200 }} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Row>
          <Row label="المدة (دقائق:ثوانٍ)" htmlFor="se-t2"><input id="se-t2" className="field" style={{ width: 150 }} inputMode="numeric" placeholder="—" value={time} onChange={(e) => setTime(e.target.value)} /></Row>
        </div>
        {err && <div style={{ color: 'var(--red)', fontSize: 14 }}>{err}</div>}
        <div className="note"><IInfo /><span>في جلسات المراجعة تُعدَّل أيضًا أوقات كل صفحة وعدد أخطائها.</span></div>
        <div style={{ display: 'grid', gap: 10 }}>
          <button className="btn btn-primary press" onClick={save}>حفظ التعديلات</button>
          <button className="btn btn-danger-soft press" onClick={() => setConfirm(true)}>حذف الجلسة</button>
        </div>
      </Sheet>
      {confirm && (
        <Confirm title="حذف جلسة الحفظ؟" no="تراجع" yes="حذف" onNo={() => setConfirm(false)} onYes={del}
          icon={<div style={{ width: 52, height: 52, margin: '0 auto 10px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(255,107,107,.14)', color: 'var(--red)' }}><ITrash size={24} /></div>}
          body={becomesNext ? `ستُعتبر الصفحة ${ar(m.page)} غير محفوظة، وتعود إليها «الصفحة التالية».` : `ستُعتبر الصفحة ${ar(m.page)} غير محفوظة.`} />
      )}
    </>
  );
}

interface EditPage { page: number; sec: string; m: (string)[] }

function RevEdit({ id }: { id: number }) {
  const nav = useNav();
  const r = useLiveQuery(() => db.revisions.get(id), [id]);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [when, setWhen] = useState('');
  const [pages, setPages] = useState<EditPage[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!r) return;
    setStart(ar(r.start)); setEnd(ar(r.end)); setWhen(toLocalInput(r.at));
    setPages(r.pages.map((p) => ({ page: p.page, sec: ar(durInput(p.sec)), m: p.mistakes ? p.mistakes.map((x) => ar(x)) : ['', '', '', ''] })));
  }, [r]);
  if (!r) return null;

  const totalSec = pages.reduce((a, p) => a + (parseDur(p.sec) ?? 0), 0);
  const applyRange = () => {
    const s = Number(toWestern(start)), e = Number(toWestern(end));
    if (!Number.isInteger(s) || !Number.isInteger(e) || s < FIRST_REVISION_PAGE || e > TOTAL_PAGES || s > e) return;
    const byPage = new Map(pages.map((p) => [p.page, p]));
    const next: EditPage[] = [];
    for (let p = s; p <= e; p++) next.push(byPage.get(p) ?? { page: p, sec: ar('00:00'), m: r.imported ? ['', '', '', ''] : ['٠', '٠', '٠', '٠'] });
    setPages(next);
  };
  const setTotal = (text: string) => {
    const t = parseDur(text);
    if (t === null || !pages.length) return;
    const each = t / pages.length;
    setPages(pages.map((p) => ({ ...p, sec: ar(durInput(each)) })));
  };
  const save = async () => {
    const s = Number(toWestern(start)), e = Number(toWestern(end));
    const at = fromLocalInput(when);
    if (!Number.isInteger(s) || !Number.isInteger(e) || s < FIRST_REVISION_PAGE || e > TOTAL_PAGES || s > e) return setErr(s === 1 ? 'الفاتحة لا تدخل في المراجعة؛ ابدأ من الصفحة ٢.' : 'نطاق الصفحات غير صحيح.');
    if (pages.length !== e - s + 1 || pages[0].page !== s) return setErr('اضغط «تطبيق النطاق» بعد تغيير الصفحات.');
    if (!Number.isFinite(at)) return setErr('التاريخ غير صحيح.');
    const out: Revision['pages'] = [];
    for (const p of pages) {
      const sec = parseDur(p.sec);
      if (sec === null) return setErr(`وقت الصفحة ${ar(p.page)} غير صحيح.`);
      const blank = p.m.every((x) => !x.trim());
      const nums = p.m.map((x) => Number(toWestern(x.trim() || '0')));
      if (nums.some((x) => !Number.isInteger(x) || x < 0)) return setErr(`أخطاء الصفحة ${ar(p.page)} غير صحيحة.`);
      // An unchanged time keeps its exact stored value (imported pages hold the session average).
      const orig = r.pages.find((q) => q.page === p.page);
      const keep = orig && ar(durInput(orig.sec)) === p.sec.trim();
      // Imported pages keep "no mistakes recorded" until a number is typed (Q35).
      out.push({ page: p.page, sec: keep ? orig.sec : sec, mistakes: blank && r.imported ? null : (nums as Mistakes) });
    }
    const sum = out.reduce((a, p) => a + p.sec, 0);
    await db.revisions.update(id, { start: s, end: e, at, pages: out, sec: Math.abs(sum - r.sec) < 0.5 ? r.sec : sum });
    nav.toast('حُفظت التعديلات');
    nav.close();
  };
  const del = async () => {
    await db.revisions.delete(id);
    nav.toast('حُذفت جلسة المراجعة');
    nav.close();
  };
  const small = { width: 34, padding: '6px 2px', fontSize: 14 } as const;
  return (
    <>
      <Sheet labelId="re-t" onClose={nav.close} tall head={
        <div className="sheet-head">
          <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(217,182,111,.13)', color: 'var(--gold)' }}><IRevise size={22} /></div>
          <div style={{ flex: 1 }}>
            <h2 id="re-t" style={{ fontSize: 20 }}>جلسة مراجعة</h2>
            <div className="muted" style={{ fontSize: 13 }}>{mainSoraOfRange(r.start, r.end).name}{r.imported ? ' · مستوردة من جدولك' : ''}</div>
          </div>
          <CloseBtn onClick={nav.close} />
        </div>
      }>
        <div className="gl list">
          <Row label="من صفحة" htmlFor="re-s"><input id="re-s" className="field" style={{ width: 110 }} inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value)} onBlur={applyRange} /></Row>
          <Row label="إلى صفحة" htmlFor="re-e"><input id="re-e" className="field" style={{ width: 110 }} inputMode="numeric" value={end} onChange={(e) => setEnd(e.target.value)} onBlur={applyRange} /></Row>
          <Row label="انتهت في" htmlFor="re-d"><input id="re-d" className="field" style={{ width: 200 }} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></Row>
          <Row label="المدة الكلية" htmlFor="re-t2">
            <input id="re-t2" key={totalSec} className="field" style={{ width: 110 }} inputMode="numeric" defaultValue={ar(durInput(totalSec))} onBlur={(e) => setTotal(e.target.value)} />
          </Row>
        </div>
        {r.imported && <div className="note"><IInfo /><span>جلسة مستوردة: لكل صفحة متوسط الجلسة، ولا أخطاء مسجلة. تغيير المدة الكلية يوزعها على الصفحات بالتساوي.</span></div>}
        <div className="gl" style={{ borderRadius: 20, padding: '6px 12px' }}>
          <div className="muted" style={{ display: 'grid', gridTemplateColumns: '44px 66px repeat(4, 1fr)', gap: 6, fontSize: 11, padding: '6px 0', textAlign: 'center' }}>
            <span>الصفحة</span><span>الوقت</span>{MISTAKE_SHORT.map((l) => <span key={l}>{l}</span>)}
          </div>
          {pages.map((p, i) => (
            <div key={p.page} style={{ display: 'grid', gridTemplateColumns: '44px 66px repeat(4, 1fr)', gap: 6, alignItems: 'center', padding: '4px 0', borderTop: '1px solid rgba(255,255,255,.06)' }}>
              <b style={{ textAlign: 'center', fontSize: 14 }}>{ar(p.page)}</b>
              <input aria-label={`وقت الصفحة ${ar(p.page)}`} className="field" style={{ padding: '6px 2px', fontSize: 14 }} inputMode="numeric" value={p.sec}
                onChange={(e) => setPages(pages.map((q, k) => (k === i ? { ...q, sec: e.target.value } : q)))} />
              {p.m.map((v, j) => (
                <input key={j} aria-label={`${MISTAKE_SHORT[j]}، الصفحة ${ar(p.page)}`} className="field" style={{ ...small, width: '100%' }} inputMode="numeric" placeholder="—" value={v}
                  onChange={(e) => setPages(pages.map((q, k) => (k === i ? { ...q, m: q.m.map((x, jj) => (jj === j ? e.target.value : x)) } : q)))} />
              ))}
            </div>
          ))}
        </div>
        {err && <div style={{ color: 'var(--red)', fontSize: 14 }}>{err}</div>}
        <div style={{ display: 'grid', gap: 10 }}>
          <button className="btn btn-primary press" onClick={save}>حفظ التعديلات</button>
          <button className="btn btn-danger-soft press" onClick={() => setConfirm(true)}>حذف الجلسة</button>
        </div>
      </Sheet>
      {confirm && (
        <Confirm title="حذف جلسة المراجعة؟" body={`ستُحذف مراجعة الصفحات ${ar(r.start)}–${ar(r.end)} من كل الإحصاءات.`} no="تراجع" yes="حذف" onNo={() => setConfirm(false)} onYes={del}
          icon={<div style={{ width: 52, height: 52, margin: '0 auto 10px', borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(255,107,107,.14)', color: 'var(--red)' }}><ITrash size={24} /></div>} />
      )}
    </>
  );
}

/* ---------- Settings and backup (Q24, Q28) ---------- */

function Settings() {
  const nav = useNav();
  const st = useStats();
  const remind = useLiveQuery(() => getMeta('remind', true), [], true);
  const lastBackup = useLiveQuery(() => getMeta<number | null>('lastBackupAt', null), [], null);
  const counts = useLiveQuery(() => getMeta<{ m: number; r: number } | null>('importCounts', null), [], null);
  const [restore, setRestore] = useState<BackupFile | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onRestoreFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      setRestore(validateBackup(JSON.parse(await f.text())));
    } catch (e) {
      nav.toast(e instanceof SyntaxError ? 'تعذرت قراءة الملف.' : (e as Error).message);
    }
    if (fileRef.current) fileRef.current.value = '';
  };
  const rowBtn = { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 58, padding: '8px 0', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', background: 'none', color: 'inherit', textAlign: 'start', cursor: 'pointer' } as const;
  const bd = lastBackup ? daysBetween(lastBackup, st.now) : null;
  return (
    <>
      <Sheet labelId="st-t" title="الإعدادات" onClose={nav.close} tall>
        <b style={{ margin: '0 4px -6px' }}>النسخ الاحتياطي</b>
        <div className="gl list">
          <div className="li kv"><span className="muted">آخر نسخة</span><b>{lastBackup ? <>{dateLabel(lastBackup, st.now)} · <span className={bd! >= 7 ? 'gold' : 'green'}>{daysAgo(bd!)}</span></> : <span className="gold">لا توجد بعد</span>}</b></div>
          <button style={rowBtn} className="row-press" onClick={async () => { if (await exportJson()) nav.toast('حُفظت النسخة الاحتياطية'); }}>
            <IUpload size={22} style={{ color: 'var(--green)' }} />
            <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>حفظ نسخة كاملة</b><div className="muted" style={{ fontSize: 13 }}>ملف JSON في تطبيق الملفات للاستعادة الكاملة</div></div>
          </button>
          <button style={rowBtn} className="row-press" onClick={() => exportCsv()}>
            <ITable size={22} style={{ color: 'var(--green)' }} />
            <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>تصدير جدول CSV</b><div className="muted" style={{ fontSize: 13 }}>لقراءة البيانات في جدول</div></div>
          </button>
          <button style={rowBtn} className="row-press" onClick={() => fileRef.current?.click()}>
            <IDownload size={22} style={{ color: 'var(--gold)' }} />
            <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>استعادة من نسخة</b><div className="muted" style={{ fontSize: 13 }}>يستبدل كل البيانات على هذا الجهاز</div></div>
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onRestoreFile(e.target.files?.[0])} />
          <div className="li" style={{ minHeight: 58 }}>
            <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>تذكير كل ٧ أيام</b><div className="muted" style={{ fontSize: 13 }}>تنبيه في الرئيسية إذا تأخرت النسخة</div></div>
            <button className="switch" role="switch" aria-checked={remind} aria-label="تذكير النسخ الاحتياطي" onClick={() => setMeta('remind', !remind)}><span /></button>
          </div>
        </div>

        <b style={{ margin: '0 4px -6px' }}>البيانات</b>
        <div className="gl list">
          <div className="li kv">
            <span className="muted">الاستيراد من الجدول</span>
            {counts ? <b>تم · {ar(counts.m)} حفظ، {ar(counts.r)} مراجعة</b> : <button className="link" onClick={() => nav.open({ t: 'import' })}>استيراد</button>}
          </div>
          <div className="li kv"><span className="muted">المصحف</span><b>مصحف المدينة · {ar(TOTAL_PAGES)} صفحة</b></div>
          <div className="li kv"><span className="muted">بداية يوم الحفظ</span><b>منتصف الليل</b></div>
        </div>

        <b style={{ margin: '0 4px -6px' }}>درجة الإتقان</b>
        <div className="gl list">
          <button style={rowBtn} className="row-press" onClick={() => nav.open({ t: 'masterySettings' })}>
            <IAward size={22} style={{ color: 'var(--gold)' }} />
            <div style={{ flex: 1 }}><b style={{ fontWeight: 500 }}>قواعد التقدير</b><div className="muted" style={{ fontSize: 13 }}>المدة والأخطاء للصفحة، والنسب للسورة</div></div>
            <IChevronLeft size={20} className="muted" />
          </button>
        </div>

        <b style={{ margin: '0 4px -6px' }}>المظهر</b>
        <div className="gl list">
          <div className="li kv"><span className="muted">الأرقام والتاريخ</span><b>١٢٣ · هجري بجانب الميلادي</b></div>
          <div className="li kv"><span className="muted">الحركة</span><b>تتبع «تقليل الحركة»</b></div>
        </div>

        <div className="muted" style={{ textAlign: 'center', fontSize: 12 }}>
          <span style={{ font: '700 16px var(--brand)', color: 'var(--green)' }}>أرقم</span> · الإصدار {ar('1.0')} · يعمل دون إنترنت
        </div>
      </Sheet>
      {restore && (
        <Confirm title="استعادة هذه النسخة؟" no="تراجع" yes="استعادة" onNo={() => setRestore(null)}
          body={`ستُستبدل كل البيانات على هذا الجهاز بـ ${ar(restore.memorizations.length)} جلسة حفظ و${ar(restore.revisions.length)} جلسة مراجعة من نسخة ${fullDate(Date.parse(restore.exportedAt))}.`}
          onYes={async () => { await restoreBackup(restore); setRestore(null); nav.toast('تمت الاستعادة'); }} />
      )}
    </>
  );
}

/* ---------- One-time Google Sheet import (Q4) ---------- */

function ImportSheet() {
  const nav = useNav();
  const st = useStats();
  const [picked, setPicked] = useState<Partial<Record<SheetKind, string>>>({});
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const hasData = st.memorizationsDesc.length > 0 || st.revisionsDesc.length > 0;
  const kinds = Object.keys(picked) as SheetKind[];
  const result: ImportResult | null = useMemo(
    () => (kinds.length ? importSheet(kinds.map((kind) => ({ kind, text: picked[kind]! }))) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked],
  );

  // Files can be chosen together or one at a time; a later file replaces the same tab.
  const onFiles = async (list: FileList | null) => {
    setErr('');
    if (!list?.length) return;
    const next = { ...picked };
    for (const f of Array.from(list)) {
      const text = await f.text();
      const kind = detectSheet(text);
      if (!kind) { setErr(`الملف «${f.name}» ليس من ورقتي الجدول.`); continue; }
      next[kind] = text;
    }
    setPicked(next);
    if (fileRef.current) fileRef.current.value = '';
  };

  const preview = result ? computeStats(result.memorizations, result.revisions) : null;
  const run = async () => {
    if (!result) return;
    await db.transaction('rw', db.memorizations, db.revisions, db.meta, async () => {
      await db.memorizations.clear();
      await db.revisions.clear();
      await db.memorizations.bulkAdd(result.memorizations);
      await db.revisions.bulkAdd(result.revisions);
      await setMeta('importedAt', Date.now());
      await setMeta('importCounts', { m: result.memorizations.length, r: result.revisions.length });
    });
    nav.closeAll();
    nav.toast('تم الاستيراد. احفظ نسخة احتياطية الآن.');
  };

  return (
    <>
      <Sheet labelId="im-t" title="استيراد من الجدول" onClose={nav.close} tall>
        <div className="note"><IInfo /><span>
          مرة واحدة فقط. في Google Sheets اختر لكل ورقة: ملف ← تنزيل ← CSV، واحفظ الملفين في تطبيق الملفات. ثم اختر الملفين معًا هنا.
          افتح أرقم من أيقونة الشاشة الرئيسية قبل الاستيراد، لأن بيانات Safari منفصلة عنها.
        </span></div>
        <input ref={fileRef} type="file" accept=".csv,text/csv" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        <button className="btn btn-soft" onClick={() => fileRef.current?.click()}><ITable size={20} />{kinds.length === 1 ? 'اختر الملف الآخر' : 'اختر ملفي CSV'}</button>
        {err && <div style={{ color: 'var(--red)', fontSize: 14 }}>{err}</div>}
        {result && preview && (
          <>
            <div className="gl list">
              <div className="li kv"><span className="muted">جلسات الحفظ</span><b>{ar(result.memorizations.length)}</b></div>
              <div className="li kv"><span className="muted">جلسات المراجعة</span><b>{ar(result.revisions.length)}</b></div>
              <div className="li kv"><span className="muted">الصفحات المحفوظة</span><b>{ar(1)}–{ar(preview.lastPage)} · {ar(preview.memorized.size)} من {ar(TOTAL_PAGES)}</b></div>
              <div className="li kv"><span className="muted">أيام الحفظ</span><b>{ar(preview.memorizationDays)}</b></div>
            </div>
            {!kinds.includes('memorization') && <div className="gold" style={{ fontSize: 14 }}>لم تختر ورقة الحفظ (Recitation Logs).</div>}
            {!kinds.includes('revision') && <div className="gold" style={{ fontSize: 14 }}>لم تختر ورقة المراجعة (Revision Logs).</div>}
            {result.notes.length > 0 && (
              <details className="gl" style={{ borderRadius: 18, padding: '10px 14px', fontSize: 13 }}>
                <summary style={{ cursor: 'pointer' }}>{ar(result.notes.length)} ملاحظة على الصفوف</summary>
                <ul style={{ margin: '8px 0 0', paddingInlineStart: 18, color: 'var(--muted)' }}>{result.notes.map((n, i) => <li key={i}>{ar(n)}</li>)}</ul>
              </details>
            )}
            <button className="btn btn-primary press" onClick={() => (hasData ? setConfirm(true) : run())}>استيراد</button>
          </>
        )}
      </Sheet>
      {confirm && (
        <Confirm title="استبدال البيانات الحالية؟" body="الاستيراد يحذف كل الجلسات الموجودة على هذا الجهاز ويضع بيانات الجدول مكانها." no="تراجع" yes="استيراد"
          onNo={() => setConfirm(false)} onYes={() => { setConfirm(false); run(); }} />
      )}
    </>
  );
}

