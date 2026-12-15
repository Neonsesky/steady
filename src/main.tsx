import { render } from 'preact';
import { App } from 'src/app/App';
import { startStore } from 'src/app/store';
import 'src/styles/tokens.css';
import 'src/styles/base.css';

render(<App />, document.getElementById('app')!);
void startStore();

// Progress photos were removed for privacy; delete any left on the device.
try { indexedDB.deleteDatabase('steady-photos'); } catch { /* ignore */ }
