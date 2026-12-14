// Dev-only mount for the W2b screens until W2a's app shell lands. Not part of the build graph.
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../../styles/tokens.css';
import '../../../styles/base.css';
import { createStore } from 'src/data/store';
import { letters } from 'src/content/letters';
import { Journey } from '../../Journey';
import { Progress } from '../index';

const q = new URLSearchParams(location.search);
const dayParam = q.get('day');
const store = createStore({
  demo: q.get('demo') ? { day: dayParam ? Number(dayParam) : 38 } : undefined,
  fallbackLetters: letters,
  autoSync: false,
});
if (q.get('theme')) document.documentElement.dataset.theme = q.get('theme')!;

function App() {
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState(location.hash || '#/journey');
  useEffect(() => { void store.init().then(() => setReady(true)); }, []);
  useEffect(() => {
    const f = () => setRoute(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  if (!ready) return null;
  return route.startsWith('#/progress') ? <Progress store={store} /> : <Journey store={store} />;
}
render(<App />, document.getElementById('app')!);
