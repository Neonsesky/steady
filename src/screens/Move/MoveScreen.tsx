import { useMemo, useState } from 'preact/hooks';
import { EmptyNote } from 'src/ui/EmptyState';
import { fmtLong, fmtShort } from 'src/core/dates';
import { planFor } from 'src/core/plan';
import type { Workout } from 'src/core/types';
import type { Store } from 'src/data/store';
import { guaSha } from 'src/content/guasha';
import { microcopy } from 'src/content/microcopy';
import { routines, type Routine } from 'src/content/routines';
import { Icon } from 'src/ui/icons';
import { Button } from 'src/ui/Button';
import { ChipGroup } from 'src/ui/Chip';
import { toastUndo } from 'src/app/undo';
import { ScreenHead } from 'src/ui/kit';
import { LogWorkoutSheet, type WorkoutDraft } from './LogWorkoutSheet';
import { Player, type PlayerSpec } from './Player';
import { effortWord, guaShaSteps, levelLabel, routineSteps, suggestRoutine, typeIcon, typeLabel } from './helpers';
import './move.css';

const m = microcopy.move;

type Playing = { kind: 'routine'; routine: Routine } | { kind: 'guasha'; mode: 'full' | 'min' } | null;

export function MoveScreen({ store }: { store: Store }) {
  const today = store.today.value;
  const settings = store.settings.value;
  const workouts = store.workouts.value;
  const gentle = store.todayDay.value?.gentle ?? false;
  const dayNumber = store.progress.value.dayIndex;

  const plan = useMemo(
    () => planFor({ date: today, trainingDays: settings.trainingDays, workouts, gentle }),
    [today, settings.trainingDays, workouts, gentle],
  );
  // With no training days set, or on day 1 before any workout, "recovery day" is the wrong message: offer a first session.
  const firstSession = !gentle && !workouts.some((w) => !w.deleted) && (plan.reason === 'no-schedule' || dayNumber <= 1);
  const recoveryNow = !firstSession && (plan.kind === 'recovery' || plan.suggestRecovery);
  const suggested = useMemo(
    () => firstSession
      ? routines.find((r) => r.level === 'beginner' && r.type === 'strength') ?? routines.find((r) => r.level === 'beginner') ?? null
      : suggestRoutine(plan.suggestRecovery ? 'stretch' : plan.type, recoveryNow ? 'recovery' : 'training', dayNumber),
    [plan, recoveryNow, dayNumber, firstSession],
  );

  const [filter, setFilter] = useState<Workout['type'] | 'all'>('all');
  const [playing, setPlaying] = useState<Playing>(null);
  const [sheet, setSheet] = useState<{ draft: WorkoutDraft; editing: boolean } | null>(null);

  const todaysWorkouts = workouts.filter((w) => !w.deleted && w.date === today);
  const recent = useMemo(
    () => workouts.filter((w) => !w.deleted).sort((a, b) => b.date.localeCompare(a.date) || b.updated_at.localeCompare(a.updated_at)).slice(0, 6),
    [workouts],
  );
  const guaToday = store.logs.value.find((l) => l.id === `${today}:guasha` && !l.deleted && l.level !== 'none');

  const types = useMemo(() => [...new Set(routines.map((r) => r.type))], []);
  const shown = routines.filter((r) => filter === 'all' || r.type === filter);

  const openLog = (r?: Routine, minutes?: number) =>
    setSheet({
      editing: false,
      draft: { type: r ? r.type : plan.type, routineId: r?.id ?? null, minutes: minutes ?? r?.minutes ?? 30, effort: null, note: '' },
    });

  async function saveWorkout(d: WorkoutDraft) {
    const date = d.date ?? today;
    if (!d.id) {
      const mv = store.habits.value.find((h) => h.id === 'move' && !h.archived && !h.deleted);
      const have = store.logs.value.find((l) => l.id === `${date}:move` && !l.deleted && l.level !== 'none');
      if (mv && !have) await store.logHabit(date, 'move', 1, d.minutes >= 15 ? 'full' : 'min');
    }
    await store.saveWorkout({ id: d.id ?? crypto.randomUUID(), date, type: d.type, routineId: d.routineId, minutes: d.minutes, effort: d.effort, note: d.note.trim() });
    setSheet(null);
    setPlaying(null);
    toastUndo(microcopy.toast.workoutSaved);
  }

  async function removeWorkout(d: WorkoutDraft) {
    if (!d.id) return;
    await store.saveWorkout({ id: d.id, date: d.date ?? today, type: d.type, routineId: d.routineId, minutes: d.minutes, effort: d.effort, note: d.note, deleted: true });
    setSheet(null);
    toastUndo(microcopy.toast.workoutRemoved);
  }

  async function finishGuaSha(mode: 'full' | 'min') {
    const h = store.habits.value.find((x) => x.id === 'guasha');
    setPlaying(null);
    if (!h) return;
    await store.logHabit(today, 'guasha', mode === 'full' ? h.fullTarget : h.minTarget, mode);
    toastUndo(mode === 'full' ? microcopy.toast.guaShaLogged : microcopy.toast.guaShaLoggedMin);
  }

  const spec: PlayerSpec | null = !playing
    ? null
    : playing.kind === 'routine'
      ? {
          title: playing.routine.name,
          subtitle: `${playing.routine.minutes} min · ${levelLabel(playing.routine.level)} · ${playing.routine.steps.length} steps`,
          steps: routineSteps(playing.routine),
          notes: [playing.routine.blurb, `You will need: ${playing.routine.equipment.charAt(0).toLowerCase()}${playing.routine.equipment.slice(1)}.`],
          doneLabel: 'Log this workout',
          doneTitle: m.done,
          doneBody: (s) => m.doneBody.replace('{minutes}', String(Math.max(1, Math.round(s / 60)))),
        }
      : {
          title: guaSha.title,
          subtitle: playing.mode === 'full' ? guaSha.fullLabel : guaSha.minLabel,
          steps: guaShaSteps(playing.mode),
          notes: [guaSha.prep],
          safety: { title: m.guaShaSafety, lines: guaSha.safety },
          doneLabel: playing.mode === 'full' ? 'Log gua sha' : 'Log the minimum',
          doneTitle: 'Stone down',
          doneBody: (s) => (s >= 270 ? 'The full five minutes. Skin first, always.' : 'One minute counts. That is the habit.'),
          earlyOption: playing.mode === 'full' ? { afterSec: 60, label: 'Log the 1 minute minimum' } : undefined,
        };

  const planReasonHelp = firstSession ? m.planFirstHelp :
    plan.reason === 'rest-suggested' ? m.planEasier : plan.kind === 'training' ? m.planTrainingHelp : m.planRecoveryHelp;
  const todayDone = todaysWorkouts[0];

  return (
    <div class="screen move">
      <ScreenHead title={m.title} sub={fmtLong(today)} />

      <div class="move-grid">
        <div class="move-col">
          <section class="card plan" aria-labelledby="plan-h">
            <div class="plan-top">
              <span class={`plan-badge${recoveryNow ? ' is-rec' : ''}`}><Icon name={typeIcon(plan.type)} size={22} /></span>
              <div class="plan-titles">
                <p class="meta" id="plan-h">{firstSession ? m.planFirstKicker : recoveryNow ? m.planRecovery : m.planTraining}</p>
                <h2 class="plan-title">{firstSession ? m.planFirst : plan.suggestRecovery ? 'Easy stretch' : plan.title}</h2>
              </div>
            </div>
            <p class="plan-help">{planReasonHelp}</p>

            {suggested ? (
              <div class="plan-routine">
                <div class="plan-routine-info">
                  <p class="plan-routine-name">{suggested.name}</p>
                  <p class="meta">{suggested.minutes} min · {levelLabel(suggested.level)}</p>
                </div>
                <Button variant="primary" icon="play" onClick={() => setPlaying({ kind: 'routine', routine: suggested })}>{m.start}</Button>
              </div>
            ) : null}

            <div class="plan-actions">
              <Button variant="ghost" icon="plus" onClick={() => openLog()}>Log your own</Button>
              {todayDone ? (
                <p class="plan-done"><Icon name="check" size={18} /> {typeLabel(todayDone.type)}, {todayDone.minutes} min logged</p>
              ) : null}
            </div>
          </section>

          <section class="card gua" aria-labelledby="gua-h">
            <div class="gua-top">
              <span class="plan-badge"><Icon name="guasha" size={22} /></span>
              <div class="plan-titles">
                <h2 class="card__title" id="gua-h">{guaSha.title}</h2>
                <p class="meta">{guaToday ? (guaToday.level === 'full' ? 'Done today, full routine' : 'Done today, minimum version') : 'Not yet today'}</p>
              </div>
              {guaToday ? <span class="gua-check"><Icon name="check" size={20} title="Done today" /></span> : null}
            </div>
            <div class="gua-actions">
              <Button variant="secondary" onClick={() => setPlaying({ kind: 'guasha', mode: 'full' })}>{m.guaShaFull}</Button>
              <Button variant="secondary" onClick={() => setPlaying({ kind: 'guasha', mode: 'min' })}>{m.guaShaMin}</Button>
            </div>
          </section>

          <section class="recent" aria-labelledby="recent-h">
            <h2 class="section-title" id="recent-h">Recent workouts</h2>
            {recent.length === 0 ? (
              <EmptyNote>{microcopy.empty.workouts}</EmptyNote>
            ) : (
              <ul class="recent-list">
                {recent.map((w) => {
                  const r = routines.find((x) => x.id === w.routineId);
                  return (
                    <li key={w.id}>
                      <button
                        type="button"
                        class="recent-row"
                        onClick={() => setSheet({ editing: true, draft: { id: w.id, date: w.date, type: w.type, routineId: w.routineId, minutes: w.minutes, effort: w.effort, note: w.note } })}
                      >
                        <span class="recent-ic"><Icon name={typeIcon(w.type)} size={20} /></span>
                        <span class="recent-main">
                          <span class="recent-name">{r?.name ?? typeLabel(w.type)}</span>
                          <span class="meta">{w.date === today ? 'Today' : fmtShort(w.date)}{w.effort ? ` · ${effortWord(w.effort)}` : ''}</span>
                        </span>
                        <span class="recent-min num">{w.minutes}<small> min</small></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section class="move-col library" aria-labelledby="lib-h">
          <h2 class="section-title" id="lib-h">{m.library}</h2>
          <ChipGroup
            class="lib-filter"
            label="Filter routines by type"
            value={filter}
            onChange={setFilter}
            options={[{ value: 'all' as const, label: 'All' }, ...types.map((t) => ({ value: t as Workout['type'], label: typeLabel(t) }))]}
          />
          <ul class="lib-list">
            {shown.map((r) => (
              <li key={r.id}>
                <button type="button" class="lib-card" onClick={() => setPlaying({ kind: 'routine', routine: r })}>
                  <span class="lib-ic"><Icon name={typeIcon(r.type)} size={22} /></span>
                  <span class="lib-main">
                    <span class="lib-name">{r.name}</span>
                    <span class="meta">{typeLabel(r.type)} · {levelLabel(r.level)}</span>
                  </span>
                  <span class="lib-min num">{r.minutes}<small> min</small></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {spec && playing ? (
        <Player
          spec={spec}
          onClose={() => setPlaying(null)}
          onFinish={(sec, early) => {
            if (playing.kind === 'guasha') void finishGuaSha(early ? 'min' : playing.mode);
            else { const r = playing.routine; setPlaying(null); openLog(r, Math.max(1, Math.round(sec / 60))); }
          }}
        />
      ) : null}

      <LogWorkoutSheet
        open={sheet !== null}
        draft={sheet?.draft ?? { type: plan.type, routineId: null, minutes: 30, effort: null, note: '' }}
        editing={sheet?.editing ?? false}
        onClose={() => setSheet(null)}
        onSave={(d) => void saveWorkout(d)}
        onDelete={sheet?.editing ? () => void removeWorkout(sheet.draft) : undefined}
      />
    </div>
  );
}
