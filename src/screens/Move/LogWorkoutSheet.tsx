import { useEffect, useState } from 'preact/hooks';
import type { Workout } from 'src/core/types';
import { microcopy } from 'src/content/microcopy';
import { Button } from 'src/ui/Button';
import { ChipGroup } from 'src/ui/Chip';
import { Sheet } from 'src/ui/Sheet';
import { Stepper } from 'src/ui/Stepper';
import { Field } from 'src/ui/kit';
import { WORKOUT_TYPES, typeLabel } from './helpers';

export interface WorkoutDraft {
  id?: string;
  date?: string;
  type: Workout['type'];
  routineId: string | null;
  minutes: number;
  effort: Workout['effort'];
  note: string;
}

const MINUTE_CHIPS = [10, 20, 30, 45, 60];

export function LogWorkoutSheet({ open, draft, editing, onClose, onSave, onDelete }: {
  open: boolean;
  draft: WorkoutDraft;
  editing: boolean;
  onClose: () => void;
  onSave: (d: WorkoutDraft) => void;
  onDelete?: () => void;
}) {
  const [d, setD] = useState<WorkoutDraft>(draft);
  useEffect(() => { if (open) setD(draft); }, [open, draft]);
  const m = microcopy.move;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={editing ? 'Edit workout' : m.logWorkout}
      footer={
        <>
          {editing && onDelete ? <Button variant="danger" onClick={onDelete}>Remove</Button> : null}
          <Button variant="primary" onClick={() => onSave(d)}>{microcopy.today.sheet.save}</Button>
        </>
      }
    >
      <Field label={m.type}>
        <ChipGroup label={m.type} value={d.type} onChange={(type) => setD({ ...d, type })} options={WORKOUT_TYPES.map((t) => ({ value: t, label: typeLabel(t) }))} />
      </Field>

      <Field label={m.minutes}>
        <ChipGroup label={m.minutes} value={d.minutes} onChange={(minutes) => setD({ ...d, minutes })} options={MINUTE_CHIPS.map((n) => ({ value: n, label: String(n) }))} />
        <div class="log-stepper"><Stepper label="Minutes" value={d.minutes} min={1} max={240} step={5} format={(n) => `${n} min`} onChange={(minutes) => setD({ ...d, minutes })} /></div>
      </Field>

      <Field label={m.effortLabel}>
        <ChipGroup
          label={m.effortLabel}
          value={d.effort}
          onChange={(e) => setD({ ...d, effort: d.effort === e ? null : e })}
          options={m.effort.map((w, i) => ({ value: (i + 1) as 1 | 2 | 3 | 4 | 5, label: w }))}
        />
      </Field>

      <Field label={m.note} id="w-note">
        <textarea id="w-note" class="input input--area" rows={2} maxLength={400} value={d.note} onInput={(e) => setD({ ...d, note: (e.target as HTMLTextAreaElement).value })} placeholder="Anything worth remembering" />
      </Field>
    </Sheet>
  );
}
