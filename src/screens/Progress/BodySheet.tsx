import { useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import type { BodyEntry, Settings } from 'src/core/types';
import { fmtLong } from 'src/core/dates';
import { METRICS, num1, toDisplay, toStored, unitLabel, type Metric } from './units';
import { metricName } from './BodySection';

export interface BodySheetProps {
  today: string;
  units: Settings['units'];
  existing: BodyEntry | undefined;
  onSave: (entry: Omit<BodyEntry, 'updated_at' | 'deleted'>) => Promise<void> | void;
  onCancel: () => void;
}

/** Weight plus five measurements. Every field is optional; typed in the user's units, stored in metric. */
export function BodySheet({ today, units, existing, onSave, onCancel }: BodySheetProps) {
  const init = (m: Metric) => { const v = existing?.[m]; return v === null || v === undefined ? '' : String(num1(toDisplay(m, v, units))).replace(/,/g, ''); };
  const [vals, setVals] = useState<Record<Metric, string>>(() => Object.fromEntries(METRICS.map((m) => [m, init(m)])) as Record<Metric, string>);
  const [busy, setBusy] = useState(false);

  const parsed = METRICS.map((m) => {
    const raw = vals[m].trim().replace(',', '.');
    if (raw === '') return { m, v: null as number | null, bad: false };
    const n = Number(raw);
    const max = m === 'weightKg' ? (units === 'metric' ? 400 : 880) : units === 'metric' ? 300 : 120;
    return { m, v: Number.isFinite(n) && n > 0 && n <= max ? n : null, bad: !(Number.isFinite(n) && n > 0 && n <= max) };
  });
  const any = parsed.some((p) => p.v !== null);
  const anyBad = parsed.some((p) => p.bad);

  const save = async () => {
    if (!any || anyBad || busy) return;
    setBusy(true);
    const pick = (m: Metric) => { const p = parsed.find((x) => x.m === m)!; return p.v === null ? null : Math.round(toStored(m, p.v, units) * 10) / 10; };
    await onSave({
      id: existing?.id ?? `b-${today}`, date: today,
      weightKg: pick('weightKg'), waistCm: pick('waistCm'), hipsCm: pick('hipsCm'), chestCm: pick('chestCm'), armCm: pick('armCm'), thighCm: pick('thighCm'),
      note: existing?.note ?? '',
    });
    setBusy(false);
  };

  return (
    <form class="bsheet" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <h2 class="bsheet__title">{microcopy.progress.addMeasurement}</h2>
      <p class="bsheet__sub">{fmtLong(today)}. Fill in whatever you want. The rest can stay empty.</p>
      <div class="bsheet__grid">
        {METRICS.map((m, i) => {
          const bad = parsed[i].bad;
          return (
            <label class={`field${bad ? ' has-error' : ''}`} key={m}>
              <span class="field__label">{metricName(m)}</span>
              <span class="field__box">
                <input
                  class="field__input num"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={vals[m]}
                  placeholder="0"
                  aria-invalid={bad}
                  onInput={(e) => setVals({ ...vals, [m]: (e.currentTarget as HTMLInputElement).value })}
                />
                <span class="field__unit">{unitLabel(m, units)}</span>
              </span>
              {bad ? <span class="field__err">Enter a number above 0</span> : null}
            </label>
          );
        })}
      </div>
      <div class="bsheet__actions">
        <button type="button" class="pg-btn pg-btn--quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" class="pg-btn" disabled={!any || anyBad || busy}>Save</button>
      </div>
    </form>
  );
}
