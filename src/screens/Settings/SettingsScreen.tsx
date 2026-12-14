import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import pkg from '../../../package.json';
import { BRAND } from 'src/brand';
import { fmtShort } from 'src/core/dates';
import { testConnection, type ConnectResult } from 'src/data/connect';
import { fromCSV } from 'src/data/csv';
import type { Store } from 'src/data/store';
import { rpc } from 'src/data/sync';
import type { Settings } from 'src/core/types';
import { microcopy } from 'src/content/microcopy';
import { Button } from 'src/ui/Button';
import { ChipGroup } from 'src/ui/Chip';
import { Segmented } from 'src/ui/Segmented';
import { Sheet } from 'src/ui/Sheet';
import { showToast } from 'src/ui/Toast';
import { Field, Switch, useDebouncedCallback } from 'src/ui/kit';
import { HabitsEditor } from './HabitsEditor';
import './settings.css';

const s = microcopy.settings;
const DAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Mon' }, { value: 2, label: 'Tue' }, { value: 3, label: 'Wed' }, { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' }, { value: 6, label: 'Sat' }, { value: 0, label: 'Sun' },
];

function Section({ title, help, children, id }: { title: string; help?: string; children: ComponentChildren; id: string }) {
  return (
    <section class="set-sec" aria-labelledby={id}>
      <h2 class="set-h" id={id}>{title}</h2>
      {help ? <p class="set-help">{help}</p> : null}
      <div class="set-body">{children}</div>
    </section>
  );
}

function applyTheme(t: Settings['theme']) {
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
}

function Profile({ store }: { store: Store }) {
  const st = store.settings.value;
  const [name, setName] = useState(st.name);
  const [why, setWhy] = useState(st.why);
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  const saveText = useDebouncedCallback((patch: Partial<Settings>) => void store.updateSettings(patch), 600);

  return (
    <Section id="s-profile" title={s.profile}>
      <Field label={s.name} id="s-name">
        <input id="s-name" class="input" autoComplete="given-name" maxLength={40} value={name} onInput={(e) => { const v = (e.target as HTMLInputElement).value; setName(v); saveText.call({ name: v.trim() }); }} onBlur={() => saveText.flush({ name: name.trim() })} />
      </Field>
      <Field label={s.startDate} id="s-start" hint="Changing this reshuffles every day. Your logs stay on the dates you made them, but they land on different days of the 75.">
        <input
          id="s-start"
          class="input"
          type="date"
          value={st.startDate ?? ''}
          onChange={(e) => {
            const v = (e.target as HTMLInputElement).value;
            if (!v || v === st.startDate) return;
            if (st.startDate) setPendingDate(v); else void store.updateSettings({ startDate: v });
          }}
        />
      </Field>
      <Field label={s.why} id="s-why" hint="Shown on your hard days.">
        <textarea id="s-why" class="input input--area" rows={3} maxLength={400} value={why} onInput={(e) => { const v = (e.target as HTMLTextAreaElement).value; setWhy(v); saveText.call({ why: v.trim() }); }} onBlur={() => saveText.flush({ why: why.trim() })} />
      </Field>
      <Sheet
        open={pendingDate !== null}
        onClose={() => setPendingDate(null)}
        title="Change your start date?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingDate(null)}>{s.cancel}</Button>
            <Button variant="primary" onClick={() => { void store.updateSettings({ startDate: pendingDate }); setPendingDate(null); showToast(microcopy.toast.settingsSaved); }}>Change it</Button>
          </>
        }
      >
        <p>Every day, rhythm and seal is worked out from this date, so they will all shift. Nothing you logged is deleted.</p>
      </Sheet>
    </Section>
  );
}

function Preferences({ store }: { store: Store }) {
  const st = store.settings.value;
  const set = (patch: Partial<Settings>) => void store.updateSettings(patch);
  const toggleDay = (d: number) => set({ trainingDays: st.trainingDays.includes(d) ? st.trainingDays.filter((x) => x !== d) : [...st.trainingDays, d].sort((a, b) => a - b) });
  return (
    <>
      <Section id="s-train" title={s.training} help={s.trainingHelp}>
        <ChipGroup multi label={s.training} value={st.trainingDays} options={DAYS} onChange={toggleDay} />
      </Section>
      <Section id="s-prefs" title="Preferences">
        <Field label={s.theme}>
          <Segmented<Settings['theme']> label={s.theme} value={st.theme} options={[{ value: 'auto', label: 'Auto' }, { value: 'light', label: s.themeLight }, { value: 'dark', label: s.themeDark }]} onChange={(theme) => { applyTheme(theme); set({ theme }); }} />
        </Field>
        <Field label={s.weekStarts}>
          <Segmented<'1' | '0'> label={s.weekStarts} value={String(st.weekStartsOn) as '1' | '0'} options={[{ value: '1', label: 'Monday' }, { value: '0', label: 'Sunday' }]} onChange={(v) => set({ weekStartsOn: Number(v) as 0 | 1 })} />
        </Field>
        <Field label={s.units}>
          <Segmented<Settings['units']> label={s.units} value={st.units} options={[{ value: 'metric', label: s.metric }, { value: 'imperial', label: s.imperial }]} onChange={(units) => set({ units })} />
        </Field>
      </Section>
    </>
  );
}

