import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/ibm-plex-sans-arabic/latin-400.css';
import '@fontsource/ibm-plex-sans-arabic/latin-600.css';
import '@fontsource/amiri/arabic-700.css';
import '@fontsource/reem-kufi/arabic-700.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { snapshotBeforeMigration } from './lib/backup';

registerSW({ immediate: true });
// Ask Safari to keep this app's storage; Home Screen apps are usually granted it.
navigator.storage?.persist?.().catch(() => {});

// iOS Home Screen apps can report a page height that is short by the status bar,
// leaving an empty strip at the bottom. In standalone mode the app always fills
// the whole screen, so size it to the screen itself.
const standalone =
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
function fitHeight() {
  if (!standalone) return;
  const portrait = innerHeight >= innerWidth;
  const full = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  document.documentElement.style.setProperty('--app-h', `${Math.max(full, innerHeight)}px`);
}
fitHeight();
addEventListener('resize', fitHeight);
addEventListener('orientationchange', () => setTimeout(fitHeight, 300));

snapshotBeforeMigration()
  .catch(() => {})
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
