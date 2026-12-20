// Arabic formatting: Eastern Arabic digits, durations, plurals and dates (Q25).

const AD = '٠١٢٣٤٥٦٧٨٩';

/** Converts every Western digit in a value to an Eastern Arabic digit. */
export function ar(value: number | string): string {
  return String(value).replace(/\d/g, (d) => AD[Number(d)]).replace(/\./g, '٫');
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Seconds as mm:ss (or h:mm:ss past an hour), in Arabic digits. */
export function dur(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return ar(h ? `${h}:${pad2(m)}:${pad2(r)}` : `${pad2(m)}:${pad2(r)}`);
}

/** Short duration for per-page times: m:ss without a leading zero. */
export function durShort(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return ar(`${Math.floor(s / 60)}:${pad2(s % 60)}`);
}

/** Parses "mm:ss", "m:ss" or "h:mm:ss" (either digit set) to seconds; null when blank or invalid. */
export function parseDur(text: string): number | null {
  const t = toWestern(text).trim();
  if (!t) return null;
  const parts = t.split(':').map((x) => x.trim());
  if (parts.some((x) => !/^\d+$/.test(x)) || parts.length > 3) return null;
  return parts.reduce((acc, x) => acc * 60 + Number(x), 0);
}

export function toWestern(text: string): string {
  return text.replace(/[٠-٩]/g, (d) => String(AD.indexOf(d))).replace(/٫/g, '.');
}

/** Arabic count phrase for pages: صفحة واحدة، صفحتان، ٣ صفحات، ١١ صفحة. */
export function pagesPhrase(n: number): string {
  if (n === 1) return 'صفحة واحدة';
  if (n === 2) return 'صفحتان';
  if (n >= 3 && n <= 10) return `${ar(n)} صفحات`;
  return `${ar(n)} صفحة`;
}

/** Arabic count noun for pages after a number: "٥ صفحات", "١٢ صفحة". */
export function pagesWord(n: number): string {
  return n >= 3 && n <= 10 ? 'صفحات' : 'صفحة';
}

/** "قبل ٩ أيام", "قبل يومين", "اليوم", "أمس". */
export function daysAgo(days: number): string {
  if (days <= 0) return 'اليوم';
  if (days === 1) return 'أمس';
  if (days === 2) return 'قبل يومين';
  if (days <= 10) return `قبل ${ar(days)} أيام`;
  return `قبل ${ar(days)} يومًا`;
}

const fmt = (opts: Intl.DateTimeFormatOptions, cal = 'gregory') =>
  new Intl.DateTimeFormat(`ar-u-ca-${cal}-nu-arab`, opts);

const fDayMonth = fmt({ day: 'numeric', month: 'long' });
const fDayMonthYear = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const fWeekday = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const fTime = fmt({ hour: 'numeric', minute: '2-digit' });
const fHijri = fmt({ day: 'numeric', month: 'long', year: 'numeric' }, 'islamic-umalqura');

/** Local midnight of a timestamp, used as the memorization day key (Q22). */
export function dayStart(ts: number): number {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Whole local days between two timestamps (calendar days, not 24h blocks). */
export function daysBetween(from: number, to: number): number {
  return Math.round((dayStart(to) - dayStart(from)) / 86400000);
}

/** "اليوم", "أمس" or "٢٠ أكتوبر"; adds the year when it is not the current year. */
export function dateLabel(ts: number, now = Date.now()): string {
  const d = daysBetween(ts, now);
  if (d === 0) return 'اليوم';
  if (d === 1) return 'أمس';
  return new Date(ts).getFullYear() === new Date(now).getFullYear()
    ? fDayMonth.format(ts)
    : fDayMonthYear.format(ts);
}

export const timeLabel = (ts: number) => fTime.format(ts);
export const fullDate = (ts: number) => fDayMonthYear.format(ts);
export const dateTime = (ts: number, now = Date.now()) => `${dateLabel(ts, now)} · ${timeLabel(ts)}`;

/** Home header: "الأحد ٢٠ ديسمبر · ١١ رجب ١٤٤٨ هـ" (Gregorian with Hijri beside). */
export function headerDate(ts: number): string {
  return `${fWeekday.format(ts).replace('،', '')} · ${fHijri.format(ts)}`;
}

export function hijri(ts: number): string {
  return fHijri.format(ts);
}

/** Percent with one decimal and an Arabic decimal separator: ٣٨٫٩٪. */
export function pct(part: number, whole: number, digits = 1): string {
  if (!whole) return ar(0) + '٪';
  const v = (part / whole) * 100;
  const s = Number.isInteger(Number(v.toFixed(digits))) ? String(Math.round(v)) : v.toFixed(digits);
  return ar(s) + '٪';
}
