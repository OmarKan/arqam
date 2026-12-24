import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useRef, useState } from 'react';
import { IAward, ICalendar, IBook, IChevronLeft, IPages, IRevise, ISettings, IShield, Ring, Star, Pattern, ICheck } from '../components/icons';
import { Glow, useNav, useStats } from '../components/ui';
import { GradeBadge } from '../components/Mastery';
import { GRADE_COLORS, GRADE_NAMES, masteryByJuz, revisedColor, soraMastery, sessionGrade, type Grade } from '../lib/mastery';
import { getMeta } from '../lib/db';
import { ar, dateLabel, dateTime, daysAgo, daysBetween, dur, durShort, headerDate, pagesPhrase, pagesWord, pct, timeLabel } from '../lib/format';
import { FIRST_REVISION_PAGE, firstSoraOfPage, mainSoraOfRange, juzRange, soraNamesOnPage, soras, TOTAL_PAGES } from '../lib/quran';
import { currentJuz, currentSora, freshness, memorizedInSora, pageAge, type Stats } from '../lib/stats';

export default function Home() {
  const st = useStats();
  const nav = useNav();
  const ref = useRef<HTMLDivElement>(null);
  const remind = useLiveQuery(() => getMeta('remind', true), [], true);
  const lastBackup = useLiveQuery(() => getMeta<number | null>('lastBackupAt', null), [], null);
  const importedAt = useLiveQuery(() => getMeta<number | null>('importedAt', null), [], null);
  const empty = st.memorizationsDesc.length === 0 && st.revisionsDesc.length === 0;

  useEffect(() => {
    if (!nav.homeScroll) return;
    const el = document.getElementById(nav.homeScroll);
    if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    nav.setHomeScroll(null);
  }, [nav.homeScroll, nav]);

  const backupDays = lastBackup ? daysBetween(lastBackup, st.now) : null;
  const showBackup = !empty && remind && (backupDays === null || backupDays >= 7);

  return (
    <div className="screen" ref={ref}>
      <Glow />
      <Pattern id="hp" />
      <div className="screen-inner">
        <header className="rise" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 2 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(61,220,151,.14)', border: '1px solid rgba(61,220,151,.28)', color: 'var(--green)' }}>
            <Star />
          </div>
          <div style={{ flex: 1 }}>
            <h1 style={{ font: "700 26px/1.1 var(--brand)" }}>أرقم</h1>
            <div style={{ fontSize: 13 }} className="muted">{headerDate(st.now)}</div>
          </div>
          <button className="gl press icon-btn" aria-label="الإعدادات والنسخ الاحتياطي" onClick={() => nav.open({ t: 'settings' })}>
            <ISettings size={22} />
          </button>
        </header>

        {empty && !importedAt && <Welcome />}

        {showBackup && (
          <button className="rise d1 press" onClick={() => nav.open({ t: 'settings' })}
            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 18, background: 'linear-gradient(180deg, rgba(217,182,111,.13), rgba(217,182,111,.05))', border: '1px solid rgba(217,182,111,.28)', color: 'var(--text)', textAlign: 'start', cursor: 'pointer' }}>
            <IShield size={22} style={{ color: 'var(--gold)' }} />
            <div style={{ flex: 1, fontSize: 14 }}>
              <b style={{ fontWeight: 600 }}>{backupDays === null ? 'لم تحفظ نسخة احتياطية بعد' : `آخر نسخة احتياطية ${daysAgo(backupDays)}`}</b>
              <div style={{ fontSize: 12, color: '#b8a98a' }}>بياناتك على هذا الجهاز فقط</div>
            </div>
            <span style={{ padding: '7px 14px', borderRadius: 999, background: 'var(--gold)', color: '#1d1606', fontWeight: 600, fontSize: 13 }}>احفظ نسخة</span>
          </button>
        )}

        <GoalCard st={st} />
        <ProgressCard st={st} />
        <Tiles st={st} />
        <MasteryEntry st={st} />
        <FreshnessMap st={st} />
        <SoraChips st={st} />
        <Sessions st={st} />
      </div>
    </div>
  );
}

