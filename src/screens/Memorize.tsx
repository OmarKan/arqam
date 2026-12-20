import { useState } from 'react';
import { AyahFrame, ICheck, IPause, IPlay, IRevise, Pattern } from '../components/icons';
import { buzz, Confirm, Glow, useNav, useStats } from '../components/ui';
import { active, useActive } from '../lib/active';
import { db } from '../lib/db';
import { ar, dur, pagesPhrase, pagesWord, pct } from '../lib/format';
import { firstSoraOfPage, juzOfPage, juzRange, TOTAL_PAGES } from '../lib/quran';
import { defaultRange, memorizedInSora } from '../lib/stats';

const corner = (t: string, pos: React.CSSProperties) => (
  <svg width="30" height="30" viewBox="0 0 34 34" fill="none" stroke="#d9b66f" strokeOpacity=".7" strokeWidth="1.2" aria-hidden="true" style={{ position: 'absolute', transform: t, ...pos }}>
    <path d="M4 4h12M4 4v12" />
    <rect x="9" y="9" width="8" height="8" transform="rotate(45 13 13)" />
  </svg>
);

export default function Memorize() {
  const st = useStats();
  const { mem } = useActive();
  const [done, setDone] = useState<{ page: number; sec: number } | null>(null);
  const [discard, setDiscard] = useState(false);

  if (done) return <MemorizeDone page={done.page} sec={done.sec} onClose={() => setDone(null)} />;

  if (st.done && !mem) {
    return (
      <div className="screen">
        <Glow v="center" />
        <div className="screen-inner" style={{ textAlign: 'center', paddingTop: 120 }}>
          <div className="quran" style={{ fontSize: 40 }}>ما شاء الله</div>
          <div className="muted">أتممت حفظ القرآن الكريم كاملًا. استمر في المراجعة.</div>
        </div>
      </div>
    );
  }

  const page = mem?.page ?? st.nextPage;
  const sora = firstSoraOfPage(page);
  const juz = juzOfPage(page);
  const toSoraEnd = sora.end - page;
  const toJuzEnd = juzRange(juz)[1] - page;
  const started = !!mem;
  const running = !!mem?.running;

  const start = () => {
    buzz();
    active.setMem({ page, elapsed: 0, running: true });
  };
  const complete = async () => {
    if (!mem) return;
    const sec = Math.round(mem.elapsed);
    await db.memorizations.add({ page: mem.page, at: Date.now(), sec });
    active.setMem(null);
    buzz([20, 60, 20]);
    setDone({ page: mem.page, sec });
  };

  return (
    <div className="screen">
      <Glow v="center" />
      <Pattern id="mp" height={844} opacity={0.06} fade={false} />
      <div className="screen-inner" style={{ gap: 0 }}>
        <div className="rise" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>الحفظ</h1>
          <span className="pill-gold">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" /><rect x="5.5" y="5.5" width="13" height="13" transform="rotate(45 12 12)" /></svg>
            الجزء {ar(juz)}
          </span>
        </div>

        <div className="gl rise d1" style={{ position: 'relative', borderRadius: 28, padding: '26px 20px 24px', textAlign: 'center', overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 10, border: '1px solid rgba(217,182,111,.3)', borderRadius: 20, pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', inset: 15, border: '1px dashed rgba(217,182,111,.15)', borderRadius: 16, pointerEvents: 'none' }} />
          {corner('none', { top: 4, right: 4 })}
          {corner('scaleX(-1)', { top: 4, left: 4 })}
          {corner('scaleY(-1)', { bottom: 4, right: 4 })}
          {corner('scale(-1)', { bottom: 4, left: 4 })}
          <div className="muted" style={{ fontSize: 13 }}>{started ? 'جلسة جارية' : 'الصفحة التالية'}</div>
          <div className="quran" style={{ fontSize: 46, lineHeight: 1.3, marginTop: 4 }}>{sora.name}</div>
          <div style={{ margin: '8px auto', width: 124 }}>
            <AyahFrame size={124} label={ar(page)} fontSize={34} className={running ? 'spin' : undefined} />
          </div>
          <div className="muted" style={{ fontSize: 13, marginBottom: 12 }}>الصفحة</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <span className="chip">{toSoraEnd === 0 ? 'آخر صفحة في السورة' : <><b>{ar(toSoraEnd)}</b> {pagesWord(toSoraEnd)} حتى نهاية السورة</>}</span>
            <span className="chip">{toJuzEnd === 0 ? 'آخر صفحة في الجزء' : <><b>{ar(toJuzEnd)}</b> {pagesWord(toJuzEnd)} حتى نهاية الجزء</>}</span>
          </div>
        </div>

        <div className="rise d2" role="timer" aria-live="off" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, margin: '20px 0 16px' }}>
          <span className={running ? 'pulse' : ''} style={{ width: 8, height: 8, borderRadius: '50%', background: running ? '#3ddc97' : '#6f857b' }} />
          <span className="tnum" style={{ fontSize: 20, fontWeight: 500, letterSpacing: '.5px' }}>{dur(mem?.elapsed ?? 0)}</span>
          {started && (
            <span style={{ fontSize: 12, padding: '2px 10px', borderRadius: 999, ...(running ? { color: '#3ddc97', background: 'rgba(61,220,151,.14)' } : { color: '#d9b66f', background: 'rgba(217,182,111,.12)' }) }}>
              {running ? 'يعمل' : 'متوقف'}
            </span>
          )}
        </div>

        {!started ? (
          <>
            <div style={{ position: 'relative', display: 'grid', placeItems: 'center', height: 104 }}>
              <span className="halo" aria-hidden="true" style={{ position: 'absolute', width: 96, height: 96, borderRadius: '50%', border: '1px solid rgba(61,220,151,.55)' }} />
              <span className="halo halo2" aria-hidden="true" style={{ position: 'absolute', width: 96, height: 96, borderRadius: '50%', border: '1px solid rgba(61,220,151,.55)' }} />
              <button onClick={start} aria-label="ابدأ الحفظ" className="press"
                style={{ position: 'relative', width: 96, height: 96, borderRadius: '50%', border: 0, display: 'grid', placeItems: 'center', cursor: 'pointer', background: 'linear-gradient(180deg, #46e3a0, #22b073)', color: '#03140c', boxShadow: '0 12px 34px rgba(61,220,151,.35), inset 0 1px 0 rgba(255,255,255,.4)' }}>
                <IPlay size={34} />
              </button>
            </div>
            <div className="muted" style={{ textAlign: 'center', fontSize: 13, marginTop: 8 }}>يبدأ المؤقت عند الضغط على «ابدأ»</div>
          </>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '64px minmax(0,1fr)', gap: 12, alignItems: 'center' }}>
              <button onClick={() => active.setMem({ ...mem!, running: !running })} aria-label={running ? 'إيقاف مؤقت' : 'استئناف'} className="gl press"
                style={{ width: 64, height: 56, borderRadius: 20, display: 'grid', placeItems: 'center', color: 'var(--text)', cursor: 'pointer' }}>
                {running ? <IPause size={24} /> : <IPlay size={26} />}
              </button>
              <button className="btn btn-primary press" style={{ minHeight: 56, borderRadius: 20, fontSize: 16 }} onClick={complete}>
                <ICheck size={22} />أتممت حفظ الصفحة
              </button>
            </div>
            <div style={{ textAlign: 'center', marginTop: 10 }}>
              <button onClick={() => setDiscard(true)} style={{ minHeight: 44, padding: '0 16px', border: 0, background: 'none', color: 'var(--red)', fontSize: 14, cursor: 'pointer' }}>إلغاء الجلسة</button>
            </div>
          </>
        )}
      </div>

      {discard && (
        <Confirm title="إلغاء جلسة الحفظ؟" body={`لن تُسجَّل الصفحة ${ar(page)} ولن يُحفظ وقتها.`} no="متابعة الحفظ" yes="إلغاء الجلسة"
          onNo={() => setDiscard(false)} onYes={() => { active.setMem(null); setDiscard(false); }} />
      )}
    </div>
  );
}

