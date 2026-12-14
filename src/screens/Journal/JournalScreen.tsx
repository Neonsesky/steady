import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { EmptyNote } from 'src/ui/EmptyState';
import { chapterOf } from 'src/core/levels';
import { dayIndexFor, fmtLong, fmtShort } from 'src/core/dates';
import type { Day, JournalEntry } from 'src/core/types';
import type { Store } from 'src/data/store';
import { chapters } from 'src/content/chapters';
import { microcopy } from 'src/content/microcopy';
import { prompts, type JournalPrompt } from 'src/content/prompts';
import { Icon } from 'src/ui/icons';
import { Button } from 'src/ui/Button';
import { ChipGroup } from 'src/ui/Chip';
import { Segmented } from 'src/ui/Segmented';
import { Sheet } from 'src/ui/Sheet';
import { ScreenHead, useDebouncedCallback } from 'src/ui/kit';
import './journal.css';

const j = microcopy.journal;
type Gratitude = [string, string, string];
type Scale = 1 | 2 | 3 | 4 | 5;
const SCALE: Scale[] = [1, 2, 3, 4, 5];
const scaleOptions = SCALE.map((n) => ({ value: n, label: j.moodScale[n - 1] }));

const promptById = (id: string) => prompts.find((p) => p.id === id);
const empty = (e: { answer: string; gratitude: Gratitude }) => !e.answer.trim() && e.gratitude.every((g) => !g.trim());

/** Answer + three gratitude lines with debounced autosave and a quiet "Saved" mark. */
function Composer({ store, date, promptId }: { store: Store; date: string; promptId: string }) {
  const existing = store.journal.value.find((e) => e.date === date && !e.deleted);
  const [answer, setAnswer] = useState(existing?.answer ?? '');
  const [grat, setGrat] = useState<Gratitude>(existing?.gratitude ?? ['', '', '']);
  const [saved, setSaved] = useState(false);
  const latest = useRef({ answer, grat, promptId });
  latest.current = { answer, grat, promptId };
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const save = async () => {
    const { answer: a, grat: g, promptId: p } = latest.current;
    const prev = store.journal.value.find((e) => e.date === date && !e.deleted);
    if (empty({ answer: a, gratitude: g }) && !prev) return;
    if (prev && prev.answer === a && prev.promptId === p && prev.gratitude.every((x, i) => x === g[i])) return;
    await store.saveJournal({ date, promptId: p, answer: a, gratitude: g });
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 2200);
  };
  const debounced = useDebouncedCallback(() => void save(), 700);

  // Switching prompts keeps the text but re-files the entry.
  useEffect(() => { if (existing && existing.promptId !== promptId) debounced.call(); }, [promptId]);
  useEffect(() => {
    const flush = () => { debounced.cancel(); void save(); };
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); flush(); clearTimeout(savedTimer.current); };
  }, []);

  const mood = store.days.value.find((d) => d.date === date && !d.deleted)?.mood ?? null;
  const energy = store.days.value.find((d) => d.date === date && !d.deleted)?.energy ?? null;

  return (
    <div class="composer">
      <div class="field-block">
        <label class="j-label" for="j-answer">Your answer</label>
        <textarea
          id="j-answer"
          class="input input--area j-answer"
          rows={6}
          value={answer}
          placeholder={j.answerPlaceholder}
          onInput={(e) => { setAnswer((e.target as HTMLTextAreaElement).value); debounced.call(); }}
          onBlur={() => { debounced.cancel(); void save(); }}
        />
        <p class={`j-saved${saved ? ' is-on' : ''}`} role="status" aria-live="polite">{saved ? <><Icon name="check" size={14} /> {j.saved}</> : ''}</p>
      </div>

      <fieldset class="field-block j-grat">
        <legend class="j-label">{j.gratitudeLabel}</legend>
        {[0, 1, 2].map((i) => (
          <div class="grat-row" key={i}>
            <span class="grat-n num" aria-hidden="true">{i + 1}</span>
            <input
              class="input"
              type="text"
              maxLength={160}
              aria-label={`Good thing ${i + 1}`}
              placeholder={j.gratitudePlaceholders[i]}
              value={grat[i]}
              onInput={(e) => { const g = [...grat] as Gratitude; g[i] = (e.target as HTMLInputElement).value; setGrat(g); debounced.call(); }}
              onBlur={() => { debounced.cancel(); void save(); }}
            />
          </div>
        ))}
      </fieldset>

      <div class="field-block">
        <span class="j-label" id="mood-l">{j.mood}</span>
        <ChipGroup class="chips--scale" label={j.mood} value={mood} options={scaleOptions} onChange={(v) => void store.setMood(date, { mood: mood === v ? null : v })} />
      </div>
      <div class="field-block">
        <span class="j-label" id="energy-l">{j.energy}</span>
        <ChipGroup class="chips--scale" label={j.energy} value={energy} options={scaleOptions} onChange={(v) => void store.setMood(date, { energy: energy === v ? null : v })} />
      </div>
    </div>
  );
}