function Welcome() {
  const nav = useNav();
  return (
    <div className="gl card rise d1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <b style={{ fontSize: 17 }}>مرحبًا بك في أرقم</b>
      <div className="muted" style={{ fontSize: 14 }}>
        انقل سجلّك من جدول Google مرة واحدة: صدّر الورقتين «Recitation Logs» و«Revision Logs» بصيغة CSV إلى تطبيق الملفات، ثم اخترهما هنا.
      </div>
      <button className="btn btn-primary" onClick={() => nav.open({ t: 'import' })}>استيراد من الجدول</button>
    </div>
  );
}

function GoalCard({ st }: { st: Stats }) {
  const nav = useNav();
  if (st.done) {
    return (
      <div className="gl rise d2" style={{ padding: 22, borderRadius: 26, textAlign: 'center' }}>
        <div className="muted" style={{ fontSize: 13 }}>ما شاء الله</div>
        <div className="quran" style={{ fontSize: 34 }}>أتممت حفظ القرآن</div>
        <div className="muted" style={{ fontSize: 13 }}>{ar(TOTAL_PAGES)} صفحة · واصل المراجعة</div>
      </div>
    );
  }
  const sora = currentSora(st);
  const have = memorizedInSora(st, sora);
  const left = sora.pages - have;
  return (
    <button className="gl rise d2 press" onClick={() => nav.setTab('mem')}
      style={{ display: 'grid', gridTemplateColumns: '128px minmax(0,1fr)', gap: 18, alignItems: 'center', padding: 18, borderRadius: 26, color: 'var(--text)', textAlign: 'start', cursor: 'pointer' }}>
      <Ring size={128} r={52} sw={9} value={have / sora.pages} gradId="rg" ornament>
        <b style={{ fontSize: 28, lineHeight: 1 }}>{pct(have, sora.pages, 0)}</b>
        <span className="muted" style={{ fontSize: 12 }}>{ar(have)} من {ar(sora.pages)}</span>
      </Ring>
      <div>
        <div className="muted" style={{ fontSize: 13 }}>الهدف الحالي · سورة</div>
        <div className="quran" style={{ fontSize: 36, lineHeight: 1.25 }}>{sora.name}</div>
        <div className="muted" style={{ fontSize: 13 }}>{left === 0 ? 'اكتملت' : `باقي ${ar(left)} ${pagesWord(left)} لإتمامها`}</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10, padding: '6px 12px', borderRadius: 999, background: 'rgba(61,220,151,.14)', color: 'var(--green)', fontSize: 13, fontWeight: 600 }}>
          الصفحة التالية {ar(st.nextPage)} <IChevronLeft size={14} />
        </div>
      </div>
    </button>
  );
}

function ProgressCard({ st }: { st: Stats }) {
  const j = currentJuz(st);
  const left = j.total - j.memorized;
  return (
    <div className="gl card rise d3" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div className="kv" style={{ alignItems: 'baseline', marginBottom: 8 }}>
          <b style={{ fontWeight: 600 }}>القرآن الكريم</b>
          <span className="muted" style={{ fontSize: 14 }}><b className="green">{pct(st.memorized.size, TOTAL_PAGES)}</b> · {ar(st.memorized.size)} / {ar(TOTAL_PAGES)} صفحة</span>
        </div>
        <div className="bar-track"><div className="bar-fill grow" style={{ width: `${(st.memorized.size / TOTAL_PAGES) * 100}%` }} /></div>
      </div>
      <div>
        <div className="kv" style={{ alignItems: 'baseline', marginBottom: 8 }}>
          <b style={{ fontWeight: 600 }}>الجزء {ar(j.juz)}</b>
          <span className="muted" style={{ fontSize: 14 }}>{ar(j.memorized)} / {ar(j.total)}{left ? ` · باقي ${ar(left)} ${pagesWord(left)}` : ' · اكتمل'}</span>
        </div>
        <div className="bar-track"><div className="bar-fill grow" style={{ width: `${(j.memorized / j.total) * 100}%` }} /></div>
      </div>
    </div>
  );
}

