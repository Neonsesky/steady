import { useState } from 'preact/hooks';
import { microcopy } from 'src/content/microcopy';
import { letters as bundled } from 'src/content/letters';
import { BRAND } from 'src/brand';
import { addDays, fmtLong, isValidISO, today } from 'src/core/dates';
import { cloneHabits } from 'src/core/defaults';
import type { Habit } from 'src/core/types';
import { testConnection, isScriptUrl } from 'src/data/connect';
import { store } from 'src/app/store';
import { redirect } from 'src/app/router';
import { Leaf } from 'src/ui/art';
import { Button } from 'src/ui/Button';
import { Chip } from 'src/ui/Chip';
import { Icon } from 'src/ui/icons';
import { Sheet } from 'src/ui/Sheet';
import { Stepper } from 'src/ui/Stepper';
import { fmtDuration, fmtLitres, fmtNumber } from 'src/core/dates';
import { LetterBody } from './LetterBody';
import './onboarding.css';

const o = microcopy.onboarding;
const STEPS = o.steps;
/** Monday first; values are 0=Sun like Settings.trainingDays. */
const WEEK: { label: string; value: number }[] = [
  { label: 'Mon', value: 1 }, { label: 'Tue', value: 2 }, { label: 'Wed', value: 3 }, { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 }, { label: 'Sat', value: 6 }, { label: 'Sun', value: 0 },
];

function targetFmt(h: Habit): (n: number) => string {
  if (h.kind === 'volume') return fmtLitres;
  if (h.kind === 'duration') return fmtDuration;
  return (n) => (h.unit === 'steps' ? `${fmtNumber(n)}` : `${fmtNumber(n)} ${h.unit}`);
}
const stepFor = (h: Habit) => (h.kind === 'volume' ? 250 : h.unit === 'steps' ? 500 : h.id === 'sleep' ? 30 : 1);