function Reminders({ store }: { store: Store }) {
  const st = store.settings.value;
  const [on, setOn] = useState(st.remindersOn);
  const [morning, setMorning] = useState(st.reminderMorning);
  const [evening, setEvening] = useState(st.reminderEvening);
  const [busy, setBusy] = useState(false);
  const dirty = on !== st.remindersOn || morning !== st.reminderMorning || evening !== st.reminderEvening;
  const connected = !store.isDemo && !!st.syncUrl && !!st.syncKey;

  async function save() {
    setBusy(true);
    await store.updateSettings({ remindersOn: on, reminderMorning: morning, reminderEvening: evening });
    let msg: string = microcopy.toast.settingsSaved;
    if (connected) {
      const r = await rpc({ url: st.syncUrl, key: st.syncKey }, 'calendar.sync', { startDate: st.startDate, remindersOn: on, reminderMorning: morning, reminderEvening: evening });
      if (!r.ok) msg = 'Saved here. Your calendar updates when the Sheet is reachable.';
    }
    setBusy(false);
    showToast(msg);
  }

  return (
    <Section id="s-rem" title={s.reminders} help={s.remindersHelp}>
      <div class="switch-row">
        <p class="row-title" id="rem-l">Remind me</p>
        <Switch label="Remind me" checked={on} onChange={setOn} />
      </div>
      <div class="two-col">
        <Field label={s.reminderMorning} id="r-m"><input id="r-m" class="input" type="time" disabled={!on} value={morning} onInput={(e) => setMorning((e.target as HTMLInputElement).value)} /></Field>
        <Field label={s.reminderEvening} id="r-e"><input id="r-e" class="input" type="time" disabled={!on} value={evening} onInput={(e) => setEvening((e.target as HTMLInputElement).value)} /></Field>
      </div>
      {on && !connected && !store.isDemo ? <p class="set-help">Connect your Sheet below so reminders can reach your calendar.</p> : null}
      <Button variant="primary" disabled={!dirty || busy} onClick={() => void save()}>{busy ? 'Saving' : microcopy.today.sheet.save}</Button>
    </Section>
  );
}

