import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AyahFrame, IChevronLeft, IChevronRight, ICheck, IInfo, IPause, IPlay, MistakeIcon, Pattern } from '../components/icons';
import { buzz, Confirm, Glow, useNav, useStats } from '../components/ui';
import { active, useActive, type ActiveRev } from '../lib/active';
import { db, MISTAKE_CHIP, MISTAKE_TYPES } from '../lib/db';
import { ar, dur, pagesPhrase, toWestern } from '../lib/format';
import { FIRST_REVISION_PAGE, firstSoraOfPage, juzOfPage, soraNamesOnPage, soras } from '../lib/quran';
import { GradeBadge } from '../components/Mastery';
import { GRADE_COLORS, GRADE_NAMES, groupGrade, pageGrade, type Grade } from '../lib/mastery';
import { canRevise, defaultRange, memorizedInSora, soraRange, sumMistakes } from '../lib/stats';

export default function Revise() {
  const { rev } = useActive();
  return rev ? <ReviseSession rev={rev} /> : <ReviseSetup />;
}

function ReviseSetup() {
  const st = useStats();
  const nav = useNav();
  if (!canRevise(st)) {
    return (
      <div className="screen">
        <Glow />
        <div className="screen-inner">
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>المراجعة</h1>
          <div className="gl card muted">احفظ صفحة أولًا، ثم تبدأ مراجعتها هنا. الفاتحة لا تدخل في المراجعة.</div>
        </div>
      </div>
    );
  }
  const def = defaultRange(st);
  const range = nav.setupRange ?? { start: def.start, end: def.end };
  const max = st.lastPage;
  const { start: s, end: e } = range;
  const set = (k: 'start' | 'end', v: number) => {
    v = Math.max(FIRST_REVISION_PAGE, Math.min(max, Math.round(v)));
    const n = { start: range.start, end: range.end, [k]: v };
    if (n.start > n.end) { if (k === 'start') n.end = n.start; else n.start = n.end; }
    nav.setSetupRange(n.start === def.start && n.end === def.end ? null : n);
  };
  const n = e - s + 1;
  const isDefault = s === def.start && e === def.end;
  const vizA = Math.max(FIRST_REVISION_PAGE, e - 23);
  const viz = [];
  for (let p = vizA; p <= vizA + 23; p++) viz.push(p);
  // The picked Sora if the range still starts on its first page, else the Sora of the start page.
  const picked = nav.setupRange?.sora ? soras[nav.setupRange.sora - 1] : null;
  const startSora = picked && picked.start === s ? picked : firstSoraOfPage(s);
  // When the range is exactly what picking this Sora fills in, say so in the hint.
  const sr = soraRange(st, startSora);
  const soraPicked = !isDefault && sr.start === s && sr.end === e ? { complete: memorizedInSora(st, startSora) === startSora.pages } : null;

  const stepper = (k: 'start' | 'end', label: string, value: number) => (
    <div>
      <label htmlFor={`rs-${k}`} className="muted" style={{ display: 'block', fontSize: 13, margin: '0 4px 6px' }}>{label}</label>
      <div className="gl" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 20 }}>
        <button onClick={() => set(k, value - 1)} aria-label={`إنقاص ${label}`} className="icon-btn press" style={{ fontSize: 22 }}>−</button>
        <div style={{ textAlign: 'center', flex: 1, minWidth: 0 }}>
          <NumberInput id={`rs-${k}`} value={value} onCommit={(v) => set(k, v)} />
          <div className="muted" style={{ fontSize: 12, marginTop: -4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{firstSoraOfPage(value).name}</div>
        </div>
        <button onClick={() => set(k, value + 1)} aria-label={`زيادة ${label}`} className="icon-btn press" style={{ fontSize: 22 }}>+</button>
      </div>
    </div>
  );

  return (
    <div className="screen">
      <Glow />
      <Pattern id="rp" height={420} opacity={0.07} />
      <div className="screen-inner" style={{ gap: 14 }}>
        <div className="rise" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>المراجعة</h1>
          <span className="pill-gold">جلسة جديدة</span>
        </div>

        <div className="rise d1">
          <div className="muted" style={{ fontSize: 13, margin: '0 4px 6px' }}>السورة (تحدد صفحة البداية)</div>
          <button className="gl press" onClick={() => nav.open({ t: 'soras', pick: true })}
            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', minHeight: 64, borderRadius: 20, color: 'var(--text)', width: '100%', cursor: 'pointer', textAlign: 'start' }}>
            <b className="quran" style={{ flex: 1, fontSize: 28, lineHeight: 1.2 }}>{startSora.name}</b>
            <span className="muted" style={{ fontSize: 13 }}>الجزء {ar(juzOfPage(s))}</span>
            <IChevronLeft size={20} style={{ color: 'var(--muted)' }} />
          </button>
        </div>

        <div className="rise d2" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12 }}>
          {stepper('start', 'من صفحة', s)}
          {stepper('end', 'إلى صفحة', e)}
        </div>

        <div className="gl rise d3" style={{ borderRadius: 22, padding: '14px 16px' }}>
          <div className="kv" style={{ alignItems: 'baseline' }}>
            <b style={{ fontSize: 17 }}>{pagesPhrase(n)}</b>
            <span className="muted" style={{ fontSize: 13 }}>تقديريًا {dur(n * st.recentPageAvg)}</span>
          </div>
          <div style={{ display: 'flex', gap: 3, height: 30, alignItems: 'flex-end', margin: '12px 0 4px', direction: 'ltr' }}>
            {viz.map((p) => (
              <i key={p} style={{ flex: 1, borderRadius: 3, transition: 'height .4s cubic-bezier(.2,.8,.2,1), background .3s', ...(p >= s && p <= e ? { height: '100%', background: '#3ddc97' } : { height: '40%', background: 'rgba(255,255,255,.08)' }) }} />
            ))}
          </div>
        </div>

        <div className="note rise d3">
          <IInfo />
          {isDefault ? (
            <span>
              {def.reason === 'last8'
                ? `النطاق الافتراضي: آخر ٨ صفحات، لأن سورة ${def.sora.name} فيها ${def.soraCount === 0 ? 'لا صفحات محفوظة' : def.soraCount === 1 ? 'صفحة واحدة محفوظة فقط' : `${pagesPhrase(def.soraCount)} محفوظة فقط`}.`
                : `النطاق الافتراضي: من بداية سورة ${def.sora.name}، لأن فيها ${pagesPhrase(def.soraCount)} محفوظة.`}
            </span>
          ) : soraPicked ? (
            <span>
              {soraPicked.complete ? `سورة ${startSora.name} كاملة.` : `من بداية سورة ${startSora.name} حتى آخر صفحة محفوظة.`}{' '}
              <button className="link" onClick={() => nav.setSetupRange(null)}>العودة للافتراضي</button>
            </span>
          ) : (
            <span>يمكن أن يتجاوز النطاق حدود السورة. <button className="link" onClick={() => nav.setSetupRange(null)}>العودة للافتراضي</button></span>
          )}
        </div>

        <button className="btn btn-primary press rise d3" style={{ minHeight: 54, fontSize: 16 }}
          onClick={() => { buzz(); active.startRev(s, e); nav.setSetupRange(null); }}>
          <IPlay size={20} />ابدأ المراجعة
        </button>
      </div>
    </div>
  );
}

