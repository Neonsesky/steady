/* Dev-only harness for W2c screens (not part of the app build). Routes: #/move, #/journal, #/settings.
   Query: ?demo=1[&day=N][&theme=dark|light]. Used by tests/shots/w2c.mjs and tests/e2e/w2c-*.spec.ts. */
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import 'src/styles/tokens.css';
import 'src/styles/base.css';
import { createAppStore } from 'src/data/store';
import { MoveScreen } from 'src/screens/Move';
import { JournalScreen } from 'src/screens/Journal';
import { SettingsScreen } from 'src/screens/Settings';

const q = new URLSearchParams(location.search);
const theme = q.get('theme');
if (theme) document.documentElement.dataset.theme = theme;
const store = createAppStore();
(window as unknown as { store: unknown }).store = store;

function Harness() {
  const [route, setRoute] = useState(location.hash || '#/move');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void store.init().then(() => setReady(true));
    const on = () => setRoute(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  if (!ready) return null;
  if (route.startsWith('#/journal')) return <JournalScreen store={store} />;
  if (route.startsWith('#/settings')) return <SettingsScreen store={store} />;
  return <MoveScreen store={store} />;
}
render(<Harness />, document.getElementById('app')!);