function Tiles({ st }: { st: Stats }) {
  const nav = useNav();
  const lm = st.lastMemorization;
  const lr = st.revisionsDesc[0];
  const memAgo = lm ? daysBetween(lm.at, st.now) : null;
  const tile = { padding: '14px 16px', borderRadius: 20 } as const;
  return (
    <div className="rise d4" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 12 }}>
      <div className="gl" style={tile}>
        <ICalendar size={20} style={{ color: 'var(--green)' }} />
        <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, marginTop: 6 }}>{ar(st.memorizationDays)}</div>
        <div className="muted" style={{ fontSize: 13 }}>يوم حفظ</div>
      </div>
      <button className="gl press" style={{ ...tile, color: 'var(--text)', textAlign: 'start', cursor: 'pointer' }} onClick={() => st.lastPage && nav.open({ t: 'page', page: st.lastPage })}>
        <IPages size={20} style={{ color: 'var(--green)' }} />
        <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2, marginTop: 6 }}>{ar(st.lastPage)}</div>
        <div className="muted" style={{ fontSize: 13 }}>آخر صفحة محفوظة</div>
      </button>
      <div className="gl" style={tile}>
        <div className="muted" style={{ fontSize: 13 }}>آخر حفظ</div>
        <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>{lm ? dateLabel(lm.at, st.now) : '—'}</div>
        {memAgo !== null && <div style={{ fontSize: 13, color: memAgo > 2 ? 'var(--gold)' : 'var(--green)' }}>{daysAgo(memAgo)}</div>}
      </div>
      <button className="gl press" style={{ ...tile, color: 'var(--text)', textAlign: 'start', cursor: 'pointer' }} onClick={() => nav.setHomeScroll('sessions')}>
        <div className="muted" style={{ fontSize: 13 }}>آخر مراجعة{lr ? ` · ${ar(lr.start)}–${ar(lr.end)}` : ''}</div>
        <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>{lr ? `${dateLabel(lr.at, st.now)} ${timeLabel(lr.at)}` : '—'}</div>
        {lr && <div className="green" style={{ fontSize: 13 }}>{pagesPhrase(lr.pages.length)} · {dur(lr.sec)}</div>}
      </button>
    </div>
  );
}

const CELL_BG = [
  'background: rgba(217,182,111,.6)',
  'background: rgba(61,220,151,.22)',
  'background: rgba(61,220,151,.42)',
  'background: rgba(61,220,151,.68)',
  'background: #3ddc97; box-shadow: 0 0 6px rgba(61,220,151,.45)',
];
const css = (s: string) => Object.fromEntries(s.split(';').filter(Boolean).map((kv) => {
  const [k, ...v] = kv.split(':');
  return [k.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v.join(':').trim()];
}));

/** Entry to اتقان حفظ السور (Omar, 22 Dec 2026): how many started Soras sit at each grade. */
function MasteryEntry({ st }: { st: Stats }) {
  const nav = useNav();
  const all = useMemo(() => masteryByJuz(st).flatMap((r) => r.soras), [st]);
  if (!all.length) return null;
  const counts = ([3, 2, 1, 0] as Grade[]).map((g) => [g, all.filter((s) => s.grade === g).length] as const).filter(([, c]) => c);
  const ungraded = all.filter((s) => s.grade === null).length;
  return (
    <button className="gl press rise d4" onClick={() => nav.open({ t: 'mastery' })}
      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 20, color: 'var(--text)', textAlign: 'start', cursor: 'pointer' }}>
      <div style={{ width: 42, height: 42, flex: 'none', borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(217,182,111,.13)', color: 'var(--gold)' }}><IAward size={22} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ fontSize: 16, fontWeight: 600 }}>إتقان حفظ السور</b>
        <div className="muted" style={{ fontSize: 13 }}>
          {counts.length
            ? <>{counts.map(([g, c], i) => <span key={g}>{i ? ' · ' : ''}<span style={{ color: GRADE_COLORS[g] }}>{GRADE_NAMES[g]}</span> {ar(c)}</span>)}{ungraded ? ` · بلا تقدير ${ar(ungraded)}` : ''}</>
            : `${ar(all.length)} سورة · تُقدَّر بعد مراجعتها في التطبيق`}
        </div>
      </div>
      <IChevronLeft size={20} className="muted" />
    </button>
  );
}

