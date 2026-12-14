import { useMemo, useState } from 'preact/hooks';
import { EmptyNote } from 'src/ui/EmptyState';
import { RankedBars } from 'src/ui/charts';
import { microcopy } from 'src/content/microcopy';
import { bestAndWeakest, habitConsistency, periodCompletion, totals } from 'src/core/analytics';
import { addDays, datesBetween, fmtNumber } from 'src/core/dates';
import type { Store } from 'src/data/store';
import { Segmented } from 'src/ui/Segmented';
import { Sheet } from 'src/ui/Sheet';
import { showToast } from 'src/ui/Toast';
import { toastUndo } from 'src/app/undo';
import { Headline } from './Headline';
import { MainChart } from './MainChart';
import { Totals } from './Totals';
import { BodySection } from './BodySection';
import { BodySheet } from './BodySheet';
import { PhotosSection } from './PhotosSection';
import { WeekBanner, WeekReview, type ReviewData } from './WeekReview';
import { periodRange, type Period } from './useRange';
import './progress.css';

const P = microcopy.progress;

export function Progress({ store }: { store: Store }) {
  const [period, setPeriod] = useState<Period>('week');
  const [sheet, setSheet] = useState<'body' | 'review' | null>(null);

  const prog = store.progress.value;
  const settings = store.settings.value;
  const today = store.today.value;
  const range = periodRange(period, today, settings.startDate, settings.weekStartsOn);
  const scores = prog.days;

  const completion = periodCompletion(scores, range, period !== 'all');
  const rows = useMemo(
    () => habitConsistency({ habits: store.habits.value, logs: store.logs.value, days: store.days.value, scores, range, workouts: store.workouts.value }).sort((a, b) => b.pct - a.pct),
    [store.habits.value, store.logs.value, store.days.value, store.workouts.value, scores, range.start, range.end],
  );
  const tot = totals({ logs: store.logs.value, workouts: store.workouts.value, journal: store.journal.value, range });

  // Every 7th day closes a week. Offer its review on that day and keep it open until the next one.
  const week = Math.floor(prog.dayIndex / 7);
  const reviewOn = !prog.finished && week >= 1 && prog.dayIndex <= 75;
  const review = useMemo<ReviewData | null>(() => {
    if (!reviewOn || !settings.startDate) return null;
    const r = { start: addDays(settings.startDate, (week - 1) * 7), end: addDays(settings.startDate, week * 7 - 1) };
    const habits = habitConsistency({ habits: store.habits.value, logs: store.logs.value, days: store.days.value, scores, range: r, workouts: store.workouts.value });
    const { best, weakest } = bestAndWeakest(habits);
    const inWeek = scores.filter((s) => s.date >= r.start && s.date <= r.end);
    return {
      week, completion: periodCompletion(scores, r, true),
      steady: inWeek.filter((s) => s.state === 'full' || s.state === 'steady').length,
      best, nudge: weakest, spare: prog.grace,
    };
  }, [reviewOn, week, scores, store.habits.value, store.logs.value, store.days.value, store.workouts.value]);
  const pickedFor = settings.weeklyFocus[week + 1];

  const empty = prog.dayIndex < 1 || datesBetween(range.start, range.end).every((d) => !scores.some((s) => s.date === d && s.state !== 'future'));

  return (
    <div class="screen progress">
      <header class="screen__head">
        <h1>{P.title}</h1>
      </header>

      {review ? <WeekBanner week={week} picked={!!pickedFor} onOpen={() => setSheet('review')} /> : null}

      <div class="pg-seg">
        <Segmented<Period>
          label="Period"
          value={period}
          onChange={setPeriod}
          options={[{ value: 'week', label: P.week }, { value: 'month', label: P.month }, { value: 'all', label: P.all }]}
        />
      </div>

      <div class="pg-grid">
        <section class="pg-sec pg-main" aria-label={P.completion}>
          <Headline c={completion} period={period} />
          {empty ? null : <MainChart scores={scores} range={range} period={period} today={today} />}
        </section>

        <section class="pg-sec" aria-labelledby="habits-h">
          <h2 id="habits-h">{P.habitsTitle}</h2>
          <p class="pg-sec__help">{P.habitsHelp}</p>
          {rows.length === 0 || empty ? (
            <EmptyNote>{microcopy.empty.progress}</EmptyNote>
          ) : (
            <RankedBars
              label={P.habitsTitle}
              items={rows.map((r) => ({ id: r.habitId, name: r.name, pct: r.pct, detail: `${fmtNumber(r.daysLogged)} of ${fmtNumber(r.daysCounted)} days` }))}
            />
          )}
        </section>
      </div>

      <section class="pg-sec" aria-labelledby="totals-h">
        <h2 id="totals-h">{P.totals}</h2>
        <Totals t={tot} />
      </section>

      <div class="pg-grid pg-grid--lower">
        <BodySection body={store.body.value} units={settings.units} today={today} onAdd={() => setSheet('body')} />
        <PhotosSection today={today} onNote={(m) => showToast(m)} />
      </div>

      <Sheet open={sheet === 'body'} onClose={() => setSheet(null)} title={P.addMeasurement}>
        {sheet === 'body' ? (
          <BodySheet
            today={today}
            units={settings.units}
            existing={store.body.value.find((b) => !b.deleted && b.date === today)}
            onCancel={() => setSheet(null)}
            onSave={async (e) => {
              await store.saveBody(e);
              setSheet(null);
              toastUndo(microcopy.toast.bodySaved);
            }}
          />
        ) : null}
      </Sheet>

      <Sheet open={sheet === 'review' && !!review} onClose={() => setSheet(null)} title={review ? microcopy.weekReview.title.replace('{n}', String(review.week)) : 'Week review'}>
        {sheet === 'review' && review ? (
          <WeekReview
            data={review}
            progress={prog}
            current={pickedFor}
            onSave={async (id) => {
              const next = { ...settings.weeklyFocus };
              if (id) next[week + 1] = id; else delete next[week + 1];
              await store.updateSettings({ weeklyFocus: next });
              setSheet(null);
              showToast(microcopy.toast.settingsSaved);
            }}
          />
        ) : null}
      </Sheet>
    </div>
  );
}
