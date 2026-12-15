import { useEffect, useRef, useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { letters as bundled } from 'src/content/letters';
import { BRAND } from 'src/brand';
import { fmtLong } from 'src/core/dates';
import type { Habit, Level } from 'src/core/types';
import { store } from 'src/app/store';
import { undoAction } from 'src/app/undo';
import { href } from 'src/app/router';
import { LevelPlant } from 'src/ui/art';
import { Button } from 'src/ui/Button';
import { EmptyState } from 'src/ui/EmptyState';
import { haptic } from 'src/ui/haptics';
import { showToast } from 'src/ui/Toast';
import { FocusCard, GentleCard, LetterCard, NoteCard, PromptCard } from './Cards';
import { HabitRow } from './HabitRow';
import { InstallCard } from './InstallCard';
import { HabitSheet } from './HabitSheet';
import { Hero } from './Hero';
import { LetterSheet } from './LetterSheet';
import { Strip, type StripSpecimens } from './Strip';
import { PressedToday } from './Pressed';
import { useSpecimens } from 'src/screens/Journey/useSpecimens';
import { fill, todayCopy } from './copy';
import { levelOf, readToday } from './model';
import { markSeen, pendingLetter } from './letters';
import './today.css';

const t = microcopy;

/** Message under the ring: what happened today, else a gentle line about the days before it. */
function messageFor(m: ReturnType<typeof readToday>, justDone: boolean): string {
  const s = m.score;
  if (!s) return '';
  if (s.state === 'full' || s.state === 'steady' || s.state === 'gentle') {
    if (s.state === 'full') return fill(t.today.allDone, { total: s.total });
    return t.today.steadyDone;
  }
  if (justDone) return '';
  if (s.comeback) return t.comeback.body;
  if (m.graceYesterday) return t.toast.graceUsed;
  if (s.done + s.min === 0) {
    if (m.missedRun >= 3) return t.missed.longer;
    if (m.missedRun === 2) return t.missed.couple;
    if (m.missedRun === 1) return t.missed.yesterday;
  }
  return '';
}

function FinishedView({ onLetter }: { onLetter: () => void }) {
  const p = store.progress.value;
  const f = t.finished;
  const hasLetter = store.letters.value.some((l) => l.kind === 'finished');
  return (
    <section class="finished">
      <LevelPlant level={p.level} size={180} title={p.levelName} />
      <h1 class="finished__title">{f.title}</h1>
      <p class="finished__body">{f.body}</p>
      <div class="finished__actions">
        {hasLetter && <Button size="lg" block onClick={onLetter}>{f.letter}</Button>}
        <Button size="lg" block variant="secondary" href={href('journey')}>{f.archive}</Button>
      </div>
    </section>
  );
}

export default function Today() {
  const m = readToday();
  const settings = store.settings.value;
  const book = useSpecimens(store);
  const [openId, setOpenId] = useState<string | null>(null);
  const [letterId, setLetterId] = useState<string | null>(null);
  const [justDone, setJustDone] = useState(false);

  // Celebrate the moment today turns steady (never on first paint).
  const state = m.score?.state;
  const prevState = useRef(state);
  useEffect(() => {
    const was = prevState.current;
    prevState.current = state;
    const good = (s?: string) => s === 'steady' || s === 'full';
    if (was === undefined || good(was) || !good(state)) { if (!good(state)) setJustDone(false); return; }
    setJustDone(true);
    haptic.steady();
    showToast(state === 'full' ? t.toast.fullDay : t.toast.steadyDay, { duration: 3500 });
  }, [state]);

  if (m.phase === 'unset' || m.phase === 'before') {
    const when = settings.startDate ? fmtLong(settings.startDate) : '';
    return (
      <div class="today today--quiet">
        <EmptyState
          title={when ? fill(todayCopy.beforeTitle, { date: when }) : BRAND.name}
          body={todayCopy.beforeBody}
          action={<Button variant="secondary" href={href('settings')}>{t.today.settingsLabel}</Button>}
        />
      </div>
    );
  }

  const allLetters = store.letters.value.length ? store.letters.value : bundled;
  const finishedLetter = allLetters.find((l) => l.kind === 'finished') ?? null;
  const letter = letterId ? allLetters.find((l) => l.id === letterId) ?? null : null;
  const closeLetter = () => { if (letterId) markSeen(letterId); setLetterId(null); };

  if (m.phase === 'finished') {
    return (
      <div class="today today--quiet">
        <FinishedView onLetter={() => finishedLetter && setLetterId(finishedLetter.id)} />
        <LetterSheet letter={letter} onClose={closeLetter} />
      </div>
    );
  }

  const p = store.progress.value;
  const date = m.date;
  const score = m.score!;
  const comebacks = p.days.filter((d) => d.comeback).length;
  const lastComeback = [...p.days].reverse().find((d) => d.comeback);
  const comebackRecent = !!lastComeback && m.dayIndex - lastComeback.dayIndex <= 1;
  const pending = pendingLetter(allLetters, m.dayIndex, comebacks, comebackRecent);
  const note = store.unreadNotes.value[0] ?? null;
  const open = openId ? m.habits.find((h) => h.id === openId) ?? null : null;

  const toggle = (h: Habit) => {
    const cur = levelOf(m, h);
    haptic.tick();
    if (cur === 'full') {
      void store.logHabit(date, h.id, 0, 'none');
      showToast(fill(t.toast.cleared, { habit: h.name }), { action: undoAction() });
    } else {
      void store.logHabit(date, h.id, h.fullTarget, 'full');
      showToast(fill(t.toast.logged, { habit: h.name }), { action: undoAction() });
    }
  };

  const save = (h: Habit, value: number, level: Level) => {
    setOpenId(null);
    haptic.tick();
    void store.logHabit(date, h.id, value, level);
    const msg = level === 'none' ? t.toast.cleared : level === 'min' ? t.toast.loggedMin : t.toast.logged;
    showToast(fill(msg, { habit: h.name }), { action: undoAction() });
  };

  const setGentle = (on: boolean) => {
    haptic.tick();
    void store.setGentle(date, on, on ? 'low' : '');
    showToast(on ? t.toast.gentleOn : t.toast.gentleOff, { action: undoAction() });
  };

  const stripSpecimens: StripSpecimens = {
    idFor: (n) => book.collection.byDay.get(n)?.find((x) => !x.waited)?.id,
    rareToday: (() => {
      const first = book.collection.byDay.get(m.dayIndex)?.[0];
      const spec = first ? book.byId.get(first.id) : undefined;
      return spec && spec.rarity === 'very-rare' ? spec.name : undefined;
    })(),
  };

  const todays = book.collection.byDay.get(m.dayIndex)?.[0];
  const todaySpec = todays ? book.byId.get(todays.id) : undefined;
  const leaves = m.habits.map((h) => ({ level: levelOf(m, h), label: h.name }));

  return (
    <div class="today">
      <div class="today__hero">
        <Hero
          dayIndex={m.dayIndex}
          chapterName={m.chapterName}
          leaves={leaves}
          done={score.done}
          total={score.total}
          xp={score.xp}
          progress={p}
          message={messageFor(m, justDone)}
        />
        <Strip days={p.days} dayIndex={m.dayIndex} pressToday={justDone} specimens={stripSpecimens} />
        {todaySpec && <PressedToday spec={todaySpec} day={m.dayIndex} fresh={justDone} />}
      </div>

      <div class="today__list">
        <section aria-labelledby="habits-t">
          <h2 class="section-title" id="habits-t">{todayCopy.habitsTitle}</h2>
          <ul class="habits">
            {m.habits.map((h) => (
              <HabitRow
                key={h.id}
                habit={h}
                log={m.logs.get(h.id)}
                level={levelOf(m, h)}
                auto={m.recovery && h.id === 'move'}
                onToggle={() => toggle(h)}
                onOpen={() => setOpenId(h.id)}
              />
            ))}
          </ul>
        </section>

        <GentleCard
          on={m.gentle}
          reason={m.gentleReason}
          onToggle={setGentle}
          onReason={(r) => void store.setGentle(date, true, r)}
        />

        <InstallCard dayIndex={m.dayIndex} force={new URLSearchParams(location.search).get('install') === '1'} />
        {note && <NoteCard note={note} onDismiss={() => void store.dismissNote(note.id)} />}
        {pending && <LetterCard letter={pending} onOpen={() => setLetterId(pending.id)} onDismiss={() => markSeen(pending.id)} />}
        <FocusCard
          settings={settings}
          dayIndex={m.dayIndex}
          done={store.todayDay.value?.focusDone ?? false}
          onToggle={() => void store.setFocusDone(date, !(store.todayDay.value?.focusDone ?? false))}
        />
        {!store.journal.value.some((j) => j.date === date && !j.deleted && j.answer.trim()) && <PromptCard dayIndex={m.dayIndex} />}
      </div>

      <HabitSheet
        habit={open}
        value={open ? m.logs.get(open.id)?.value ?? 0 : 0}
        level={open ? levelOf(m, open) : 'none'}
        onClose={() => setOpenId(null)}
        onSave={save}
      />
      <LetterSheet letter={letter} onClose={closeLetter} />
    </div>
  );
}
