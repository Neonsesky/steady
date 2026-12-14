import { store } from 'src/app/store';
import { MoveScreen } from './MoveScreen';

export { MoveScreen };
export default function MoveRoute() {
  return <MoveScreen store={store} />;
}
