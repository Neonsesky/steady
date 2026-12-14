import { store } from 'src/app/store';
import { JournalScreen } from './JournalScreen';

export { JournalScreen };
export default function JournalRoute() {
  return <JournalScreen store={store} />;
}
