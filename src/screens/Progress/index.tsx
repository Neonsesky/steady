import { store } from 'src/app/store';
import { Progress } from './Progress';

export { Progress };
export default function ProgressRoute() {
  return <Progress store={store} />;
}
