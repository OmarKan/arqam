import { DEFAULT_MASTERY, normalizeMastery, revisedColor, type GradeBasis, type MasteryConfig, GRADE_COLORS, GRADE_NAMES, masteryByJuz, mistakeCount, soraMastery, type Grade } from '../lib/mastery';
import { useEffect, useState } from 'react';
import { setMeta } from '../lib/db';
import { ar, dateLabel, daysAgo, daysBetween, durShort, toWestern } from '../lib/format';
import { soras, soraNamesOnPage } from '../lib/quran';
import { CloseBtn, Sheet, useNav, useStats } from './ui';

/** A درجة الإتقان pill; "—" style when there is no grade yet. */
export function GradeBadge({ g, size = 13 }: { g: Grade | null; size?: number }) {
  const c = g === null ? '#6f857b' : GRADE_COLORS[g];
  return (
    <span style={{ display: 'inline-block', fontSize: size, fontWeight: 600, lineHeight: 1.5, padding: '1px 10px', borderRadius: 999, whiteSpace: 'nowrap',
      color: c, background: `${c}22`, border: `1px solid ${c}44` }}>
      {g === null ? 'بلا تقدير' : GRADE_NAMES[g]}
    </span>
  );
}

/** The page rules in words, e.g. "متقن: ٠ أخطاء و٥٢ ث أو أقل · …". */
export function rulesText(cfg: MasteryConfig): string {
  const lv = ([3, 2, 1] as const).map((g) => {
    const l = cfg.page[g - 1];
    const parts = [];
    if (cfg.basis !== 'time') parts.push(`${ar(l.mistakes)} أخطاء على الأكثر`);
    if (cfg.basis !== 'mistakes') parts.push(`${ar(l.sec)} ثانية أو أقل`);
    return `${GRADE_NAMES[g]}: ${parts.join(' و')}`;
  });
  return [...lv, 'ضعيف: غير ذلك.'].join(' · ');
}

const IMPORT_NOTE = 'الجلسات المستوردة من الجدول ليس فيها عدد الأخطاء، فلا تُقدَّر صفحاتها حتى تُراجع في التطبيق.';

/* ---------- اتقان حفظ السور: every started Sora, one group per Juz' ---------- */

