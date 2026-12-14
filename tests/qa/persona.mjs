// QA 2: persona + break-it run. Usage: node tests/qa/persona.mjs  (headless; app at BASE)
import { createRequire } from 'node:module';
const require = createRequire('/Users/nirsh/Documents/GitHub/steady/');
const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://127.0.0.1:4340/steady/';
const findings = [];
const note = (sev, area, msg) => { findings.push({ sev, area, msg }); console.log(`[${sev}] ${area}: ${msg}`); };

const browser = await chromium.launch({ headless: true });

function track(page, label) {
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) note(m.type() === 'error' ? 'ERR' : 'warn', label, `console.${m.type()}: ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => note('ERR', label, `pageerror: ${String(e).slice(0, 200)}`));
  page.on('requestfailed', (r) => note('warn', label, `requestfailed ${r.url()} ${r.failure()?.errorText}`));
}
async function overflow(page, label) {
  const o = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const bad = [];
    for (const el of document.querySelectorAll('body *:not(svg *)')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > W + 1 || r.left < -1)) {
        // ignore anything inside a horizontally scrollable ancestor
        let p = el.parentElement, scroll = false;
        while (p && p !== document.body) { const ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') { scroll = true; break; } p = p.parentElement; }
        if (!scroll) bad.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)} r=${Math.round(r.right)}`);
      }
    }
    return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5) };
  });
  if (o.sw > o.W || o.bad.length) note('overflow', label, `scrollWidth ${o.sw} > ${o.W}; ${o.bad.join(' | ')}`);
}

// ---------- (a) Persona ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  track(page, 'persona');
  let taps = 0;
  const tap = async (loc, what) => {
    if (!/dismiss|Open my book|Save|Skip|Next/i.test(what) && await page.locator('[role=dialog]:visible').count() && !/Open my book/.test(what)) {
      const txt = (await page.locator('[role=dialog]:visible').first().innerText()).replace(/\s+/g, ' ').slice(0, 80);
      note('friction', 'persona', `a sheet ("${txt}") auto-opened and blocked tapping "${what}"; closing with Escape (+1 tap)`);
      await page.keyboard.press('Escape'); taps++; await page.waitForTimeout(400);
    }
    try { await loc.first().click({ timeout: 4000 }); taps++; } catch (e) { note('BUG', 'persona', `could not tap "${what}": ${String(e).split('\n')[0]}`); return false; } return true; };
  const typeIn = async (loc, text, what) => { try { await loc.first().fill(text, { timeout: 4000 }); } catch (e) { note('BUG', 'persona', `could not type in "${what}"`); } };
  const phase = {};
  const mark = (n) => { phase[n] = taps; };

  await page.goto(BASE);
  await page.waitForTimeout(800);
  note('info', 'persona', `landed at ${page.url()}`);
  await typeIn(page.getByTestId('ob-name'), 'Fatima', 'name');
  for (let i = 0; i < 6; i++) {
    const dlg = page.getByRole('dialog');
    if (await dlg.isVisible().catch(() => false)) { await tap(dlg.getByRole('button', { name: 'Open my book' }), 'Open my book'); break; }
    const h = await page.getByRole('heading', { level: 1 }).first().textContent().catch(() => '');
    console.log('  onboarding step:', h);
    const ta = page.getByRole('textbox');
    if (/feel|why|reason/i.test(h || '') && (await ta.count())) await typeIn(ta, 'To feel strong', 'why');
    if (/training/i.test(h || '')) await tap(page.getByRole('button', { name: 'Mon' }), 'Mon');
    await tap(page.getByTestId('ob-next'), 'Next');
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(600);
  mark('onboarding');
  note('info', 'persona', `after onboarding url=${page.url()} taps=${taps}`);
  await overflow(page, 'persona/today@390');

  // log habits on Today
  const habits = await page.locator('[data-habit]').evaluateAll((els) => els.map((e) => e.getAttribute('data-habit')));
  note('info', 'persona', `habits on Today: ${habits.join(', ')}`);
  for (const id of habits) await tap(page.locator(`[data-habit="${id}"]`), `habit ${id}`);
  await page.waitForTimeout(800);
  if (await page.getByRole('dialog').isVisible().catch(() => false)) {
    note('info', 'persona', `completing all habits opens a dialog: "${(await page.getByRole('dialog').innerText()).replace(/\s+/g, ' ').slice(0, 160)}"`);
    await tap(page.getByRole('dialog').getByRole('button').last(), 'dismiss moment');
    await page.waitForTimeout(500);
  }
  mark('habits');
  console.log('  hero text:', (await page.locator('h1').first().textContent())?.trim());

  // tabs
  for (const t of ['Journey', 'Move', 'Progress', 'Journal', 'Today']) {
    await tap(page.getByRole('link', { name: t }), `tab ${t}`);
    await page.waitForTimeout(400);
    await overflow(page, `persona/${t}@390`);
    const empty = (await page.locator('#main').innerText().catch(() => '')).trim();
    console.log(`  ${t}: ${empty.replace(/\s+/g, ' ').slice(0, 140)}`);
  }
  mark('tabs');

  // journal
  await tap(page.getByRole('link', { name: 'Journal' }), 'Journal');
  await page.waitForTimeout(300);
  await typeIn(page.getByLabel('Your answer').or(page.locator('textarea')), 'Today I showed up even though I was tired.', 'journal answer');
  await typeIn(page.getByLabel('Good thing 1'), 'Tea', 'good thing');
  const savej = page.getByRole('button', { name: /save|done|keep|add/i });
  console.log('  journal buttons:', await page.getByRole('button').allInnerTexts());
  await tap(savej, 'journal save');
  await page.waitForTimeout(500);
  await page.waitForTimeout(600);
  await page.reload(); await page.waitForTimeout(800);
  const jt = await page.locator('#j-answer').inputValue().catch(() => '');
  note('info', 'persona', `journal after reload contains entry: ${/tired/.test(jt)} ; Today tab entry? (autosave, no Save button seen)`);
  mark('journal');

  // workout
  await tap(page.getByRole('link', { name: 'Move' }), 'Move');
  await page.waitForTimeout(300);
  console.log('  move buttons:', (await page.getByRole('button').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).slice(0, 15));
  await tap(page.getByRole('button', { name: /log (a )?workout|log/i }), 'log workout');
  await page.waitForTimeout(400);
  if (await page.getByRole('dialog').isVisible().catch(() => false)) {
    await tap(page.getByRole('dialog').getByRole('button', { name: /^save$/i }), 'Save workout');
    await page.waitForTimeout(500);
  } else note('BUG', 'persona', 'Log workout sheet did not open');
  mark('workout');

  // weight
  await tap(page.getByRole('link', { name: 'Progress' }), 'Progress');
  await page.waitForTimeout(300);
  await tap(page.getByRole('button', { name: /add measurement|measurement|add/i }), 'add measurement');
  await page.waitForTimeout(300);
  const w = page.getByRole('dialog').getByLabel(/weight/i);
  await typeIn(w, '62.5', 'weight');
  await tap(page.getByRole('dialog').getByRole('button', { name: /^save$/i }), 'Save body');
  await page.waitForTimeout(500);
  const txt = await page.locator('#main').innerText();
  if (!/62\.5/.test(txt)) note('BUG', 'persona', 'weight 62.5 not visible on Progress after saving');
  mark('weight');
  console.log('  TAP COUNT by phase (cumulative):', JSON.stringify(phase), 'total', taps);
  note('info', 'persona', `taps cumulative ${JSON.stringify(phase)}`);
  await ctx.close();
}