function NumberInput({ id, value, onCommit }: { id: string; value: number; onCommit: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null) {
      const v = Number(toWestern(text));
      if (Number.isFinite(v) && v > 0) onCommit(v);
    }
    setText(null);
  };
  return (
    <input id={id} inputMode="numeric" value={text ?? ar(value)} onFocus={(ev) => { setText(ar(value)); ev.currentTarget.select(); }}
      onChange={(ev) => setText(ev.target.value)} onBlur={commit} onKeyDown={(ev) => ev.key === 'Enter' && ev.currentTarget.blur()}
      style={{ width: '100%', background: 'none', border: 0, color: 'var(--text)', fontSize: 26, fontWeight: 700, textAlign: 'center', padding: 0 }} />
  );
}

function ReviseSession({ rev }: { rev: ActiveRev }) {
  const nav = useNav();
  const { mastery } = useStats();
  const pager = useRef<HTMLDivElement>(null);
  const [bump, setBump] = useState<{ j: number; c: string } | null>(null);
  const [hold, setHold] = useState(-1);
  const [discard, setDiscard] = useState(false);
  const holdTimer = useRef<number>(0);
  const longFired = useRef(false);
  const n = rev.pages.length;
  const onPage = rev.i < n;
  const cur = rev.pages[Math.min(rev.i, n - 1)];
  const total = rev.pages.reduce((a, p) => a + p.sec, 0);
  const runningNow = rev.running && onPage;

  const step = () => {
    const el = pager.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 12 : 362;
  };

  // Restore the scroll position on mount (the session may have been resumed).
  useLayoutEffect(() => {
    if (pager.current) pager.current.scrollLeft = -rev.i * step();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (k: number) => {
    k = Math.max(0, Math.min(n, k));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    pager.current?.scrollTo({ left: -k * step(), behavior: reduce ? 'auto' : 'smooth' });
    if (k !== rev.i) active.setRev({ ...rev, i: k });
  };

  const onScroll = () => {
    const el = pager.current;
    if (!el) return;
    const k = Math.round(Math.abs(el.scrollLeft) / step());
    const now = active.get().rev;
    if (now && k !== now.i && k >= 0 && k <= n) active.setRev({ ...now, i: k });
  };

  // Mistakes can be logged while paused (Q14); swiping back adds to the same page (Q13).
  const mistake = (j: number, d: number) => {
    const now = active.get().rev;
    if (!now || now.i >= now.pages.length) return;
    const pages = now.pages.slice();
    const m = pages[now.i].m.slice() as typeof pages[number]['m'];
    m[j] = Math.max(0, m[j] + d);
    pages[now.i] = { ...pages[now.i], m };
    active.setRev({ ...now, pages });
    buzz(d > 0 ? 15 : [10, 40, 10]);
    setBump((b) => ({ j, c: d < 0 ? 'da' : b?.j === j && b.c === 'ba' ? 'bb' : 'ba' }));
  };

  useEffect(() => () => clearTimeout(holdTimer.current), []);

  const finish = async () => {
    const pages = rev.pages.map((p) => ({ page: p.page, sec: Math.round(p.sec), mistakes: p.m }));
    await db.revisions.add({ start: rev.start, end: rev.end, at: Date.now(), sec: pages.reduce((a, p) => a + p.sec, 0), pages });
    active.setRev(null);
    buzz([20, 60, 20]);
    nav.toast('سُجّلت جلسة المراجعة');
    nav.setTab('home');
  };

  const pageGrades = rev.pages.map((p) => pageGrade(Math.round(p.sec), p.m, mastery));
  const rangeGrade = groupGrade(pageGrades, mastery);
  const by = sumMistakes(rev.pages.map((p) => ({ mistakes: p.m })));
  const mx = Math.max(1, ...by);
  const slow = rev.pages.reduce((a, x) => (x.sec > a.sec ? x : a), rev.pages[0]);
  const tm = Math.max(1, ...rev.pages.map((x) => x.sec));

  return (
    <div className="screen">
      <Glow v="side" />
      <div className="screen-inner" style={{ gap: 0, paddingBottom: onPage ? undefined : 'calc(30px + var(--bottom))' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b className="quran" style={{ display: 'block', fontSize: 26, lineHeight: 1.25 }}>{onPage ? soraNamesOnPage(cur.page) : 'ملخص الجلسة'}</b>
            <span className="muted" style={{ fontSize: 13 }}>
              {onPage
                ? `الجزء ${ar(juzOfPage(cur.page))} · الصفحة ${ar(cur.page)} · بقي ${ar(n - rev.i - 1)}`
                : `${ar(rev.start)}–${ar(rev.end)} · ${pagesPhrase(n)}`}
            </span>
          </div>
          <div className="gl tnum" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 12px', minHeight: 44, borderRadius: 14 }}>
            <span className={runningNow ? 'pulse' : ''} style={{ width: 8, height: 8, borderRadius: '50%', background: runningNow ? '#3ddc97' : '#6f857b' }} />
            <span>{dur(total)}</span>
          </div>
          <button onClick={() => active.setRev({ ...rev, running: !rev.running })} aria-label={rev.running ? 'إيقاف مؤقت' : 'استئناف'} className="gl press icon-btn">
            {rev.running ? <IPause size={20} /> : <IPlay size={22} />}
          </button>
        </div>
        <div style={{ height: 4, borderRadius: 4, background: 'rgba(255,255,255,.07)', marginBottom: 14, overflow: 'hidden' }}>
          <div style={{ height: '100%', borderRadius: 4, background: '#3ddc97', transition: 'width .4s', width: `${(Math.min(rev.i, n) / n) * 100}%` }} />
        </div>

        <div className="pager" ref={pager} onScroll={onScroll} style={{ height: onPage ? 294 : 'auto', transition: 'height .35s' }}>
          {rev.pages.map((pg, k) => (
            <div key={pg.page} className="gl slide" style={{ position: 'relative', padding: '18px 18px 16px', textAlign: 'center', height: 290 }}>
              {!rev.running && (
                <span style={{ position: 'absolute', top: 14, right: 14, fontSize: 12, padding: '3px 10px', borderRadius: 999, background: 'rgba(217,182,111,.15)', color: 'var(--gold)' }}>متوقف مؤقتًا</span>
              )}
              <div className="muted" style={{ fontSize: 13 }}>صفحة {ar(k + 1)} من {ar(n)}</div>
              <div style={{ margin: '6px auto 2px', width: 106 }}>
                <AyahFrame size={106} label={ar(pg.page)} fontSize={30} />
              </div>
              <div className="quran" style={{ fontSize: 22, lineHeight: 1.3 }}>{soraNamesOnPage(pg.page)}</div>
              <div className="muted" style={{ fontSize: 15, marginTop: 4 }}>وقت الصفحة <b className="tnum" style={{ color: 'var(--text)' }}>{dur(pg.sec)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 10, minHeight: 26, flexWrap: 'wrap' }}>
                {pg.m.map((v, j) => v ? <span key={j} style={{ fontSize: 12, padding: '3px 9px', borderRadius: 8, background: 'rgba(255,107,107,.13)', color: '#ffb0b0' }}>{MISTAKE_CHIP[j]} {ar(v)}</span> : null)}
              </div>
              {k === 0 && (
                <div className="muted" style={{ position: 'absolute', bottom: 12, left: 0, right: 0, fontSize: 12, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
                  اسحب لليمين للصفحة التالية <IChevronRight size={16} />
                </div>
              )}
            </div>
          ))}

          <div className="gl slide" style={{ padding: '16px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(61,220,151,.15)', color: 'var(--green)', display: 'grid', placeItems: 'center' }}><ICheck size={22} /></div>
              <b style={{ fontSize: 18, flex: 1 }}>وصلت لنهاية النطاق</b>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 16, background: 'rgba(255,255,255,.05)', marginBottom: 8 }}>
              <div className="kv" style={{ alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: 13 }}>درجة إتقان النطاق</span>
                <GradeBadge g={rangeGrade} size={15} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px', fontSize: 12, marginTop: 6 }}>
                {([3, 2, 1, 0] as Grade[]).map((g) => {
                  const c = pageGrades.filter((x) => x === g).length;
                  return c ? <span key={g}><span style={{ color: GRADE_COLORS[g] }}>{GRADE_NAMES[g]}</span> {pagesPhrase(c)}</span> : null;
                })}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, marginBottom: 12 }}>
              <Stat v={dur(total)} l="الوقت الكلي" />
              <Stat v={dur(total / n)} l="متوسط الصفحة" />
              <Stat v={ar(by.reduce((a, b) => a + b, 0))} l="مجموع الأخطاء" />
              <div style={{ padding: '10px 12px', borderRadius: 16, background: 'rgba(217,182,111,.1)' }}>
                <b style={{ display: 'block', fontSize: 20, color: 'var(--gold)' }}>الصفحة {ar(slow.page)}</b>
                <span className="muted" style={{ fontSize: 12 }}>أبطأ صفحة · {dur(slow.sec)}</span>
              </div>
            </div>
            {MISTAKE_TYPES.map((l, j) => (
              <div key={j} style={{ display: 'grid', gridTemplateColumns: '8em minmax(0,1fr) 1.6em', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 7 }}>
                <span>{l}</span>
                <div style={{ height: 6, borderRadius: 6, background: 'rgba(255,255,255,.07)', overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 6, background: 'linear-gradient(90deg, #c4554f, #ff8a80)', width: `${(by[j] / mx) * 100}%` }} />
                </div>
                <b style={{ textAlign: 'left' }}>{ar(by[j])}</b>
              </div>
            ))}
            <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>وقت كل صفحة بالترتيب، والأبطأ بالذهبي</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 56, margin: '6px 0 2px' }}>
              {rev.pages.map((x) => (
                <div key={x.page} style={{ flex: 1, borderRadius: '4px 4px 1px 1px', minHeight: 4, height: `${Math.max(8, (x.sec / tm) * 100)}%`, background: x === slow && x.sec > 0 ? '#d9b66f' : 'rgba(61,220,151,.4)' }} />
              ))}
            </div>
            <div className="muted kv" style={{ fontSize: 11, marginBottom: 12 }}><span>{ar(rev.start)}</span><span>{ar(rev.end)}</span></div>
            <button className="btn btn-primary press" onClick={finish}>إتمام وتسجيل الجلسة</button>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <button className="link" style={{ minHeight: 44, fontSize: 14 }} onClick={() => go(n - 1)}>العودة للصفحات</button>
              <button style={{ minHeight: 44, border: 0, background: 'none', color: 'var(--red)', fontSize: 14, cursor: 'pointer' }} onClick={() => setDiscard(true)}>إلغاء الجلسة</button>
            </div>
          </div>
        </div>

        {onPage && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10, marginTop: 14 }}>
              {MISTAKE_TYPES.map((label, j) => {
                const v = cur.m[j];
                return (
                  <button key={j} className="gl mb" aria-label={`${label}، العدد ${ar(v)}`}
                    onClick={() => { if (longFired.current) { longFired.current = false; return; } mistake(j, 1); }}
                    onPointerDown={() => {
                      longFired.current = false;
                      setHold(j);
                      clearTimeout(holdTimer.current);
                      holdTimer.current = window.setTimeout(() => { longFired.current = true; setHold(-1); mistake(j, -1); }, 450);
                    }}
                    onPointerUp={() => { clearTimeout(holdTimer.current); setHold(-1); }}
                    onPointerLeave={() => { clearTimeout(holdTimer.current); setHold(-1); }}
                    onPointerCancel={() => { clearTimeout(holdTimer.current); setHold(-1); }}
                    onContextMenu={(ev) => ev.preventDefault()}>
                    <span className="muted" aria-hidden="true"><MistakeIcon type={j} /></span>
                    <span style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>{label}</span>
                    <span key={bump?.j === j ? bump.c : 'x'} className={bump?.j === j ? bump.c : ''}
                      style={{ position: 'absolute', top: 12, left: 14, fontSize: 26, fontWeight: 700, lineHeight: 1, color: v ? '#ffb0b0' : '#6f857b' }}>{ar(v)}</span>
                    <span className={'hold' + (hold === j ? ' on' : '')} />
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <button onClick={() => go(rev.i - 1)} aria-label="الصفحة السابقة" className="icon-btn press" style={{ background: 'rgba(255,255,255,.05)' }} disabled={rev.i === 0}><IChevronRight size={20} /></button>
              <span className="muted" style={{ fontSize: 12 }}>اضغط مطوّلًا على زر الخطأ للتراجع</span>
              <button onClick={() => go(rev.i + 1)} aria-label="الصفحة التالية" className="icon-btn press" style={{ background: 'rgba(255,255,255,.05)' }}><IChevronLeft size={20} /></button>
            </div>
          </>
        )}
      </div>

      {discard && (
        <Confirm title="إلغاء جلسة المراجعة؟" body="لن تُسجَّل أوقات الصفحات ولا الأخطاء." no="متابعة" yes="إلغاء الجلسة"
          onNo={() => setDiscard(false)} onYes={() => { active.setRev(null); setDiscard(false); nav.setTab('home'); }} />
      )}
    </div>
  );
}

const Stat = ({ v, l }: { v: string; l: string }) => (
  <div style={{ padding: '10px 12px', borderRadius: 16, background: 'rgba(255,255,255,.05)' }}>
    <b className="tnum" style={{ display: 'block', fontSize: 20 }}>{v}</b>
    <span className="muted" style={{ fontSize: 12 }}>{l}</span>
  </div>
);

