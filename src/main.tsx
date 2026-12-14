import { render } from 'preact';
import { App } from 'src/app/App';
import { startStore } from 'src/app/store';
import 'src/styles/tokens.css';
import 'src/styles/base.css';

render(<App />, document.getElementById('app')!);
void startStore();