function entryChapter(e: JournalEntry, start: string | null) {
  const p = promptById(e.promptId);
  if (p) return p.chapter;
  return start ? chapterOf(dayIndexFor(start, e.date)) : 1;
}

function Detail({ store, entry, onClose }: { store: Store; entry: JournalEntry; onClose: () => void }) {
  const p = promptById(entry.promptId);
  const day: Day | undefined = store.days.value.find((d) => d.date === entry.date && !d.deleted);
  const [editing, setEditing] = useState(false);
  const [answer, setAnswer] = useState(entry.answer);
  const [grat, setGrat] = useState<Gratitude>(entry.gratitude);
  const lines = entry.gratitude.filter((g) => g.trim());
  return (
    <Sheet
      open
      onClose={onClose}
      title={fmtLong(entry.date)}
      footer={
        editing ? (
          <>
            <Button variant="secondary" onClick={() => { setEditing(false); setAnswer(entry.answer); setGrat(entry.gratitude); }}>Cancel</Button>
            <Button variant="primary" onClick={async () => { await store.saveJournal({ date: entry.date, promptId: entry.promptId, answer, gratitude: grat }); setEditing(false); }}>{microcopy.today.sheet.save}</Button>
          </>
        ) : (
          <Button variant="secondary" icon="edit" onClick={() => setEditing(true)}>Edit</Button>
        )
      }
    >
      {p ? <p class="detail-prompt">{p.text}</p> : null}
      {editing ? (
        <>
          <textarea class="input input--area j-answer" rows={7} aria-label="Your answer" value={answer} onInput={(e) => setAnswer((e.target as HTMLTextAreaElement).value)} />
          {[0, 1, 2].map((i) => (
            <input key={i} class="input" aria-label={`Good thing ${i + 1}`} placeholder={j.gratitudePlaceholders[i]} value={grat[i]} onInput={(e) => { const g = [...grat] as Gratitude; g[i] = (e.target as HTMLInputElement).value; setGrat(g); }} />
          ))}
        </>
      ) : (
        <>
          {entry.answer.trim() ? <p class="detail-answer">{entry.answer}</p> : <p class="meta">No written answer.</p>}
          {lines.length ? (
            <div>
              <h3 class="detail-h">{j.gratitudeLabel}</h3>
              <ol class="detail-grat">{lines.map((g, i) => <li key={i}>{g}</li>)}</ol>
            </div>
          ) : null}
          {day?.mood || day?.energy ? (
            <p class="meta">
              {day.mood ? `${j.mood}: ${j.moodScale[day.mood - 1]}` : ''}{day.mood && day.energy ? ' · ' : ''}{day.energy ? `${j.energy}: ${j.moodScale[day.energy - 1]}` : ''}
            </p>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

function Archive({ store }: { store: Store }) {
  const [q, setQ] = useState('');
  const [chapter, setChapter] = useState<number>(0);
  const [open, setOpen] = useState<string | null>(null);
  const start = store.settings.value.startDate;
  const all = store.journal.value.filter((e) => !e.deleted && (e.answer.trim() || e.gratitude.some((g) => g.trim())));
  const term = q.trim().toLowerCase();
  const rows = useMemo(
    () => all
      .filter((e) => !chapter || entryChapter(e, start) === chapter)
      .filter((e) => !term || [e.answer, ...e.gratitude, promptById(e.promptId)?.text ?? ''].join(' ').toLowerCase().includes(term))
      .sort((a, b) => b.date.localeCompare(a.date)),
    [all.length, store.journal.value, chapter, term, start],
  );
  const groups = chapters.map((c) => ({ c, items: rows.filter((e) => entryChapter(e, start) === c.n) })).filter((g) => g.items.length).reverse();
  const entry = open ? store.journal.value.find((e) => e.date === open && !e.deleted) : null;

  if (!all.length) return <EmptyNote>{microcopy.empty.journal}</EmptyNote>;
  return (
    <div class="archive">
      <div class="archive-tools">
        <label class="search">
          <Icon name="book" size={18} />
          <input class="search-in" type="search" placeholder={j.search} aria-label={j.search} value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
        </label>
        <ChipGroup
          class="chapter-filter"
          label="Filter by chapter"
          value={chapter}
          onChange={setChapter}
          options={[{ value: 0, label: j.filterAll }, ...chapters.map((c) => ({ value: c.n as number, label: c.name }))]}
        />
      </div>
      {groups.length === 0 ? (
        <EmptyNote>{microcopy.empty.journalSearch.replace('{q}', q.trim())}</EmptyNote>
      ) : (
        groups.map(({ c, items }) => (
          <section key={c.n} class="chapter-group" aria-label={`Chapter ${c.n}, ${c.name}`}>
            <h2 class="chapter-h">{c.name}<span class="meta"> · Chapter {c.n}</span></h2>
            <ul class="entry-list">
              {items.map((e) => {
                const p = promptById(e.promptId);
                const snippet = e.answer.trim() || e.gratitude.find((g) => g.trim()) || '';
                return (
                  <li key={e.date}>
                    <button type="button" class="entry-row" onClick={() => setOpen(e.date)}>
                      <span class="entry-date meta">{fmtShort(e.date)}</span>
                      <span class="entry-prompt">{p?.text ?? 'Free page'}</span>
                      <span class="entry-snip">{snippet}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
      {entry ? <Detail key={entry.date + entry.updated_at} store={store} entry={entry} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

export function JournalScreen({ store }: { store: Store }) {
  const today = store.today.value;
  const dayIndex = store.progress.value.dayIndex;
  const existing = store.journal.value.find((e) => e.date === today && !e.deleted);
  const base = prompts.find((p) => p.day === dayIndex) ?? prompts[0];
  const [promptId, setPromptId] = useState(existing?.promptId ?? base.id);
  const [view, setView] = useState<'today' | 'archive'>('today');
  const prompt: JournalPrompt = promptById(promptId) ?? base;

  /** Another prompt from the same chapter, never the one on screen. */
  const swap = () => {
    const pool = prompts.filter((p) => p.chapter === base.chapter && p.id !== prompt.id);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? base;
    setPromptId(pick.id);
  };

  return (
    <div class="screen journal">
      <ScreenHead title={j.title} sub={fmtLong(today)} />
      <Segmented
        label="Journal view"
        value={view}
        onChange={setView}
        options={[{ value: 'today', label: 'Today' }, { value: 'archive', label: j.archive }]}
      />
      <div class="journal-body">
        {view === 'today' ? (
          <>
            <section class="prompt" aria-label={j.promptLabel}>
              <p class="prompt-meta meta">{j.promptLabel} · Day {prompt.day}</p>
              <h2 class="prompt-text" key={prompt.id}>{prompt.text}</h2>
              <Button variant="ghost" onClick={swap}>{j.swapPrompt}</Button>
            </section>
            <Composer store={store} date={today} promptId={prompt.id} />
          </>
        ) : (
          <Archive store={store} />
        )}
      </div>
    </div>
  );
}
