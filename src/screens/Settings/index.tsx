import { store } from 'src/app/store';
import { SettingsScreen } from './SettingsScreen';

export { SettingsScreen };
export default function SettingsRoute() {
  return <SettingsScreen store={store} />;
}