function MemorizeDone({ page, sec, onClose }: { page: number; sec: number; onClose: () => void }) {
  const st = useStats();
  const nav = useNav();
  const sora = firstSoraOfPage(page);
  const range = defaultRange(st);
  const n = range.end - range.start + 1;
  const vizStart = Math.max(1, range.end - 19);
  const viz = [];
  for (let p = vizStart; p <= range.end; p++) viz.push(p);
  const sparks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r = 70 + (i % 2) * 10;
    return { left: 80 + Math.round(Math.cos(a) * r) - 3, top: 80 + Math.round(Math.sin(a) * r) - 3, bg: i % 3 ? '#d9b66f' : '#3ddc97' };
  });
  const startRevision = () => {
    active.startRev(range.start, range.end);
    onClose();
    nav.setTab('rev');
  };
  return (
    <div className="screen">
      <Glow v="done" />
      <div className="screen-inner" style={{ paddingTop: 'calc(var(--top) + 26px)', gap: 14 }}>
        <div className="gl" style={{ borderRadius: 28, padding: '26px 20px 24px', textAlign: 'center' }}>
          <div style={{ position: 'relative', width: 160, height: 160, margin: '0 auto 8px' }}>
            <svg className="spinin" width="160" height="160" viewBox="0 0 150 150" fill="none" stroke="#d9b66f" strokeOpacity=".55" strokeWidth="1.2" aria-hidden="true">
              <rect x="30" y="30" width="90" height="90" />
              <rect x="30" y="30" width="90" height="90" transform="rotate(45 75 75)" />
              <circle cx="75" cy="75" r="50" stroke="#3ddc97" strokeOpacity=".35" />
            </svg>
            {sparks.map((s, i) => (
              <i key={i} className="spark" style={{ position: 'absolute', left: s.left, top: s.top, width: 6, height: 6, borderRadius: '50%', background: s.bg, opacity: 0.8 }} />
            ))}
            <div className="pop-in" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
              <div style={{ width: 66, height: 66, borderRadius: '50%', background: '#3ddc97', display: 'grid', placeItems: 'center', color: '#03140c', boxShadow: '0 0 34px rgba(61,220,151,.6)' }}>
                <ICheck size={30} />
              </div>
            </div>
          </div>
          <h1 style={{ fontSize: 26, marginBottom: 4 }}>حفظت الصفحة {ar(page)}</h1>
          <div className="muted"><span className="quran" style={{ fontSize: 18, color: 'var(--text)' }}>{sora.name}</span> · في {dur(sec)}</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, padding: '6px 12px', borderRadius: 999, background: 'rgba(61,220,151,.12)', color: 'var(--green)' }}>
              {ar(st.memorized.size)} / {ar(TOTAL_PAGES)} · {pct(st.memorized.size, TOTAL_PAGES)}
            </span>
            <span style={{ fontSize: 13, padding: '6px 12px', borderRadius: 999, background: 'rgba(255,255,255,.06)', color: 'var(--muted)' }}>
              {sora.name} {ar(memorizedInSora(st, sora))} / {ar(sora.pages)}
            </span>
          </div>
        </div>

        <div className="gl rise" style={{ borderRadius: 26, padding: 18 }}>
          <div className="kv" style={{ alignItems: 'center' }}>
            <div>
              <b style={{ fontSize: 17 }}>راجع الآن</b>
              <div className="muted" style={{ fontSize: 13 }}>
                {range.reason === 'last8' ? 'الصفحة الجديدة وآخر ٨ صفحات' : `من بداية سورة ${range.sora.name}`}
              </div>
            </div>
            <b style={{ fontSize: 22 }}>{ar(range.start)}–{ar(range.end)}</b>
          </div>
          <div style={{ display: 'flex', gap: 3, height: 30, alignItems: 'flex-end', margin: '14px 0 4px', direction: 'ltr' }}>
            {viz.map((p) => (
              <i key={p} className="bar-up" style={{ flex: 1, borderRadius: 3, ...(p >= range.start ? { height: '100%', background: p === page ? '#d9b66f' : '#3ddc97' } : { height: '40%', background: 'rgba(255,255,255,.08)' }) }} />
            ))}
          </div>
          <div className="muted kv" style={{ fontSize: 12, marginBottom: 14 }}><span>{ar(range.end)}</span><span>{ar(vizStart)}</span></div>
          <div style={{ display: 'grid', gap: 10 }}>
            <button className="btn btn-primary press" onClick={startRevision}><IRevise size={20} />ابدأ المراجعة · {pagesPhrase(n)}</button>
            <button className="btn btn-soft press" style={{ minHeight: 48 }} onClick={() => { onClose(); nav.setTab('home'); }}>لاحقًا</button>
          </div>
        </div>
      </div>
    </div>
  );
}
