# أرقم (Arqam)

An offline, no-login, Arabic, dark-only web app (PWA) for iPhone that tracks Quran memorization and revision on the 604-page Madani Mushaf.

- Requirements (40 final decisions, Q1 to Q40): https://claude.ai/artifact/9FsFAQ7hvqYUeR31CXZwjN
- Approved design: https://claude.ai/artifact/M1nRPAsyEhCG2n34F8fy4H

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # statistics rules; the import checks also run if the two Sheet CSVs are in tests/fixtures (git-ignored)
npm run build      # static files in dist/, with the service worker for offline use
```

## Stack

React + TypeScript + Vite, Dexie (IndexedDB) for storage, `vite-plugin-pwa` for offline caching. Fonts (IBM Plex Sans Arabic, Amiri, Reem Kufi) are bundled, so nothing is loaded from the internet.

## Where things are

| Path | What |
| --- | --- |
| `src/data/quran.ts` | Sora page ranges and Juz' start pages (Madani Mushaf) |
| `src/lib/stats.ts` | Every statistic and the default revision range rule (Q12, Q37 to Q39) |
| `src/lib/importSheet.ts` | One-time Google Sheet CSV import (Q4, Q31 to Q36, Q40) |
| `src/lib/active.ts` | In-progress sessions and the timer (does not count while the app is closed, Q8) |
| `src/lib/backup.ts` | JSON backup and restore, CSV export, safety snapshot before migrations |
| `src/screens/` | Home, Memorize, Revise, and the sheets (page, Sora, edit, settings, import) |

## Data safety rules

1. The web address never changes once installed: browser data belongs to the exact address.
2. Schema changes add a new `db.version(n)` with an upgrade; existing versions are never edited. Before an upgrade runs, the app copies the old data to `localStorage` (`arqam.preMigration.vN`).
3. Back up to Files regularly (the app reminds every 7 days). Deleting the app from the Home Screen deletes its data.
4. Import the sheet only after opening the app from its Home Screen icon: Safari tabs and Home Screen apps keep separate storage.