// ---------- (b) Break ----------
for (const day of [1, 75, 76]) {
  for (const w of [390, 320]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 } });
    const page = await ctx.newPage();
    track(page, `demo day=${day}@${w}`);
    for (const route of ['today', 'journey', 'move', 'progress', 'journal', 'settings']) {
      await page.goto(`${BASE}?demo=1&day=${day}#/${route}`);
      await page.waitForTimeout(700);
      if (w === 320) await overflow(page, `day=${day}/${route}@320`);
      const body = await page.locator('body').innerText();
      if (/undefined|NaN|\[object|Infinity/.test(body)) note('BUG', `day=${day}/${route}@${w}`, `junk text: ${body.match(/.{0,30}(undefined|NaN|\[object|Infinity).{0,30}/)?.[0]}`);
      if (route === 'today' && w === 390) console.log(`  day=${day} h1:`, (await page.locator('h1').first().textContent())?.trim());
      if (route === 'journey' && w === 390) console.log(`  day=${day} journey:`, (await page.locator('#main').innerText()).replace(/\s+/g, ' ').slice(0, 120));
    }
    await ctx.close();
  }
}

// long habit name + huge step value (320px)
{
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  track(page, 'longname');
  await page.goto(`${BASE}?demo=1#/settings`);
  await page.waitForTimeout(600);
  const add = page.getByRole('button', { name: /add (a )?habit/i });
  if (await add.count()) {
    await add.first().click();
    const long = 'A'.repeat(30) + ' wordy habit name that is sixty chars!!'.slice(0, 30); // 60 chars
    await page.locator('#h-name').fill(long);
    const got = await page.locator('#h-name').inputValue();
    note('info', 'longname', `typed ${long.length} chars, field holds ${got.length}`);
    if (got.length < long.length) note('minor', 'longname', `Name input silently truncates 60 -> ${got.length} (maxLength=40) with no hint/counter`);
    await page.getByRole('button', { name: /^save$/i }).last().click();
    await page.waitForTimeout(500);
    await overflow(page, 'longname/settings@320');
    await page.goto(`${BASE}?demo=1#/today`);
    await page.waitForTimeout(500);
    // demo store is in-memory: re-adding after navigation by hash only keeps state (no reload)
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.evaluate(() => { location.hash = '#/today'; });
    await page.waitForTimeout(400);
    await overflow(page, 'longname/today@320');
    // no-space 60 char name
    await page.evaluate(() => { location.hash = '#/settings'; });
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: /add (a )?habit/i }).first().click();
    await page.locator('#h-name').fill('X'.repeat(60));
    await page.getByRole('button', { name: /^save$/i }).last().click();
    await page.waitForTimeout(400);
    await overflow(page, 'unbroken-name/settings@320');
    await page.evaluate(() => { location.hash = '#/today'; });
    await page.waitForTimeout(400);
    await overflow(page, 'unbroken-name/today@320');
    await page.screenshot({ path: '/Users/nirsh/.hermes/profiles/personal/cache/scratch/qa-longname-today.png' });
  } else note('BUG', 'longname', 'no "Add habit" button on Settings');

  // huge step value: open a count habit sheet on Today
  await page.goto(`${BASE}?demo=1#/today`);
  await page.waitForTimeout(600);
  if (await page.locator('[role=dialog]:visible').count()) { note('friction', 'demo-today', `sheet auto-opens on load: "${(await page.locator('[role=dialog]:visible').first().innerText()).replace(/\s+/g, ' ').slice(0, 60)}"`); await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  const more = page.locator('[data-more]');
  const n = await more.count();
  let done = false;
  for (let i = 0; i < n && !done; i++) {
    await more.nth(i).click();
    await page.waitForTimeout(300);
    const dlg = page.getByRole('dialog');
    const inp = dlg.locator('input[inputmode="numeric"], input[type="number"], input[type="text"]');
    if (await inp.count()) {
      await inp.first().fill('999999');
      await inp.first().press('Tab').catch(() => {});
      console.log('  value field after 999999:', await inp.first().inputValue(), '| dialog:', (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 160));
      await page.getByRole('button', { name: /^save$/i }).last().click().catch(() => {});
      await page.waitForTimeout(500);
      await overflow(page, 'steps999999/today@320');
      const t = await page.locator('#main').innerText();
      if (/NaN|undefined|Infinity/.test(t)) note('BUG', 'steps', 'junk text after 999999');
      console.log('  today after 999999:', t.replace(/\s+/g, ' ').slice(0, 240));
      done = true;
    } else await page.keyboard.press('Escape');
  }
  if (!done) note('info', 'steps', 'no habit sheet with a text/number field found');
  // Stepper-based (Steps habit?) -- fall back to Settings target
  await ctx.close();
}

