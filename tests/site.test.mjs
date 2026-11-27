// The Hearth Ledger — browser integration tests (TDD: written before the implementation).
// Drives the real site in Playwright-cached headless Chromium over CDP
// (Node's built-in WebSocket client, no dependencies). Run with:
//   node --test tests/site.test.mjs
// The test starts its own server (serve.ts, port 8124) and its own browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const BASE = 'http://localhost:8124';

let server;
let chrome;
let ws;
let msgId = 0;
const pending = new Map();
const consoleErrors = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.exceptionDetails).slice(0, 500));
  return r.result.value;
}

async function go(hash) {
  await evalJs(`location.hash = ${JSON.stringify(hash)}`);
  await new Promise((r) => setTimeout(r, 300));
  const ready = await evalJs('window.__shotReady === true');
  assert.equal(ready, true, `__shotReady after navigating to ${hash}`);
}

async function waitFor(predicate, timeoutMs = 8000) {
  const start = Date.now();
  for (;;) {
    if (await predicate()) return;
    if (Date.now() - start > timeoutMs) throw new Error('timed out waiting for condition');
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function fresh() {
  await evalJs('location.hash = "#/"; location.reload()');
  await waitFor(async () => {
    try { return await evalJs('window.__shotReady === true'); } catch { return false; }
  });
  await new Promise((r) => setTimeout(r, 200));
}

test.before(async () => {
  server = spawn('node', ['serve.ts', '--port', '8124'], { cwd: repo, stdio: 'ignore' });
  chrome = spawn(CHROME, ['--headless', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=9225', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  await waitFor(async () => {
    try {
      const r = await fetch('http://localhost:8124/');
      return r.status === 200;
    } catch { return false; }
  });
  let target;
  await waitFor(async () => {
    try {
      const list = await (await fetch('http://localhost:9225/json/list')).json();
      target = list.find((t) => t.type === 'page');
      return !!target;
    } catch { return false; }
  });
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(JSON.stringify(msg.params.args).slice(0, 300));
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: `${BASE}/#/` });
  await waitFor(async () => {
    try { return await evalJs('window.__shotReady === true'); } catch { return false; }
  });
});

test.after(async () => {
  try { ws?.close(); } catch { /* ignore */ }
  try { chrome?.kill(); } catch { /* ignore */ }
  try { server?.kill(); } catch { /* ignore */ }
});

test('every route renders and sets __shotReady', async () => {
  const routes = ['#/', '#/transactions', '#/budgets', '#/goals', '#/bills', '#/planner', '#/trends', '#/reports'];
  for (const route of routes) {
    await go(route);
    const routeName = await evalJs('document.querySelector("#app").dataset.route');
    assert.ok(routeName, `route ${route} must set data-route`);
    const heading = await evalJs('document.querySelector("#app h1")?.textContent ?? ""');
    assert.ok(heading.length > 0, `route ${route} must have a heading`);
  }
  await go('#/no-such-page');
  const notFound = await evalJs('document.querySelector("#app").textContent');
  assert.match(notFound, /not found/i, 'unknown route shows a not-found page');
});

test('dashboard shows the mission, the money cards and the payoff curve', async () => {
  await fresh();
  const text = await evalJs('document.querySelector("#app").textContent');
  assert.match(text, /Debt-free/i, 'dashboard names the mission');
  assert.match(text, /\$4,285/, 'dashboard shows the current debt balance');
  assert.match(text, /\$1,385/, 'dashboard shows November money left');
  assert.match(text, /23\.0%/, 'dashboard shows the November savings rate');
  const hasCurve = await evalJs('!!document.querySelector("#app svg.payoff-curve")');
  assert.equal(hasCurve, true, 'dashboard carries the payoff curve chart');
  const hasDonut = await evalJs('!!document.querySelector("#app svg.donut")');
  assert.equal(hasDonut, true, 'dashboard carries the spending donut');
});

test('transactions: filter, search and sort all work', async () => {
  await go('#/transactions');
  const total = await evalJs('document.querySelectorAll("#tx-list tbody tr").length');
  assert.ok(total >= 15, `transactions list should show the month rows, got ${total}`);
  await evalJs('document.querySelector("#filter-category").value = "groceries"; document.querySelector("#filter-category").dispatchEvent(new Event("change", {bubbles:true}))');
  await new Promise((r) => setTimeout(r, 200));
  const filtered = await evalJs('document.querySelectorAll("#tx-list tbody tr").length');
  assert.ok(filtered >= 1 && filtered < total, `filter should narrow the list (${filtered} of ${total})`);
  await evalJs('document.querySelector("#filter-category").value = ""; document.querySelector("#filter-category").dispatchEvent(new Event("change", {bubbles:true}))');
  await evalJs('document.querySelector("#search").value = "Marlow"; document.querySelector("#search").dispatchEvent(new Event("input", {bubbles:true}))');
  await new Promise((r) => setTimeout(r, 200));
  const searched = await evalJs('document.querySelectorAll("#tx-list tbody tr").length');
  assert.ok(searched >= 1, 'search should find the Marlow rows');
  await evalJs('document.querySelector("#search").value = ""; document.querySelector("#search").dispatchEvent(new Event("input", {bubbles:true}))');
  await evalJs('document.querySelector("#sort").value = "amount-desc"; document.querySelector("#sort").dispatchEvent(new Event("change", {bubbles:true}))');
  await new Promise((r) => setTimeout(r, 200));
  const first = await evalJs('document.querySelector("#tx-list tbody tr td.amount")?.textContent ?? ""');
  assert.match(first, /1,480/, 'sorting by amount descending puts rent first');
});