function Connection({ store }: { store: Store }) {
  const st = store.settings.value;
  const connected = !!st.syncUrl && !!st.syncKey;
  const [url, setUrl] = useState(st.syncUrl);
  const [key, setKey] = useState(st.syncKey);
  const [result, setResult] = useState<ConnectResult | null>(null);
  const [testing, setTesting] = useState(false);
  const state = store.syncState.value;
  const [confirmOff, setConfirmOff] = useState(false);

  async function test() {
    setTesting(true);
    setResult(await testConnection(url, key));
    setTesting(false);
  }
  const statusLine = () => {
    if (state === 'syncing') return 'Syncing now';
    if (state === 'offline') return 'Offline. Changes wait on this phone.';
    if (state === 'unauthorized') return 'The key was not accepted. Disconnect and enter it again.';
    if (state === 'locked') return 'Locked for a while after too many wrong keys.';
    if (state === 'error') return store.syncMessage.value || 'Something went wrong.';
    const n = store.pending.value;
    const last = st.lastSyncAt ? `Last synced ${fmtShort(st.lastSyncAt.slice(0, 10))}, ${new Date(st.lastSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Not synced yet';
    return n ? `${last}. ${n} waiting.` : last;
  };

  return (
    <Section id="s-conn" title={s.connection} help={connected ? undefined : s.connectionHelp}>
      {connected ? (
        <>
          <p class="status-line" role="status"><span class={`dot dot-${state}`} aria-hidden="true" />{statusLine()}</p>
          <p class="meta url-line">{st.syncUrl}</p>
          <div class="btn-row">
            <Button variant="secondary" icon="sync" disabled={state === 'syncing'} onClick={() => void store.syncNow()}>Sync now</Button>
            <Button variant="danger" onClick={() => setConfirmOff(true)}>{s.disconnect}</Button>
          </div>
        </>
      ) : (
        <>
          <Field label={s.syncUrl} id="c-url"><input id="c-url" class="input" type="url" inputMode="url" autoCapitalize="off" autoCorrect="off" spellcheck={false} placeholder="https://script.google.com/macros/s/..." value={url} onInput={(e) => { setUrl((e.target as HTMLInputElement).value); setResult(null); }} /></Field>
          <Field label={s.syncKey} id="c-key"><input id="c-key" class="input" type="password" autoComplete="off" autoCapitalize="off" spellcheck={false} value={key} onInput={(e) => { setKey((e.target as HTMLInputElement).value); setResult(null); }} /></Field>
          {result ? <p class={`conn-result ${result.ok ? 'is-ok' : 'is-bad'}`} role="status">{result.ok ? `Connected. Script version ${result.version}.` : result.message}</p> : null}
          <div class="btn-row">
            <Button variant="secondary" disabled={testing || !url || !key} onClick={() => void test()}>{testing ? 'Testing' : 'Test connection'}</Button>
            <Button variant="primary" disabled={!result?.ok} onClick={async () => { await store.updateSettings({ syncUrl: url.trim(), syncKey: key.trim() }); showToast(microcopy.toast.settingsSaved); }}>{s.connect}</Button>
          </div>
        </>
      )}
      <Sheet
        open={confirmOff}
        onClose={() => setConfirmOff(false)}
        title="Disconnect the Sheet?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOff(false)}>{s.cancel}</Button>
            <Button variant="primary" onClick={async () => { await store.updateSettings({ syncUrl: '', syncKey: '' }); setUrl(''); setKey(''); setResult(null); setConfirmOff(false); }}>{s.disconnect}</Button>
          </>
        }
      >
        <p>Your book stays on this phone and the Sheet keeps what it has. Nothing new is backed up until you connect again.</p>
      </Sheet>
    </Section>
  );
}

function DataSection({ store }: { store: Store }) {
  const file = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ text: string; counts: [string, number][] } | null>(null);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  function exportCsv() {
    const blob = new Blob([store.exportCSV()], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `75-steady-${store.today.value}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(microcopy.toast.exported);
  }

  async function pick(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    setError('');
    try {
      const text = await f.text();
      input.value = '';
      const t = fromCSV(text);
      const counts = Object.entries(t).map(([k, v]) => [k, (v as unknown[]).length] as [string, number]).filter(([, n]) => n > 0);
      if (!counts.length) throw new Error('That file has no rows to import.');
      setPreview({ text, counts });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That file could not be read.');
    }
  }
  const total = preview ? preview.counts.reduce((n, [, c]) => n + c, 0) : 0;

  return (
    <Section id="s-data" title={s.data} help={s.dataHelp}>
      <div class="btn-row">
        <Button variant="secondary" icon="download" onClick={exportCsv}>{s.export}</Button>
        <Button variant="secondary" icon="upload" onClick={() => file.current?.click()}>{s.import}</Button>
      </div>
      <input ref={file} type="file" accept=".csv,text/csv" class="visually-hidden" tabIndex={-1} aria-hidden="true" data-testid="import-file" onChange={(e) => void pick(e)} />
      {error ? <p class="conn-result is-bad" role="alert">{error}</p> : null}
      <Button variant="ghost" class="reset-btn" onClick={() => setConfirmReset(true)}>{s.reset}</Button>

      <Sheet
        open={preview !== null}
        onClose={() => setPreview(null)}
        title="Import this file?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreview(null)}>{s.cancel}</Button>
            <Button variant="primary" onClick={async () => { if (!preview) return; await store.importCSV(preview.text); setPreview(null); showToast(microcopy.toast.imported.replace('{n}', String(total))); }}>Import</Button>
          </>
        }
      >
        <p>{total} rows found. Anything newer on this phone is kept; older rows are replaced by the file.</p>
        <ul class="count-list">{preview?.counts.map(([k, n]) => <li key={k}><span>{k}</span><span class="num">{n}</span></li>)}</ul>
      </Sheet>

      <Sheet
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={s.reset}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>{s.cancel}</Button>
            <Button variant="danger" onClick={async () => { await store.resetLocal(); setConfirmReset(false); showToast(microcopy.toast.erased); }}>{s.resetCta}</Button>
          </>
        }
      >
        <p>{s.resetConfirm}</p>
      </Sheet>
    </Section>
  );
}

function Install() {
  return (
    <Section id="s-install" title={s.install} help="75 Steady works best from your home screen, with full screen and offline.">
      <div class="install-grid">
        <div>
          <h3 class="sub-h">iPhone and iPad</h3>
          <ol class="steps">
            <li>Open this page in Safari.</li>
            <li>Tap the Share button at the bottom of the screen.</li>
            <li>Scroll down and tap Add to Home Screen.</li>
            <li>Tap Add. The icon appears on your home screen.</li>
          </ol>
        </div>
        <div>
          <h3 class="sub-h">Android</h3>
          <ol class="steps">
            <li>Open this page in Chrome.</li>
            <li>Tap the three dots at the top right.</li>
            <li>Tap Install app, or Add to Home screen.</li>
            <li>Confirm. The icon appears with your other apps.</li>
          </ol>
        </div>
      </div>
    </Section>
  );
}

export function SettingsScreen({ store }: { store: Store }) {
  useEffect(() => { if (store.settings.value.theme !== 'auto') applyTheme(store.settings.value.theme); }, []);
  return (
    <div class="screen settings">
      <div class="settings-grid">
        <div class="set-col">
          <Profile store={store} />
          <Section id="s-habits" title={s.habits} help={s.habitsHelp}><HabitsEditor store={store} /></Section>
          <Preferences store={store} />
        </div>
        <div class="set-col">
          <Reminders store={store} />
          <Connection store={store} />
          <DataSection store={store} />
          <Install />
          <section class="set-sec about" aria-labelledby="s-about">
            <h2 class="set-h" id="s-about">{s.about}</h2>
            <p>{s.aboutBody}</p>
            <p class="meta">{BRAND.name} · {s.version.replace('{v}', pkg.version)}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