export function MasterySheet() {
  const st = useStats();
  const nav = useNav();
  const rows = masteryByJuz(st);
  const all = rows.flatMap((r) => r.soras);
  const counts = [3, 2, 1, 0].map((g) => all.filter((s) => s.grade === g).length);
  const ungraded = all.filter((s) => s.grade === null).length;
  return (
    <Sheet labelId="ms-t" onClose={nav.close} tall title={<span id="ms-t">إتقان حفظ السور</span>}>
      <div className="gl" style={{ borderRadius: 18, padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {[3, 2, 1, 0].map((g, i) => counts[i] > 0 && (
          <span key={g} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <GradeBadge g={g as Grade} size={12} /> <b>{ar(counts[i])}</b>
          </span>
        ))}
        {ungraded > 0 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}><GradeBadge g={null} size={12} /> <b>{ar(ungraded)}</b></span>
        )}
      </div>
      {ungraded > 0 && <div className="muted" style={{ fontSize: 12, margin: '-4px 4px 0' }}>{IMPORT_NOTE}</div>}

      {rows.length === 0 && <div className="gl muted" style={{ borderRadius: 18, padding: 16 }}>لا سور محفوظة بعد.</div>}
      {rows.map(({ juz, soras: list }) => (
        <section key={juz} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b style={{ fontWeight: 600, margin: '4px 4px 0' }}>الجزء {ar(juz)}</b>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8 }}>
            {list.map((m) => {
              const ago = m.lastWhole ? daysBetween(m.lastWhole.at, st.now) : null;
              return (
                <button key={m.sora.n} className="gl press" onClick={() => nav.open({ t: 'masterySora', n: m.sora.n })}
                  style={{ borderRadius: 18, padding: '12px 12px 10px', textAlign: 'start', color: 'var(--text)', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'space-between' }}>
                    <b className="quran" style={{ fontSize: 20, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.sora.name}</b>
                    {!m.complete && <span className="muted" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{ar(m.pages.length)} من {ar(m.sora.pages)}</span>}
                  </div>
                  <div><GradeBadge g={m.grade} size={12} /></div>
                  <div className="muted" style={{ fontSize: 12, lineHeight: 1.4 }}>
                    {m.complete ? 'آخر مراجعة كاملة' : 'آخر مراجعة لكل المحفوظ'}
                    <div style={{ color: revisedColor(ago) }}>
                      {m.lastWhole ? (ago! <= 1 ? daysAgo(ago!) : `${dateLabel(m.lastWhole.at, st.now)} · ${daysAgo(ago!)}`) : 'لم تراجع كاملة'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Sheet>
  );
}

/* ---------- One Sora: every memorized page from its last session ---------- */

export function MasterySoraSheet({ n }: { n: number }) {
  const st = useStats();
  const nav = useNav();
  const m = soraMastery(st, soras[n - 1]);
  const cell = { padding: '10px 4px', borderBottom: '1px solid rgba(255,255,255,.06)', textAlign: 'center' } as const;
  return (
    <Sheet labelId="mss-t" onClose={nav.close} tall head={
      <div className="sheet-head">
        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 13 }}>درجة الإتقان · من آخر مراجعة لكل صفحة</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 id="mss-t" className="quran" style={{ fontSize: 30, lineHeight: 1.3 }}>{m.sora.name}</h2>
            <GradeBadge g={m.grade} size={14} />
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {m.complete ? `${ar(m.pages.length)} صفحة` : `${ar(m.pages.length)} من ${ar(m.sora.pages)} صفحة محفوظة`}
            {m.graded < m.pages.length ? ` · ${ar(m.graded)} مقيّمة` : ''}
          </div>
        </div>
        <CloseBtn onClick={nav.close} />
      </div>
    }>
      <div className="gl" style={{ borderRadius: 18, padding: '2px 10px 4px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr className="muted" style={{ fontSize: 12 }}>
              <th style={{ ...cell, fontWeight: 500, textAlign: 'start' }}>الصفحة</th>
              <th style={{ ...cell, fontWeight: 500 }}>الدرجة</th>
              <th style={{ ...cell, fontWeight: 500 }}>الأخطاء</th>
              <th style={{ ...cell, fontWeight: 500 }}>المدة</th>
            </tr>
          </thead>
          <tbody>
            {m.pages.map((p) => (
              <tr key={p.page} className="row-press" onClick={() => nav.open({ t: 'page', page: p.page })} style={{ cursor: 'pointer' }}>
                <td style={{ ...cell, textAlign: 'start' }}>
                  <b className="tnum">{ar(p.page)}</b>
                  {soraNamesOnPage(p.page).includes('·') && <div className="muted" style={{ fontSize: 11 }}>{soraNamesOnPage(p.page)}</div>}
                </td>
                <td style={cell}><GradeBadge g={p.grade} size={12} /></td>
                <td className="tnum" style={{ ...cell, color: p.mistakes && mistakeCount(p.mistakes) ? '#ffb0b0' : undefined }}>
                  {p.mistakes ? ar(mistakeCount(p.mistakes)) : '—'}
                </td>
                <td className="tnum" style={cell}>{p.sec === null ? '—' : durShort(p.sec)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="muted" style={{ fontSize: 12, margin: '0 4px', lineHeight: 1.7 }}>
        {rulesText(st.mastery)}
        {m.graded < m.pages.length && <> {IMPORT_NOTE}</>}
      </div>
    </Sheet>
  );
}

/* ---------- Settings: درجة الإتقان rules ---------- */

export function MasterySettingsSheet() {
  const st = useStats();
  const nav = useNav();
  const cfg = st.mastery;
  const save = (c: MasteryConfig) => setMeta('mastery', normalizeMastery(c));
  const isDefault = JSON.stringify(cfg) === JSON.stringify(DEFAULT_MASTERY);
  const bases: [GradeBasis, string][] = [['both', 'المدة والأخطاء'], ['time', 'المدة فقط'], ['mistakes', 'الأخطاء فقط']];
  const levels = [3, 2, 1] as const;
  return (
    <Sheet labelId="mset-t" onClose={nav.close} tall title={<span id="mset-t">درجة الإتقان</span>}>
      <b style={{ margin: '0 4px -6px' }}>الصفحة الواحدة</b>
      <div className="seg" role="radiogroup" aria-label="أساس التقدير">
        {bases.map(([k, l]) => (
          <button key={k} role="radio" aria-selected={cfg.basis === k} aria-checked={cfg.basis === k} onClick={() => save({ ...cfg, basis: k })}>{l}</button>
        ))}
      </div>
      <div className="gl list">
        <div className="li muted" style={{ fontSize: 12, minHeight: 36 }}>
          <span style={{ flex: 1 }}>الدرجة</span>
          {cfg.basis !== 'mistakes' && <span style={{ width: 92, textAlign: 'center' }}>أقصى مدة (ث)</span>}
          {cfg.basis !== 'time' && <span style={{ width: 92, textAlign: 'center' }}>أقصى أخطاء</span>}
        </div>
        {levels.map((g) => {
          const l = cfg.page[g - 1];
          const set = (k: 'sec' | 'mistakes', v: number) => {
            const page = cfg.page.map((x, i) => (i === g - 1 ? { ...x, [k]: v } : x)) as MasteryConfig['page'];
            save({ ...cfg, page });
          };
          return (
            <div key={g} className="li">
              <span style={{ flex: 1 }}><GradeBadge g={g} /></span>
              {cfg.basis !== 'mistakes' && <NumField label={`أقصى مدة لدرجة ${GRADE_NAMES[g]}`} value={l.sec} min={1} max={3600} onCommit={(v) => set('sec', v)} />}
              {cfg.basis !== 'time' && <NumField label={`أقصى أخطاء لدرجة ${GRADE_NAMES[g]}`} value={l.mistakes} min={0} max={99} onCommit={(v) => set('mistakes', v)} />}
            </div>
          );
        })}
        <div className="li"><span style={{ flex: 1 }}><GradeBadge g={0} /></span><span className="muted" style={{ fontSize: 13 }}>غير ذلك</span></div>
      </div>

      <b style={{ margin: '4px 4px -6px' }}>السورة ونطاق المراجعة</b>
      <div className="gl list">
        <div className="li muted" style={{ fontSize: 12, minHeight: 36 }}>
          <span style={{ flex: 1 }}>الدرجة</span><span style={{ width: 92, textAlign: 'center' }}>أقل نسبة صفحات</span>
        </div>
        {levels.map((g) => (
          <div key={g} className="li">
            <div style={{ flex: 1 }}>
              <GradeBadge g={g} />
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                صفحات «{GRADE_NAMES[g]}» أو أعلى{g === 3 ? '، ولا صفحة أقل من ممتاز' : g === 2 ? '، ولا صفحة أقل من جيد' : '، ولا صفحة ضعيفة'}
              </div>
            </div>
            <NumField label={`نسبة صفحات ${GRADE_NAMES[g]}`} value={cfg.sora[g - 1]} min={1} max={100} suffix="٪"
              onCommit={(v) => save({ ...cfg, sora: cfg.sora.map((x, i) => (i === g - 1 ? v : x)) as MasteryConfig['sora'] })} />
          </div>
        ))}
        <div className="li"><span style={{ flex: 1 }}><GradeBadge g={0} /></span><span className="muted" style={{ fontSize: 13 }}>غير ذلك</span></div>
      </div>

      <div className="muted" style={{ fontSize: 12, margin: '0 4px', lineHeight: 1.7 }}>
        تُحسب الدرجات من الجلسات المحفوظة، فتغيير القواعد لا يغيّر أي بيانات ويمكن الرجوع عنه. {IMPORT_NOTE}
      </div>
      <button className="btn btn-soft" disabled={isDefault} onClick={() => { save(DEFAULT_MASTERY); nav.toast('أُعيدت القواعد الافتراضية'); }}>
        استعادة القواعد الافتراضية
      </button>
    </Sheet>
  );
}

/** A small number box that saves on blur or Enter, clamped to [min, max]. */
function NumField({ value, min, max, onCommit, label, suffix }: {
  value: number; min: number; max: number; onCommit: (v: number) => void; label: string; suffix?: string;
}) {
  const [text, setText] = useState(ar(value));
  useEffect(() => setText(ar(value)), [value]);
  const commit = () => {
    const n = Number(toWestern(text).trim());
    if (text.trim() === '' || !Number.isFinite(n)) { setText(ar(value)); return; }
    const v = Math.min(max, Math.max(min, Math.round(n)));
    setText(ar(v));
    if (v !== value) onCommit(v);
  };
  return (
    <span style={{ width: 92, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <input aria-label={label} inputMode="numeric" value={text} onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        style={{ width: 58, height: 38, textAlign: 'center', borderRadius: 12, border: '1px solid rgba(255,255,255,.12)', background: 'rgba(255,255,255,.06)', color: 'var(--text)', font: 'inherit', fontSize: 16 }} />
      {suffix && <span className="muted">{suffix}</span>}
    </span>
  );
}
