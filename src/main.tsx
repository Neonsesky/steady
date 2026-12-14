import { render } from 'preact';
import { BRAND } from './brand';

// Temporary mount: W2a replaces this with the real <App />.
function Placeholder() {
  return <div id="app-root">{BRAND.name}</div>;
}

render(<Placeholder />, document.getElementById('app')!);
