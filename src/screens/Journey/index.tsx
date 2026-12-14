import { store } from 'src/app/store';
import { Journey } from './Journey';

export { Journey };
export default function JourneyRoute() {
  return <Journey store={store} />;
}