export default function Onboarding() {
  const s0 = store.settings.value;
  const [i, setI] = useState(0);
  const [name, setName] = useState(s0.name);
  const [startMode, setStartMode] = useState<'today' | 'pick'>('today');
  const [picked, setPicked] = useState(addDays(today(), 1));
  const [habits, setHabits] = useState<Habit[]>(() => {
    const cur = store.habits.value.filter((h) => !h.deleted);
    return (cur.length ? cur : cloneHabits()).slice().sort((a, b) => a.order - b.order);
  });
  const [days, setDays] = useState<number[]>(s0.trainingDays);
  const [why, setWhy] = useState(s0.why);
  const [connect, setConnect] = useState(false);
  const [url, setUrl] = useState(s0.syncUrl);
  const [key, setKey] = useState(s0.syncKey);
  const [status, setStatus] = useState<{ kind: 'idle' | 'busy' | 'ok' | 'bad'; msg: string }>({ kind: 'idle', msg: '' });
  const [busy, setBusy] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);

  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const startDate = startMode === 'today' ? today() : picked;
  const canNext = i === 0 ? name.trim().length > 0 && isValidISO(startDate) && startDate >= today() : true;
  const letter1 = bundled.find((l) => l.kind === 'milestone' && l.unlock_day === 1) ?? null;

  const toggleHabit = (id: string) => setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, archived: !h.archived } : h)));
  const retarget = (id: string, which: 'fullTarget' | 'minTarget', v: number) =>
    setHabits((hs) => hs.map((h) => (h.id === id ? { ...h, [which]: v } : h)));
  const toggleDay = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d].sort()));

  const test = async () => {
    setStatus({ kind: 'busy', msg: microcopy.sync.syncing });
    const r = await testConnection(url, key);
    setStatus(r.ok ? { kind: 'ok', msg: microcopy.sync.synced } : { kind: 'bad', msg: r.message });
  };

  const finish = async (withSync: boolean) => {
    if (busy) return;
    setBusy(true);
    const before = store.habits.value.filter((h) => !h.deleted);
    for (const h of habits) {
      const was = before.find((b) => b.id === h.id);
      if (!was || was.archived !== h.archived || was.fullTarget !== h.fullTarget || was.minTarget !== h.minTarget) await store.saveHabit(h);
    }
    await store.updateSettings({
      name: name.trim(),
      startDate: isValidISO(startDate) ? startDate : today(),
      trainingDays: days,
      why: why.trim(),
      ...(withSync && url.trim() && isScriptUrl(url) ? { syncUrl: url.trim(), syncKey: key.trim() } : {}),
    });
    setBusy(false);
    if (letter1) setLetterOpen(true);
    else void enter();
  };

  const enter = async () => {
    setLetterOpen(false);
    await store.updateSettings({ onboarded: true });
    redirect('today');
  };

  const next = () => (last ? void finish(connect) : setI(i + 1));
  const skip = () => void finish(false);

  return (
    <div class="ob">
      <div class="ob__bar">
        {i > 0 ? (
          <button type="button" class="ob__back" onClick={() => setI(i - 1)} aria-label={o.back}>
            <Icon name="chevron-left" size={22} />
            <span>{o.back}</span>
          </button>
        ) : <span />}
        {i >= 2 && !last ? <button type="button" class="ob__skip" onClick={skip}>{o.skip}</button> : <span />}
      </div>

      <ol class="ob__progress" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
        {STEPS.map((_, n) => (
          <li key={n} class={n === i ? 'is-now' : ''}>
            <Leaf state={n < i ? 'steady' : n === i ? 'partial' : 'future'} fill={n === i ? 0.5 : undefined} size={22} day={n + 2} />
          </li>
        ))}
      </ol>

      <section class="ob__step" key={i} aria-labelledby="ob-t">
        <h1 class="ob__title" id="ob-t" tabIndex={-1} ref={(el) => { if (el && i > 0) el.focus({ preventScroll: true }); }}>{step.title}</h1>
        <p class="ob__body">{step.body}</p>

        {i === 0 && (
          <div class="ob__fields">
            <label class="field">
              <span class="field__label">{(step as typeof STEPS[0]).nameLabel}</span>
              <input
                class="field__input"
                type="text"
                autocomplete="given-name"
                autocapitalize="words"
                maxLength={40}
                value={name}
                onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
                placeholder={(step as typeof STEPS[0]).namePlaceholder}
                aria-describedby="ob-name-help"
                data-testid="ob-name"
              />
              <span class="field__note" id="ob-name-help">{name.trim() ? `${name.length}/40` : (step as typeof STEPS[0]).nameHelp}</span>
            </label>
            <div class="field">
              <span class="field__label" id="start-l">{(step as typeof STEPS[0]).startLabel}</span>
              <div class="ob__chips" role="group" aria-labelledby="start-l">
                <Chip selected={startMode === 'today'} onClick={() => setStartMode('today')}>{(step as typeof STEPS[0]).today}</Chip>
                <Chip selected={startMode === 'pick'} onClick={() => setStartMode('pick')}>{(step as typeof STEPS[0]).pick}</Chip>
              </div>
              {startMode === 'pick' && (
                <input
                  class="field__input"
                  type="date"
                  min={addDays(today(), 0)}
                  value={picked}
                  aria-label={(step as typeof STEPS[0]).startLabel}
                  onInput={(e) => setPicked((e.currentTarget as HTMLInputElement).value)}
                />
              )}
              <p class="field__note">{startMode === 'today' ? o.headStart : fmtLong(picked)}</p>
            </div>
          </div>
        )}

        {i === 1 && (
          <ul class="ob__habits">
            {habits.map((h) => (
              <li key={h.id} class={`oh${h.archived ? ' oh--off' : ''}`}>
                <button type="button" class="oh__main" aria-pressed={!h.archived} onClick={() => toggleHabit(h.id)}>
                  <span class="oh__icon" aria-hidden="true"><Icon name={h.icon} size={22} /></span>
                  <span class="oh__name">{h.name}</span>
                  <span class="oh__check" aria-hidden="true">{!h.archived && <Icon name="check" size={18} />}</span>
                </button>
                {!h.archived && h.kind !== 'check' && (
                  <div class="oh__targets">
                    <div class="oh__t">
                      <span>{(step as typeof STEPS[1]).targetLabel}</span>
                      <Stepper label={`${h.name} full`} value={h.fullTarget} step={stepFor(h)} min={h.minTarget} max={h.kind === 'volume' ? 8000 : 100000} format={targetFmt(h)} onChange={(v) => retarget(h.id, 'fullTarget', v)} />
                    </div>
                    <div class="oh__t">
                      <span>{(step as typeof STEPS[1]).minLabel}</span>
                      <Stepper label={`${h.name} minimum`} value={h.minTarget} step={stepFor(h)} min={1} max={h.fullTarget} format={targetFmt(h)} onChange={(v) => retarget(h.id, 'minTarget', v)} />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {i === 2 && (
          <div class="ob__fields">
            <div class="ob__days" role="group" aria-label={step.title}>
              {WEEK.map((d) => (
                <Chip key={d.value} class="ob__day" selected={days.includes(d.value)} onClick={() => toggleDay(d.value)}>{d.label}</Chip>
              ))}
            </div>
            <p class="field__note">{(step as typeof STEPS[2]).recoveryNote}</p>
          </div>
        )}

        {i === 3 && (
          <label class="field">
            <span class="field__label">{(step as typeof STEPS[3]).label}</span>
            <textarea
              class="field__input field__input--area"
              rows={4}
              maxLength={240}
              placeholder={(step as typeof STEPS[3]).placeholder}
              value={why}
              onInput={(e) => setWhy((e.currentTarget as HTMLTextAreaElement).value)}
            />
          </label>
        )}

        {i === 4 && (
          <div class="ob__fields">
            <div class="ob__choices" role="radiogroup" aria-label={step.title}>
              <button type="button" role="radio" aria-checked={connect} class={`choice${connect ? ' choice--on' : ''}`} onClick={() => setConnect(true)}>
                <Icon name="sync" size={22} />
                <span>{(step as typeof STEPS[4]).connect}</span>
              </button>
              <button type="button" role="radio" aria-checked={!connect} class={`choice${!connect ? ' choice--on' : ''}`} onClick={() => setConnect(false)}>
                <Icon name="lock" size={22} />
                <span>{(step as typeof STEPS[4]).local}</span>
              </button>
            </div>
            {connect && (
              <div class="ob__fields">
                <label class="field">
                  <span class="field__label">Sheet link</span>
                  <input class="field__input" type="url" inputMode="url" autocomplete="off" spellcheck={false} placeholder="https://script.google.com/..." value={url} onInput={(e) => { setUrl((e.currentTarget as HTMLInputElement).value); setStatus({ kind: 'idle', msg: '' }); }} />
                </label>
                <label class="field">
                  <span class="field__label">Passphrase</span>
                  <input class="field__input" type="password" autocomplete="off" value={key} onInput={(e) => { setKey((e.currentTarget as HTMLInputElement).value); setStatus({ kind: 'idle', msg: '' }); }} />
                </label>
                <div class="ob__test">
                  <Button variant="secondary" onClick={test} disabled={status.kind === 'busy'}>{microcopy.sync.syncNow}</Button>
                  <p class={`field__note field__note--${status.kind}`} role="status">{status.msg}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      <div class="ob__foot">
        <Button size="lg" block onClick={next} disabled={!canNext || busy} data-testid="ob-next">{last ? o.done : o.next}</Button>
      </div>

      <Sheet open={letterOpen} onClose={() => void enter()} label={letter1?.title ?? o.firstLetter} tone="paper" class="letter">
        {letter1 && (
          <LetterBody
            from={`${BRAND.partnerName}`}
            lead={o.firstLetter}
            title={letter1.title}
            body={letter1.body}
            cta={o.done}
            onClose={() => void enter()}
          />
        )}
      </Sheet>
    </div>
  );
}