/** O2: every memorized page colored by days since it was last revised; one row per Juz'. */
function FreshnessMap({ st }: { st: Stats }) {
  const nav = useNav();
  const lastJuz = firstSoraOfPage(1) && Math.min(30, (() => { let j = 1; while (j < 30 && juzRange(j + 1)[0] <= Math.min(st.nextPage, TOTAL_PAGES)) j++; return j; })());
  const rows = useMemo(() => {
    const out = [];
    for (let j = 1; j <= lastJuz; j++) {
      const [a, b] = juzRange(j);
      const cells = [];
      for (let p = a; p <= b; p++) cells.push(p);
      out.push({ j, cells });
    }
    return out;
  }, [lastJuz]);
  return (
    <>
      <div className="section-head rise" style={{ marginTop: 10 }}>
        <h2>خريطة المراجعة</h2>
        <span className="muted" style={{ fontSize: 13 }}>كل خلية صفحة · كل صف جزء</span>
      </div>
      <div className="gl rise" style={{ padding: '14px 14px 12px', borderRadius: 24 }}>
        {rows.map((r) => (
          <div key={r.j} style={{ display: 'grid', gridTemplateColumns: '20px minmax(0,1fr)', gap: 8, alignItems: 'center', marginBottom: 2 }}>
            <span className="muted" style={{ fontSize: 11, textAlign: 'center' }}>{ar(r.j)}</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(21, minmax(0,1fr))', gap: 2 }}>
              {r.cells.map((p) => {
                // Al-Fatiha is never revised, so it is shown as a plain, untappable cell.
                const fatiha = p < FIRST_REVISION_PAGE;
                const mem = st.memorized.has(p) && !fatiha;
                const next = p === st.nextPage;
                const style = next
                  ? { outline: '1.5px dashed #3ddc97', outlineOffset: -1, background: 'transparent' }
                  : fatiha ? { background: 'rgba(255,255,255,.16)' }
                  : mem ? css(CELL_BG[freshness(pageAge(st, p))]) : { background: 'rgba(255,255,255,.05)' };
                const age = mem ? pageAge(st, p) : null;
                return (
                  <button key={p} className="cell" disabled={!mem}
                    aria-label={fatiha ? 'الفاتحة، لا تدخل في المراجعة' : `الصفحة ${ar(p)}${mem ? (age === null ? '، لم تراجع' : `، ${daysAgo(age)}`) : next ? '، التالية' : ''}`}
                    onClick={() => nav.open({ t: 'page', page: p })}
                    style={{ display: 'block', aspectRatio: '1', borderRadius: 3, border: 0, padding: 0, cursor: mem ? 'pointer' : 'default', ...style }} />
                );
              })}
            </div>
          </div>
        ))}
        <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 10, fontSize: 12 }}>
          <span>حديثة</span>
          {[4, 3, 2, 1, 0].map((k) => <i key={k} style={{ width: 11, height: 11, borderRadius: 3, ...css(CELL_BG[k]), boxShadow: 'none' }} />)}
          <span>أكثر من شهر</span>
          <span style={{ flex: 1 }} />
          <i style={{ width: 11, height: 11, borderRadius: 3, outline: '1.5px dashed #3ddc97', outlineOffset: -1 }} />
          <span>التالية</span>
        </div>
      </div>
    </>
  );
}