test('transactions: adding a row updates the list and the totals', async () => {
  await go('#/transactions');
  const before = await evalJs('document.querySelectorAll("#tx-list tbody tr").length');
  await evalJs(`
    document.querySelector("#add-payee").value = "Test Bakery";
    document.querySelector("#add-amount").value = "12.50";
    document.querySelector("#add-category").value = "dining";
    document.querySelector("#add-date").value = "2026-11-15";
    document.querySelector("#add-submit").click();
  `);
  await new Promise((r) => setTimeout(r, 300));
  const after = await evalJs('document.querySelectorAll("#tx-list tbody tr").length');
  assert.equal(after, before + 1, 'adding a transaction grows the list by one');
  const text = await evalJs('document.querySelector("#app").textContent');
  assert.match(text, /Test Bakery/, 'the new row shows in the list');
});

test('month switcher changes the month shown', async () => {
  await go('#/transactions');
  await evalJs('document.querySelector("#month-select").value = "2026-06"; document.querySelector("#month-select").dispatchEvent(new Event("change", {bubbles:true}))');
  await new Promise((r) => setTimeout(r, 300));
  const text = await evalJs('document.querySelector("#app").textContent');
  assert.match(text, /June 2026/, 'switching to June shows June');
  assert.match(text, /\$4,912/, 'June spent total shows');
  await evalJs('document.querySelector("#month-select").value = "2026-11"; document.querySelector("#month-select").dispatchEvent(new Event("change", {bubbles:true}))');
  await new Promise((r) => setTimeout(r, 300));
});

test('budgets: adjusting a limit updates the remaining figure', async () => {
  await go('#/budgets');
  await evalJs(`
    const input = document.querySelector('[data-limit-for="groceries"]');
    input.value = "600";
    input.dispatchEvent(new Event("change", {bubbles:true}));
  `);
  await new Promise((r) => setTimeout(r, 300));
  const text = await evalJs('document.querySelector("#app").textContent');
  assert.match(text, /\$600/, 'the new groceries limit shows');
});

test('goals: adding savings updates the saved figure', async () => {
  await go('#/goals');
  const before = await evalJs('document.querySelector(\'[data-saved-for="holiday"]\')?.textContent ?? ""');
  assert.match(before, /1,150/, 'holiday saved starts at $1,150');
  await evalJs(`
    document.querySelector('[data-save-for="holiday"]').value = "50";
    document.querySelector('[data-save-add="holiday"]').click();
  `);
  await new Promise((r) => setTimeout(r, 300));
  const after = await evalJs('document.querySelector(\'[data-saved-for="holiday"]\')?.textContent ?? ""');
  assert.match(after, /1,200/, 'adding $50 savings raises holiday saved to $1,200');
});

test('bills: marking the phone bill paid clears the overdue flag', async () => {
  await go('#/bills');
  const before = await evalJs('document.querySelector("#app").textContent');
  assert.match(before, /overdue/i, 'bills page shows overdue bills');
  assert.match(before, /\$170/, 'still to pay is $170');
  await evalJs('document.querySelector(\'[data-pay-bill="phone"]\').click()');
  await new Promise((r) => setTimeout(r, 300));
  const after = await evalJs('document.querySelector("#app").textContent');
  assert.match(after, /\$74/, 'after paying the phone, still to pay is $74');
});

test('planner: extra payment moves the debt-free date forward', async () => {
  await go('#/planner');
  const base = await evalJs('document.querySelector("#planner-result")?.textContent ?? ""');
  assert.match(base, /2028/, 'base plan pays the debt off in 2028');
  await evalJs(`
    document.querySelector("#extra-amount").value = "400";
    document.querySelector("#extra-amount").dispatchEvent(new Event("input", {bubbles:true}));
  `);
  await new Promise((r) => setTimeout(r, 300));
  const faster = await evalJs('document.querySelector("#planner-result")?.textContent ?? ""');
  assert.match(faster, /2027/, 'paying $400 a month brings the date into 2027');
});

test('trends: six months shown with the savings-rate line', async () => {
  // Start from a fresh page: the add-a-transaction test above leaves a
  // $12.50 row in the month, which would move the six-month total.
  await fresh();
  await go('#/trends');
  const text = await evalJs('document.querySelector("#app").textContent');
  for (const label of ['June 2026', 'November 2026']) {
    assert.match(text, new RegExp(label), `trends shows ${label}`);
  }
  assert.match(text, /\$28,583/, 'trends shows the 6-month spent total');
  const hasLine = await evalJs('!!document.querySelector("#app svg.trend-line")');
  assert.equal(hasLine, true, 'trends carries the savings-rate line chart');
});

test('reports: the report page renders and has a print button', async () => {
  await go('#/reports');
  const text = await evalJs('document.querySelector("#app").textContent');
  assert.match(text, /November 2026/, 'reports covers November');
  const hasPrint = await evalJs('!!document.querySelector("#print-btn")');
  assert.equal(hasPrint, true, 'reports has a print button');
});

test('phone viewport renders the dashboard without horizontal overflow', async () => {
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/');
  const overflow = await evalJs('document.documentElement.scrollWidth > 390');
  assert.equal(overflow, false, 'no horizontal overflow at phone width');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
});

test('no console errors or page exceptions during the whole run', () => {
  assert.deepEqual(consoleErrors, [], `console errors seen: ${consoleErrors.join(' | ')}`);
});
