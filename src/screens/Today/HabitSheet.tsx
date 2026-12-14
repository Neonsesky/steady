import { useRef, useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { levelFor } from 'src/core/score';
import { fmtDuration, fmtLitres, fmtNumber } from 'src/core/dates';
import type { Habit, Level } from 'src/core/types';
import { Button } from 'src/ui/Button';
import { Chip } from 'src/ui/Chip';
import { Segmented } from 'src/ui/Segmented';
import { Sheet } from 'src/ui/Sheet';
import { Stepper } from 'src/ui/Stepper';
import { fill, todayCopy } from './copy';
import { fmtValue } from './model';

const t = microcopy.today.sheet;

export interface HabitSheetProps {
  habit: Habit | null;
  value: number;
  level: Level;
  onClose: () => void;
  onSave: (habit: Habit, value: number, level: Level) => void;
}

/** Largest value one day can take. Water 10 L, steps 200,000, minutes 600, pages 2,000. */
export function capFor(h: Habit): number {
  if (h.kind === 'check') return 1;
  if (h.kind === 'volume') return 10000;
  if (h.id === 'sleep') return 14 * 60;
  if (h.kind === 'duration') return 600;
  if (h.unit === 'steps') return 200000;
  if (h.unit === 'pages') return 2000;
  return 1000;
}

const STEP_CHIPS = [2000, 5000, 8000, 10000];
const SLEEP_HOURS = [5, 6, 7, 8, 9];

/** Sheet body is keyed on the habit so each opening starts from what was logged. */
function Body({ habit: h, value: v0, level: l0, onSave }: HabitSheetProps & { habit: Habit }) {
  const [value, setValue] = useState(v0);
  const [level, setLevel] = useState<Level>(l0);

  const pick = (lv: Level) => {
    setLevel(lv);
    if (lv === 'none') setValue(0);
    else setValue(lv === 'full' ? h.fullTarget : h.minTarget);
  };
  const set = (v: number) => {
    const next = Math.min(cap, Math.max(0, v));
    setValue(next);
    setLevel(h.kind === 'check' ? (next > 0 ? 'full' : 'none') : levelFor(h, next));
  };

  const cap = capFor(h);
  const hint = level === 'full' ? `${t.full}: ${h.fullLabel}` : `${t.min}: ${h.minLabel}`;

  let controls = null;
  if (h.kind === 'volume') {
    controls = (
      <>
        <div class="hs__chips">
          <Chip action onClick={() => set(value + 250)}>+250 ml</Chip>
          <Chip action onClick={() => set(value + 500)}>+500 ml</Chip>
        </div>
        <Stepper label={h.name} value={value} step={250} max={cap} onChange={set} format={fmtLitres} />
      </>
    );
  } else if (h.id === 'sleep') {
    controls = (
      <>
        <div class="hs__chips">
          {SLEEP_HOURS.map((hr) => (
            <Chip key={hr} selected={value === hr * 60} onClick={() => set(hr * 60)}>{fmtDuration(hr * 60)}</Chip>
          ))}
        </div>
        <Stepper label={h.name} value={value} step={30} max={cap} onChange={set} format={fmtDuration} />
      </>
    );
  } else if (h.kind === 'duration') {
    const mins = [...new Set([h.minTarget, 3, h.fullTarget, 10])].sort((a, b) => a - b);
    controls = (
      <>
        <div class="hs__chips">
          {mins.map((m) => (
            <Chip key={m} selected={value === m} onClick={() => set(m)}>{fmtDuration(m)}</Chip>
          ))}
        </div>
        <Stepper label={h.name} value={value} step={1} max={cap} onChange={set} format={fmtDuration} />
      </>
    );
  } else if (h.kind === 'count' && h.unit === 'steps') {
    controls = (
      <>
        <div class="hs__chips">
          {STEP_CHIPS.map((n) => (
            <Chip key={n} selected={value === n} onClick={() => set(n)}>{fmtNumber(n)}</Chip>
          ))}
        </div>
        <label class="hs__field">
          <span>{todayCopy.exactSteps}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={cap}
            value={value || ''}
            onInput={(e) => set(Number((e.currentTarget as HTMLInputElement).value) || 0)}
          />
        </label>
      </>
    );
  } else if (h.kind === 'count') {
    const picks = [...new Set([h.minTarget, 5, h.fullTarget, 20])].sort((a, b) => a - b);
    controls = (
      <>
        <div class="hs__chips">
          {picks.map((n) => (
            <Chip key={n} selected={value === n} onClick={() => set(n)}>{fmtValue(h, n)}</Chip>
          ))}
        </div>
        <Stepper label={h.name} value={value} step={1} max={cap} onChange={set} format={(n) => fmtValue(h, n)} />
      </>
    );
  }

  return (
    <>
      <Segmented
        label={h.name}
        value={level}
        onChange={pick}
        options={[
          { value: 'full', label: t.full },
          { value: 'min', label: t.min },
          { value: 'none', label: t.none },
        ]}
      />
      <p class="hs__hint" aria-live="polite">{hint || '\u00a0'}</p>
      {controls && (
        <div class="hs__controls">
          <span class="hs__label">{t.valueLabel}</span>
          {controls}
          {h.kind !== 'check' && value >= cap ? <p class="hs__note">{fill(todayCopy.capNote, { max: fmtValue(h, cap) })}</p> : null}
        </div>
      )}
      <div class="hs__save">
        <Button size="lg" block onClick={() => onSave(h, value, level)} data-autofocus>{t.save}</Button>
      </div>
    </>
  );
}

export function HabitSheet(props: HabitSheetProps) {
  const last = useRef<Habit | null>(props.habit);
  if (props.habit) last.current = props.habit;
  const h = props.habit ?? last.current;
  return (
    <Sheet open={!!props.habit} onClose={props.onClose} title={h?.name ?? ''} class="hs">
      {h && <Body key={h.id} {...props} habit={h} />}
    </Sheet>
  );
}