// offline
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  track(page, 'offline');
  await page.goto(`${BASE}#/onboarding`);
  await page.getByTestId('ob-name').fill('Fatima');
  await page.getByTestId('ob-next').click();
  await page.getByTestId('ob-next').click();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Open my book' }).click();
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(1500);
  const sw = await page.evaluate(async () => (await navigator.serviceWorker?.getRegistration())?.active?.state ?? 'none');
  note('info', 'offline', `service worker: ${sw}`);
  await ctx.setOffline(true);
  await page.waitForTimeout(600);
  console.log('  offline banner:', await page.getByText(/offline/i).first().isVisible().catch(() => false));
  await page.locator('[data-habit]').first().click();
  await page.reload().catch((e) => note('BUG', 'offline', `reload offline failed: ${String(e).split('\n')[0]}`));
  await page.waitForTimeout(1000);
  const ok = await page.locator('[data-habit]').count();
  if (!ok) note('BUG', 'offline', 'after offline reload Today habits missing');
  const pressed = await page.locator('[data-habit]').first().getAttribute('aria-pressed');
  note('info', 'offline', `offline reload habits=${ok}, first pressed=${pressed}`);
  for (const t of ['Journey', 'Move', 'Progress', 'Journal']) {
    await page.getByRole('link', { name: t }).click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await ctx.setOffline(false);
  await ctx.close();
}

await browser.close();
const counts = findings.reduce((a, f) => ((a[f.sev] = (a[f.sev] || 0) + 1), a), {});
console.log('\nSUMMARY', JSON.stringify(counts));
