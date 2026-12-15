import { lazy, Suspense } from 'preact/compat';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BRAND } from 'src/brand';
import { letters as bundledLetters } from 'src/content/letters';
import { loveNotes } from 'src/content/loveNotes';
import { microcopy } from 'src/content/microcopy';
import { LetterSheet } from 'src/screens/Today/LetterSheet';
import { markSeen } from 'src/screens/Today/letters';
import { useMandalaLeaves } from './useMandalaLeaves';
import type { Store } from 'src/data/store';
import { showToast } from 'src/ui/Toast';
import { Button } from 'src/ui/Button';
import { Sheet } from 'src/ui/Sheet';
import { Mandala, type MandalaPlay } from 'src/ui/art/Mandala';
import { haptic } from 'src/ui/haptics';
import { deliverWallpaper, renderWallpaper } from './wallpaper';
import './moments.css';

const ReviewSheet = lazy(() => import('src/app/MomentSheet'));
const t = microcopy.mandala;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
const PRESSED = new Set(['full', 'steady', 'gentle']);

export type MandalaMode = { kind: 'chapter'; n: number } | { kind: 'finale' } | { kind: 'view' };

export interface MandalaMomentProps { store: Store; mode: MandalaMode; onClose: () => void }

/** Chapter celebration, finale, and the full-screen view behind the Journey card. */
export default function MandalaMoment({ store, mode, onClose }: MandalaMomentProps) {
  const { leaves, pressed } = useMandalaLeaves(store);
  const progress = store.progress.value;
  const finaleEarned = progress.finished || progress.days.some((d) => d.dayIndex === 75 && PRESSED.has(d.state));
  const chapterNow = progress.chapter;

  const [open, setOpen] = useState(true);
  const [play, setPlay] = useState<MandalaPlay | null>(mode.kind === 'view' ? null : mode.kind === 'finale' ? { kind: 'finale' } : { kind: 'chapter', n: mode.n });
  const [playKey, setPlayKey] = useState(0);
  const [skipKey, setSkipKey] = useState(0);
  const [cued, setCued] = useState(mode.kind === 'view');
  const [busy, setBusy] = useState(false);
  const [letter, setLetter] = useState(false);
  const [review, setReview] = useState(false);
  const svg = useRef<SVGSVGElement | null>(null);

  useEffect(() => { haptic.steady(); }, []);
  const close = useCallback(() => { setOpen(false); setTimeout(onClose, 240); }, [onClose]);

  const replay = (p: MandalaPlay) => {
    setCued(false);
    setPlay(p);
    setPlayKey((k) => k + 1);
  };

  // What the mandala shows right now.
  const shownChapter = play?.kind === 'chapter' ? play.n : null;
  const rings = play?.kind === 'finale' ? 5 : shownChapter ?? (finaleEarned ? 5 : chapterNow);
  const complete = play?.kind === 'finale' ? 5 : shownChapter ?? (finaleEarned ? 5 : Math.max(0, chapterNow - 1));
  const bloom = !play && finaleEarned ? 'open' : 'bud';
  const finale = play?.kind === 'finale' || (!play && finaleEarned);

  const heading = shownChapter
    ? fill(t.chapterTitle, { ordinal: t.ordinals[shownChapter - 1] })
    : play?.kind === 'finale' ? t.finaleLine : t.viewTitle;
  const note = shownChapter ? loveNotes[shownChapter as 1 | 2 | 3 | 4 | 5][14] : null;

  const saveWallpaper = async () => {
    const el = svg.current;
    if (!el || busy) return;
    setBusy(true);
    try {
      const blob = await renderWallpaper(el, { name: store.settings.value.name || BRAND.userNickname, footer: t.wallpaperFooter });
      const r = await deliverWallpaper(blob, 'steady-mandala.png');
      if (r !== 'cancelled') showToast(t.wallpaperDone, { duration: 2000 });
    } catch {
      showToast(t.wallpaperFailed, { duration: 3000 });
    } finally {
      setBusy(false);
    }
  };

  const dayLetter = useMemo(() => (store.letters.value.length ? store.letters.value : bundledLetters).find((l) => l.id === 'letter-day-75') ?? null, [store.letters.value]);
  const playing = !!play && !cued;

  return (
    <Sheet open={open} onClose={close} full tone="paper" label={heading} class="mdm">
      <div class="mdm__bed paper-bed" aria-hidden="true" />
      <div class={`mdm__stage${finale ? ' mdm__stage--finale' : ''}`}>
        <div class="mdm__art" onClick={() => { if (playing) setSkipKey((k) => k + 1); }}>
          <Mandala
            leaves={leaves}
            rings={rings}
            complete={complete}
            bloom={bloom}
            engraved={finale}
            grow={!finale}
            play={play}
            playKey={playKey}
            skipKey={skipKey}
            onCue={() => setCued(true)}
            svgRef={svg}
            title={fill(t.figure, { n: pressed, rings: 5 })}
          />
        </div>

        <div class={`mdm__text${cued ? ' is-in' : ''}`} aria-hidden={cued ? undefined : 'true'} inert={!cued}>
          <h2 class="mdm__title">{heading}</h2>
          {note && (
            <p class="mdm__note">
              {note}
              <span class="mdm__from">{fill(t.noteFrom, { name: BRAND.partnerName })}</span>
            </p>
          )}
          {play === null && (
            <p class="mdm__meta">{finaleEarned ? t.cardMetaDone : fill(t.cardMeta, { n: pressed })}</p>
          )}
          <div class="mdm__actions">
            {play?.kind === 'finale' && dayLetter && (
              <Button variant="primary" size="lg" block onClick={() => setLetter(true)}>{t.finaleLetter}</Button>
            )}
            <Button variant={play?.kind === 'finale' ? 'secondary' : 'primary'} size="lg" block onClick={() => void saveWallpaper()} disabled={busy} data-autofocus>
              {busy ? t.wallpaperBusy : t.wallpaper}
            </Button>
            {shownChapter && <Button variant="ghost" block onClick={() => setReview(true)}>{t.review}</Button>}
            {play !== null && <Button variant="ghost" block onClick={close}>{t.keep}</Button>}
          </div>
          {play === null && (
            <div class="mdm__replays" role="group" aria-label={t.replayLabel}>
              {Array.from({ length: Math.min(5, finaleEarned ? 5 : chapterNow) }, (_, i) => i + 1)
                .filter((n) => finaleEarned || n < chapterNow)
                .map((n) => (
                  <button key={n} type="button" class="mdm__chip pressable" onClick={() => replay({ kind: 'chapter', n })}>{fill(t.replayChapter, { n })}</button>
                ))}
              {finaleEarned && <button type="button" class="mdm__chip pressable" onClick={() => replay({ kind: 'finale' })}>{t.replayFinale}</button>}
            </div>
          )}
        </div>
        <p class={`mdm__skip${playing ? ' is-in' : ''}`} aria-hidden="true">{t.skipHint}</p>
        <span class="visually-hidden" aria-live="polite">{cued ? heading : ''}</span>
      </div>

      {dayLetter && <LetterSheet letter={letter ? dayLetter : null} onClose={() => { markSeen(dayLetter.id); setLetter(false); }} />}
      {review && shownChapter && (
        <Suspense fallback={null}>
          <ReviewSheet moment={{ kind: 'chapter', n: shownChapter }} onClose={() => { setReview(false); }} />
        </Suspense>
      )}
    </Sheet>
  );
}
