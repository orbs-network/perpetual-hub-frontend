import { createRoot } from 'react-dom/client';
import { lazy } from 'react';
import { PartnerBootstrap } from './PartnerBootstrap';
import './index.css';
import './i18n';
import { applyTheme, applyThemeColors } from './config/partners';
import { resolveThemePreview } from './config/partners/themePreview';
import { buttonVariants } from './components/ui/button';

const App = lazy(() => import('./App'));

// Apply partner theme CSS variables before first render
applyTheme();

// Local development only: preview a generated palette from ?themeBg=…&themeAccent=…
if (import.meta.env.DEV) {
  let storage: Storage | undefined;
  try {
    storage = window.sessionStorage;
  } catch {
    storage = undefined;
  }
  const preview = resolveThemePreview(window.location.search, storage);
  if (preview) {
    applyThemeColors(preview.theme);
    console.info('[theme preview] Showing generated palette', preview.seeds);
  }
}

const showComponents = import.meta.env.DEV && new URLSearchParams(window.location.search).get('themePreview') === 'components';

createRoot(document.getElementById('root')!).render(
  <PartnerBootstrap>
    <App />
    {showComponents && (
      <aside aria-label="Brand button preview" className="fixed bottom-4 right-4 z-[100] max-w-[calc(100vw-2rem)] rounded-lg border border-edge bg-background p-4 text-content shadow-lg">
        <p className="mb-2 text-sm font-medium">Button style preview</p>
        <p className="mb-3 text-xs text-content-muted">Examples only; trading remains unavailable.</p>
        <div className="flex flex-wrap gap-2" aria-label="Non-interactive examples">
          <span className={buttonVariants({ variant: 'default' })}>Primary</span>
          <span className={buttonVariants({ variant: 'secondary' })}>Secondary</span>
          <span className={buttonVariants({ variant: 'positive' })}>Long</span>
          <span className={buttonVariants({ variant: 'tradeShort' })}>Short</span>
        </div>
      </aside>
    )}
  </PartnerBootstrap>
);
