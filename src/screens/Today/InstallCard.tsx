import { useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { href } from 'src/app/router';
import { Button } from 'src/ui/Button';
import { Icon } from 'src/ui/icons';

const KEY = 'steady-install-dismissed';
const t = microcopy.install;

/** iPhone or iPad Safari, in a tab rather than installed. Chrome on iOS cannot add to the home screen the same way, so it is left out. */
export function shouldOfferInstall(dayIndex: number): boolean {
  if (dayIndex < 3 || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const standalone = (navigator as unknown as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (!ios || !safari || standalone) return false;
  try { return localStorage.getItem(KEY) !== '1'; } catch { return true; }
}

export function InstallCard({ dayIndex, force }: { dayIndex: number; force?: boolean }) {
  const [gone, setGone] = useState(false);
  if (gone || !(force || shouldOfferInstall(dayIndex))) return null;
  const dismiss = () => {
    try { localStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    setGone(true);
  };
  return (
    <section class="card install-card" aria-labelledby="install-t">
      <span class="install-card__icon" aria-hidden="true"><Icon name="download" size={22} /></span>
      <div class="install-card__text">
        <h2 class="install-card__title" id="install-t">{t.title}</h2>
        <p class="meta">{t.intro}</p>
        <div class="install-card__actions">
          <Button size="md" variant="secondary" href={href('settings')}>{t.how}</Button>
          <Button size="md" variant="ghost" onClick={dismiss}>{t.later}</Button>
        </div>
      </div>
    </section>
  );
}