function SoraChips({ st }: { st: Stats }) {
  const nav = useNav();
  const cur = st.done ? null : currentSora(st);
  const complete = soras.filter((s) => s !== cur && s.end >= FIRST_REVISION_PAGE && memorizedInSora(st, s) === s.pages).reverse();
  const list = cur ? [cur, ...complete] : complete;
  return (
    <>
      <div className="section-head rise d1" style={{ marginTop: 10 }}>
        <h2>السور</h2>
        <button className="link" style={{ fontSize: 14, fontWeight: 500 }} onClick={() => nav.open({ t: 'soras', pick: false })}>كل السور</button>
      </div>
      <div className="rise d1" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {list.slice(0, 20).map((s) => {
          const have = memorizedInSora(st, s);
          const lastFull = s === cur ? null : soraMastery(st, s).lastWhole;
          const fullAgo = lastFull ? daysBetween(lastFull.at, st.now) : null;
          return (
            <button key={s.n} className="gl press" onClick={() => nav.open({ t: 'sora', n: s.n })}
              style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px 8px 14px', borderRadius: 18, color: 'var(--text)', cursor: 'pointer' }}>
              {s === cur ? (
                <Ring size={34} r={15} sw={3.5} value={have / s.pages} color="#3ddc97" track="rgba(255,255,255,.08)" />
              ) : (
                <span style={{ width: 34, height: 34, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(61,220,151,.14)', color: 'var(--green)' }}><ICheck size={18} /></span>
              )}
              <span style={{ textAlign: 'start' }}>
                <b className="quran" style={{ display: 'block', fontSize: 18, lineHeight: 1.2 }}>{s.name}</b>
                {s === cur ? (
                  <span className="muted" style={{ fontSize: 12 }}>{ar(have)} / {ar(s.pages)}</span>
                ) : (
                  <span style={{ fontSize: 12, color: revisedColor(fullAgo) }}>
                    {lastFull ? `كاملة ${daysAgo(fullAgo!)}` : 'لم تراجع كاملة'}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}

type Filter = 'all' | 'm' | 'r';
type Row = { key: string; kind: 'm' | 'r'; id: number; at: number; title: string; sub: string; dur: string; sub2: string; imported: boolean; grade?: Grade | null };

function Sessions({ st }: { st: Stats }) {
  const nav = useNav();
  const [f, setF] = useState<Filter>('all');
  const [limit, setLimit] = useState(30);
  const rows = useMemo(() => {
    const out: Row[] = [];
    if (f !== 'r')
      for (const m of st.memorizationsDesc)
        out.push({
          key: 'm' + m.id, kind: 'm', id: m.id!, at: m.at, imported: !!m.imported,
          title: `حفظ الصفحة ${ar(m.page)}`, sub: `${soraNamesOnPage(m.page)} · ${dateLabel(m.at, st.now)}`,
          dur: m.sec === null ? '—' : dur(m.sec), sub2: 'المدة',
        });
    if (f !== 'm')
      for (const r of st.revisionsDesc)
        out.push({
          key: 'r' + r.id, kind: 'r', id: r.id!, at: r.at, imported: !!r.imported,
          title: `مراجعة ${ar(r.start)}–${ar(r.end)}`, sub: `${mainSoraOfRange(r.start, r.end).name} · ${dateTime(r.at, st.now)}`,
          dur: dur(r.sec), sub2: `${durShort(r.sec / r.pages.length)} للصفحة`, grade: r.imported ? undefined : sessionGrade(r.pages, st.mastery),
        });
    return out.sort((a, b) => b.at - a.at);
  }, [f, st]);
  const total = st.memorizationsDesc.length + st.revisionsDesc.length;
  return (
    <>
      <div id="sessions" className="section-head rise d2" style={{ marginTop: 10, scrollMarginTop: 60 }}>
        <h2>الجلسات</h2>
        <span className="muted" style={{ fontSize: 13 }}>{ar(total)} جلسة</span>
      </div>
      <div className="seg rise d2" role="tablist" aria-label="نوع الجلسة">
        {([['all', 'الكل'], ['m', 'حفظ'], ['r', 'مراجعة']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={f === k} onClick={() => { setF(k); setLimit(30); }}>{l}</button>
        ))}
      </div>
      <div className="gl rise d2" style={{ borderRadius: 22, padding: '2px 0' }}>
        {rows.length === 0 && <div className="muted" style={{ padding: 16, textAlign: 'center' }}>لا توجد جلسات بعد</div>}
        {rows.slice(0, limit).map((s) => (
          <button key={s.key} className="row-press" onClick={() => nav.open(s.kind === 'm' ? { t: 'mem', id: s.id } : { t: 'rev', id: s.id })}
            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px', minHeight: 58, width: '100%', color: 'var(--text)', border: 0, borderBottom: '1px solid rgba(255,255,255,.06)', background: 'none', textAlign: 'start', cursor: 'pointer' }}>
            <div style={{ width: 40, height: 40, flex: 'none', borderRadius: 13, display: 'grid', placeItems: 'center', ...(s.kind === 'r' ? { background: 'rgba(217,182,111,.13)', color: 'var(--gold)' } : { background: 'rgba(61,220,151,.14)', color: 'var(--green)' }) }}>
              {s.kind === 'r' ? <IRevise size={20} /> : <IBook size={20} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ fontWeight: 600, fontSize: 15 }}>{s.title}</b> {s.imported && <span className="tag">مستورد</span>}{s.grade !== undefined && <> <GradeBadge g={s.grade} size={11} /></>}
              <div className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.sub}</div>
            </div>
            <div className="tnum" style={{ textAlign: 'left', fontSize: 14 }}>
              {s.dur}
              <div className="muted" style={{ fontSize: 12 }}>{s.sub2}</div>
            </div>
          </button>
        ))}
        {rows.length > limit && (
          <button className="link" style={{ display: 'block', width: '100%', padding: 14, fontSize: 14 }} onClick={() => setLimit(limit + 50)}>عرض المزيد</button>
        )}
      </div>
    </>
  );
}
