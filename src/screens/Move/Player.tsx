import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icon } from 'src/ui/icons';
import { Sheet } from 'src/ui/Sheet';
import { haptic } from 'src/ui/haptics';
import { clock, type PlayerStep } from './helpers';

export interface PlayerSpec {
  title: string;
  /** Short line under the title on the ready screen. */
  subtitle: string;
  steps: PlayerStep[];
  /** Extra paragraphs on the ready screen (equipment, prep). */
  notes?: string[];
  /** A safety block shown on the ready screen. */
  safety?: { title: string; lines: string[] };
  /** Label on the final primary button, e.g. "Log workout". */
  doneLabel: string;
  doneTitle: string;
  doneBody: (elapsedSec: number) => string;
  /** Extra action when ending early after the minimum is reached (gua sha). */
  earlyOption?: { afterSec: number; label: string };
}

type Phase = 'ready' | 'run' | 'done';

/**
 * Full-screen step timer used by routines and gua sha.
 * Time is measured against wall-clock deadlines, so a throttled or locked tab never drifts.
 */
export function Player({ spec, onClose, onFinish }: {
  spec: PlayerSpec;
  onClose: () => void;
  /** Called when the user taps the final action. `early` is true when ending via the early option. */
  onFinish: (elapsedSec: number, early: boolean) => void;
}) {
  const { steps } = spec;
  const [phase, setPhase] = useState<Phase>('ready');
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(steps[0].seconds * 1000);
  const [running, setRunning] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [early, setEarly] = useState(false);
  const st = useRef({ idx: 0, left: steps[0].seconds * 1000, done: 0, at: 0 });
  const wake = useRef<WakeLockSentinel | null>(null);

  const totalSec = useMemo(() => steps.reduce((n, s) => n + s.seconds, 0), [steps]);

  const goto = (i: number, buzz = true) => {
    const k = Math.max(0, Math.min(steps.length - 1, i));
    // Time already spent on steps before k counts toward elapsed.
    st.current.done = steps.slice(0, k).reduce((n, s) => n + s.seconds, 0);
    st.current.idx = k;
    st.current.left = steps[k].seconds * 1000;
    st.current.at = Date.now();
    setIdx(k);
    setLeft(st.current.left);
    if (buzz) haptic.tick();
  };

  const finish = () => {
    setRunning(false);
    const sec = Math.min(totalSec, Math.round(st.current.done + (steps[st.current.idx].seconds * 1000 - st.current.left) / 1000));
    setElapsed(sec);
    setPhase('done');
    haptic.steady();
  };

  // Ticker
  useEffect(() => {
    if (!running) return;
    st.current.at = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      let dt = now - st.current.at;
      st.current.at = now;
      let rem = st.current.left - dt;
      while (rem <= 0) {
        if (st.current.idx >= steps.length - 1) { st.current.left = 0; setLeft(0); window.clearInterval(id); st.current.done = totalSec; setElapsed(totalSec); setRunning(false); setPhase('done'); haptic.steady(); return; }
        const carry = -rem;
        st.current.done += steps[st.current.idx].seconds;
        st.current.idx += 1;
        rem = steps[st.current.idx].seconds * 1000 - carry;
        setIdx(st.current.idx);
        haptic.tick();
      }
      st.current.left = rem;
      setLeft(rem);
      dt = 0;
    }, 200);
    return () => window.clearInterval(id);
  }, [running, steps, totalSec]);

  // Screen wake lock while running
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (cancelled) { void lock.release(); return; }
        wake.current = lock;
      } catch { /* denied or unsupported: harmless */ }
    };
    void acquire();
    const onVis = () => { if (document.visibilityState === 'visible' && wake.current?.released !== false) void acquire(); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running]);

  const step = steps[idx];
  const next = steps[idx + 1];
  const secLeft = Math.ceil(left / 1000);
  const stepFrac = 1 - left / (step.seconds * 1000);

  const start = () => { st.current.at = Date.now(); setPhase('run'); setRunning(true); haptic.tick(); };
  const elapsedNow = Math.round(st.current.done + (step.seconds * 1000 - left) / 1000);

  const askEnd = () => { setRunning(false); setConfirmEnd(true); };
  const earlyAvailable = spec.earlyOption && elapsedNow >= spec.earlyOption.afterSec;

  return (
    <Sheet open full onClose={onClose} title={spec.title} dismissible={phase !== 'run' || !running}>
      <div class="player" data-phase={phase}>
        {phase === 'ready' ? (
          <div class="player-ready">
            <div class="player-ready-main">
              <h2 class="player-ready-title">{spec.title}</h2>
              <p class="player-ready-sub">{spec.subtitle}</p>
              {spec.notes?.map((n) => <p class="player-note" key={n}>{n}</p>)}
              {spec.safety ? (
                <div class="player-safety">
                  <h3>{spec.safety.title}</h3>
                  <ul>{spec.safety.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
              ) : null}
              <ol class="player-steps" aria-label="Steps">
                {steps.map((s, i) => (
                  <li key={i}>
                    <span class="player-steps-n tnum">{i + 1}</span>
                    <span class="player-steps-name">{s.name}</span>
                    <span class="player-steps-t tnum">{s.seconds >= 60 && s.seconds % 60 === 0 ? `${s.seconds / 60} min` : `${s.seconds} s`}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div class="player-ready-cta">
              <button type="button" class="player-go" onClick={start}><Icon name="play" size={22} /><span>Start</span></button>
            </div>
          </div>
        ) : null}

        {phase === 'run' ? (
          <div class="player-run">
            <div class="player-bar" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={idx + 1}>
              {steps.map((_, i) => (
                <span key={i} class={`player-seg${i < idx ? ' is-done' : ''}${i === idx ? ' is-cur' : ''}`}>
                  {i === idx ? <i style={{ transform: `scaleX(${Math.max(0, Math.min(1, stepFrac))})` }} /> : null}
                </span>
              ))}
            </div>

            <div class="player-stage">
              <p class="player-count-label tnum">Step {idx + 1} of {steps.length}</p>
              <h2 class="player-step" key={idx}>{step.name}</h2>
              <p class="player-cue" key={`c${idx}`}>{step.cue}</p>
              <p class="player-clock num" role="timer" aria-label={`${secLeft} seconds left`}>{clock(secLeft)}</p>
              <p class="player-next">{next ? <>Next: <strong>{next.name}</strong></> : 'Last step'}</p>
            </div>

            <div class="player-controls">
              <button type="button" class="player-aux" aria-label="Previous step" disabled={idx === 0} onClick={() => goto(idx - 1)}>
                <span class="flip"><Icon name="skip" size={24} /></span>
              </button>
              <button type="button" class="player-main" onClick={() => setRunning((r) => !r)} aria-label={running ? 'Pause' : 'Resume'}>
                <Icon name={running ? 'pause' : 'play'} size={32} />
              </button>
              <button type="button" class="player-aux" aria-label={idx === steps.length - 1 ? 'Finish' : 'Skip step'} onClick={() => (idx === steps.length - 1 ? finish() : goto(idx + 1))}>
                <Icon name="skip" size={24} />
              </button>
            </div>
            <div class="player-foot">
              <p class="player-keep"><Icon name="lock" size={16} /> Screen stays on while you train.</p>
              <button type="button" class="player-end" onClick={askEnd}>End session</button>
            </div>

            {confirmEnd ? (
              <div class="player-confirm" role="alertdialog" aria-label="End session">
                <div class="player-confirm-card">
                  <h3>End this session?</h3>
                  <p>{earlyAvailable ? 'You have done enough for the minimum version.' : `${clock(elapsedNow)} done so far.`}</p>
                  <div class="player-confirm-actions">
                    <button type="button" class="btn btn--md btn--primary pressable" data-autofocus onClick={() => { setConfirmEnd(false); setRunning(true); }}>Keep going</button>
                    {earlyAvailable ? (
                      <button type="button" class="btn btn--md btn--secondary pressable" onClick={() => { setConfirmEnd(false); setEarly(true); finish(); }}>{spec.earlyOption!.label}</button>
                    ) : elapsedNow >= 60 && !spec.earlyOption ? (
                      <button type="button" class="btn btn--md btn--secondary pressable" onClick={() => { setConfirmEnd(false); setEarly(false); finish(); }}>Save what I did</button>
                    ) : null}
                    <button type="button" class="btn btn--md btn--ghost pressable" onClick={onClose}>Discard</button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {phase === 'done' ? (
          <div class="player-done">
            <div class="player-done-main">
              <span class="player-done-mark"><Icon name="check" size={32} /></span>
              <h2>{spec.doneTitle}</h2>
              <p>{spec.doneBody(elapsed)}</p>
            </div>
            <div class="player-ready-cta">
              <button type="button" class="player-go" data-autofocus onClick={() => onFinish(elapsed, early)}><span>{spec.doneLabel}</span></button>
              <button type="button" class="btn btn--md btn--ghost pressable" onClick={onClose}>Not now</button>
            </div>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}
