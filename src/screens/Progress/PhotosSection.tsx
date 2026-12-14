import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { EmptyNote } from 'src/ui/EmptyState';
import { CompareSlider } from 'src/ui/charts';
import { Icon } from 'src/ui/icons';
import { microcopy } from 'src/content/microcopy';
import { monthName, parts } from 'src/core/dates';
import type { Photo } from 'src/core/types';
import { Segmented } from 'src/ui/Segmented';
import { addPhoto, listPhotos, removePhoto, type Pose } from './photos';

const P = microcopy.progress;
const POSES: { value: Pose; label: string }[] = [
  { value: 'front', label: P.front }, { value: 'side', label: P.side }, { value: 'back', label: P.back },
];
const when = (d: string) => { const p = parts(d); return `${p.d} ${monthName(p.m).slice(0, 3)}`; };

export function PhotosSection({ today, onNote }: { today: string; onNote: (msg: string) => void }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [pose, setPose] = useState<Pose>('front');
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const refresh = () => listPhotos().then((p) => { setPhotos(p); setFailed(false); }).catch(() => { setPhotos([]); setFailed(true); });
  useEffect(() => { void refresh(); }, []);

  const mine = (photos ?? []).filter((p) => p.pose === pose);
  const first = mine[0], latest = mine[mine.length - 1];

  // Object URLs are revoked when the pair changes or the section unmounts.
  const urls = useMemo(() => {
    if (!first || !latest) return null;
    return { a: URL.createObjectURL(first.blob), b: first.id === latest.id ? null : URL.createObjectURL(latest.blob) };
  }, [first?.id, latest?.id]);
  useEffect(() => () => { if (urls) { URL.revokeObjectURL(urls.a); if (urls.b) URL.revokeObjectURL(urls.b); } }, [urls]);

  const pick = async (e: Event) => {
    const el = e.currentTarget as HTMLInputElement;
    const f = el.files?.[0];
    el.value = '';
    if (!f) return;
    try {
      await addPhoto(f, today, pose);
      await refresh();
      onNote('Photo saved on this phone');
    } catch {
      onNote(microcopy.errors.storageFull);
    }
  };

  const remove = async () => {
    if (!latest) return;
    await removePhoto(latest.id);
    await refresh();
    onNote('Photo deleted');
  };

  return (
    <section class="pg-sec" aria-labelledby="photos-h">
      <div class="pg-sec__head">
        <h2 id="photos-h">{P.photosTitle}</h2>
        <label class="pg-link pg-link--file">
          <Icon name="camera" size={18} />
          Add photo
          <input ref={input} class="visually-hidden" type="file" accept="image/*" capture="environment" onChange={pick} />
        </label>
      </div>
      <p class="pg-privacy"><Icon name="lock" size={16} /> {P.photosPrivate}</p>
      <Segmented<Pose> label="Pose" value={pose} options={POSES} onChange={setPose} />
      <div class="pg-photos">
        {photos === null ? null : failed ? (
          <EmptyNote>Photos could not be opened on this device.</EmptyNote>
        ) : !urls || !first || !latest ? (
          <EmptyNote>No {pose} photos yet. Add one and it stays on this phone.</EmptyNote>
        ) : urls.b ? (
          <>
            <CompareSlider
              label={`${P.compare}: ${when(first.date)} against ${when(latest.date)}`}
              before={{ src: urls.a, label: when(first.date) }}
              after={{ src: urls.b, label: when(latest.date) }}
            />
            <p class="pg-photos__hint">{mine.length} {mine.length === 1 ? 'photo' : 'photos'}. Drag to compare the first with the latest.</p>
          </>
        ) : (
          <>
            <img class="pg-photos__single" src={urls.a} alt={`${P[pose]} photo, ${when(first.date)}`} />
            <p class="pg-photos__hint">One photo so far. Add another later and you can slide between them.</p>
          </>
        )}
        {latest && photos !== null && !failed ? (
          <button type="button" class="pg-link pg-link--quiet" onClick={() => void remove()}>Delete latest {pose} photo</button>
        ) : null}
      </div>
    </section>
  );
}
