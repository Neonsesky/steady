import { useState } from 'preact/hooks';
import { EmptyNote } from 'src/ui/EmptyState';
import type { Habit, HabitKind } from 'src/core/types';
import type { Store } from 'src/data/store';
import { microcopy } from 'src/content/microcopy';
import { Icon } from 'src/ui/icons';
import { Button } from 'src/ui/Button';
import { ChipGroup } from 'src/ui/Chip';
import { Sheet } from 'src/ui/Sheet';
import { Field, Switch } from 'src/ui/kit';

const s = microcopy.settings;
const KINDS: { value: HabitKind; label: string }[] = [
  { value: 'check', label: 'Done or not' },
  { value: 'count', label: 'A count' },
  { value: 'duration', label: 'Minutes' },
  { value: 'volume', label: 'Millilitres' },
];
const KIND_ICON: Record<HabitKind, string> = { check: 'check', count: 'footprints', duration: 'timer', volume: 'drop' };
const KIND_UNIT: Record<HabitKind, string> = { check: '', count: '', duration: 'min', volume: 'ml' };

function blank(order: number): Habit {
  return {
    id: '', name: '', icon: 'leaf', kind: 'check', unit: '', fullTarget: 1, minTarget: 1, fullLabel: '', minLabel: '',
    order, archived: false, gentleKeep: false, updated_at: '', deleted: false,
  };
}

const num = (v: string, fallback: number) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : fallback; };

function HabitSheet({ habit, isNew, onClose, onSave, onArchive }: { habit: Habit; isNew: boolean; onClose: () => void; onSave: (h: Habit) => void; onArchive?: () => void }) {
  const [h, setH] = useState<Habit>(habit);
  const check = h.kind === 'check';
  const valid = h.name.trim().length > 0 && h.minTarget <= h.fullTarget;
  const setKind = (kind: HabitKind) => setH({ ...h, kind, unit: kind === 'count' ? h.unit : KIND_UNIT[kind], icon: KIND_ICON[kind], fullTarget: kind === 'check' ? 1 : h.fullTarget > 1 ? h.fullTarget : 10, minTarget: kind === 'check' ? 1 : h.minTarget > 1 ? h.minTarget : 1 });

  return (
    <Sheet
      open
      onClose={onClose}
      title={isNew ? s.addHabit : 'Edit habit'}
      footer={
        <>
          {onArchive ? <Button variant="secondary" onClick={onArchive}>{s.archive}</Button> : null}
          <Button variant="primary" disabled={!valid} onClick={() => onSave({ ...h, name: h.name.trim(), unit: h.unit.trim(), fullLabel: h.fullLabel.trim(), minLabel: h.minLabel.trim() })}>{microcopy.today.sheet.save}</Button>
        </>
      }
    >
      <Field label="Name" id="h-name">
        <input id="h-name" class="input" data-autofocus maxLength={40} value={h.name} aria-describedby="h-name-n" onInput={(e) => setH({ ...h, name: (e.target as HTMLInputElement).value })} />
        <span class="h-count num" id="h-name-n">{h.name.length}/40</span>
      </Field>

      {isNew ? (
        <Field label="Kind">
          <ChipGroup label="Kind" value={h.kind} options={KINDS} onChange={setKind} />
        </Field>
      ) : null}

      {isNew && h.kind === 'count' ? (
        <Field label="Unit" id="h-unit" hint="For example pages, reps or glasses.">
          <input id="h-unit" class="input" maxLength={14} value={h.unit} onInput={(e) => setH({ ...h, unit: (e.target as HTMLInputElement).value })} />
        </Field>
      ) : null}

      {!check ? (
        <div class="two-col">
          <Field label={`Full target${h.unit ? ` (${h.unit})` : ''}`} id="h-full">
            <input id="h-full" class="input" inputMode="numeric" value={String(h.fullTarget)} onInput={(e) => setH({ ...h, fullTarget: num((e.target as HTMLInputElement).value, h.fullTarget) })} />
          </Field>
          <Field label={`Minimum${h.unit ? ` (${h.unit})` : ''}`} id="h-min" hint={h.minTarget > h.fullTarget ? 'The minimum has to be at or below the full target.' : undefined}>
            <input id="h-min" class="input" inputMode="numeric" value={String(h.minTarget)} onInput={(e) => setH({ ...h, minTarget: num((e.target as HTMLInputElement).value, h.minTarget) })} />
          </Field>
        </div>
      ) : null}

      <Field label="Full label" id="h-fl" hint="What a full day looks like.">
        <input id="h-fl" class="input" maxLength={60} value={h.fullLabel} onInput={(e) => setH({ ...h, fullLabel: (e.target as HTMLInputElement).value })} />
      </Field>
      <Field label="Minimum label" id="h-ml" hint="The smallest version that still counts.">
        <input id="h-ml" class="input" maxLength={60} value={h.minLabel} onInput={(e) => setH({ ...h, minLabel: (e.target as HTMLInputElement).value })} />
      </Field>

      <div class="switch-row">
        <div class="switch-text">
          <p class="row-title">{s.gentleKeep}</p>
          <p class="meta">{s.gentleKeepHelp}</p>
        </div>
        <Switch label={s.gentleKeep} checked={h.gentleKeep} onChange={(gentleKeep) => setH({ ...h, gentleKeep })} />
      </div>
    </Sheet>
  );
}

export function HabitsEditor({ store }: { store: Store }) {
  const all = store.habits.value.filter((h) => !h.deleted).sort((a, b) => a.order - b.order);
  const active = all.filter((h) => !h.archived);
  const archived = all.filter((h) => h.archived);
  const [edit, setEdit] = useState<{ habit: Habit; isNew: boolean } | null>(null);

  const move = async (h: Habit, dir: -1 | 1) => {
    const i = active.findIndex((x) => x.id === h.id);
    const other = active[i + dir];
    if (!other) return;
    await store.saveHabit({ ...other, order: h.order });
    await store.saveHabit({ ...h, order: other.order });
  };

  const save = async (h: Habit) => {
    if (edit?.isNew) {
      const slug = h.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'habit';
      let id = slug;
      while (all.some((x) => x.id === id)) id = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
      await store.saveHabit({ ...h, id, order: Math.max(-1, ...all.map((x) => x.order)) + 1 });
    } else {
      await store.saveHabit(h);
    }
    setEdit(null);
  };

  return (
    <div class="habits-ed">
      {active.length === 0 ? <EmptyNote>{microcopy.empty.habits}</EmptyNote> : null}
      <ul class="hrows">
        {active.map((h, i) => (
          <li key={h.id} class="hrow">
            <button type="button" class="hrow-main" onClick={() => setEdit({ habit: h, isNew: false })}>
              <span class="hrow-ic"><Icon name={h.icon} size={20} /></span>
              <span class="hrow-text">
                <span class="row-title">{h.name}</span>
                <span class="meta">{h.fullLabel}{h.minLabel ? ` · min: ${h.minLabel}` : ''}</span>
              </span>
            </button>
            <div class="hrow-tools">
              <button type="button" class="icon-btn" aria-label={`Move ${h.name} up`} disabled={i === 0} onClick={() => void move(h, -1)}><span class="rot-up"><Icon name="chevron-down" size={20} /></span></button>
              <button type="button" class="icon-btn" aria-label={`Move ${h.name} down`} disabled={i === active.length - 1} onClick={() => void move(h, 1)}><Icon name="chevron-down" size={20} /></button>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="secondary" icon="plus" onClick={() => setEdit({ habit: blank(all.length), isNew: true })}>{s.addHabit}</Button>

      {archived.length ? (
        <div class="archived">
          <h3 class="sub-h">Archived</h3>
          <ul class="hrows">
            {archived.map((h) => (
              <li key={h.id} class="hrow is-archived">
                <span class="hrow-main static">
                  <span class="hrow-ic"><Icon name={h.icon} size={20} /></span>
                  <span class="hrow-text"><span class="row-title">{h.name}</span></span>
                </span>
                <Button variant="ghost" onClick={() => void store.saveHabit({ ...h, archived: false })}>{s.restore}</Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {edit ? (
        <HabitSheet
          habit={edit.habit}
          isNew={edit.isNew}
          onClose={() => setEdit(null)}
          onSave={(h) => void save(h)}
          onArchive={edit.isNew ? undefined : async () => { await store.saveHabit({ ...edit.habit, archived: true }); setEdit(null); }}
        />
      ) : null}
    </div>
  );
}
