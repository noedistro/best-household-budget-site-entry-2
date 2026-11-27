// The Hearth Ledger — the pages. Each render function takes the app state
// and returns an HTML string; main.js drops it into #app and binds controls.
// No DOM here, no I/O: pure functions over the state, so the tests can read
// every figure from the markup.
import {
  HOUSEHOLD, MONTHS, CATEGORIES, TRANSACTIONS, BILLS, GOALS, MISSION,
} from './data.js';
import {
  monthKey, transactionsForMonth, sumByCategory, monthTotals,
  categoryStatus, goalProgress, payoffPath,
} from './budgetMath.js';
import { donut, bars, lineChart, payoffCurve, progressBar, categoryColor } from './charts.js';

export function fmt(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function monthLabel(key) {
  return MONTHS.find((m) => m.key === key)?.label ?? key;
}

function shortMonth(key) {
  return monthLabel(key).replace(' 2026', '').slice(0, 3);
}

// -- bills ---------------------------------------------------------------
export function isBillPaid(bill, key, state) {
  if (state.paidExtra.has(`${key}:${bill.slug}`)) return true;
  return !bill.unpaidIn.includes(key);
}

export function billsForMonth(key, state) {
  const today = HOUSEHOLD.todayDay;
  return BILLS.map((bill) => {
    const paid = isBillPaid(bill, key, state);
    const overdue = !paid && bill.dueDay < today;
    return { bill, paid, overdue, daysOverdue: overdue ? today - bill.dueDay : 0 };
  });
}

export function stillToPay(key, state) {
  return billsForMonth(key, state)
    .filter((b) => !b.paid)
    .reduce((a, b) => a + b.bill.amount, 0);
}

// -- the payoff projection (for the dashboard curve) ----------------------
function projectionPoints() {
  // $260 a month from the November balance, 1.5% interest, sampled.
  const pts = [];
  let balance = 4285;
  const sample = { 0: 'Dec 26', 6: 'Jun 27', 12: 'Dec 27', 19: 'Jul 28' };
  for (let i = 0; i <= 19; i++) {
    const interest = Math.round(balance * 0.015);
    const owed = balance + interest;
    balance = owed >= 260 ? owed - 260 : 0;
    if (sample[i] !== undefined) pts.push({ label: sample[i], close: balance });
  }
  return pts;
}

// -- dashboard -----------------------------------------------------------
export function renderDashboard(state) {
  const key = state.month;
  const t = monthTotals(state.transactions, key);
  const byCat = sumByCategory(transactionsForMonth(state.transactions, key));
  const status = categoryStatus(CATEGORIES, byCat);
  const over = status.filter((c) => c.over);
  const bills = billsForMonth(key, state);
  const overdue = bills.filter((b) => b.overdue);
  const due = stillToPay(key, state);
  const path = payoffPath(MISSION);
  const history = path.map((p) => ({ label: shortMonth(p.month), close: p.close }));
  const mission = GOALS.find((g) => g.slug === 'debt');
  const paidOff = mission.target - path[path.length - 1].close;
  const missionPct = Math.round((paidOff / mission.target) * 100);
  const segments = CATEGORIES.map((c) => ({
    label: c.name, value: byCat[c.slug] ?? 0, color: categoryColor(c.slug),
  })).filter((s) => s.value > 0);
  const goalCards = state.goals.map((g) => {
    const p = goalProgress(g);
    return `<article class="goal-mini">
      <h3>${esc(g.name)}</h3>
      <p><strong>${fmt(g.saved)}</strong> of ${fmt(g.target)} — ${p.pct}%</p>
      ${progressBar(p.pct)}
      <p class="muted">${p.monthsToGo === 0 ? 'Reached.' : `${p.monthsToGo} months to go at ${fmt(g.monthly)} a month.`}</p>
    </article>`;
  }).join('');
  return `<h1>Dashboard</h1>
<p class="lead">${esc(HOUSEHOLD.name)}, ${esc(HOUSEHOLD.town)} — ${monthLabel(key)}. Income ${fmt(t.income)} a month, spent ${fmt(t.spending)}, ${fmt(t.left)} left. Today is ${esc(HOUSEHOLD.todayLabel)}.</p>
<section class="cards" aria-label="This month in numbers">
  <div class="card"><h2>Income</h2><p class="big">${fmt(t.income)}</p><p class="muted">Amara ${fmt(3240)} + Chidi ${fmt(2780)}</p></div>
  <div class="card"><h2>Spent</h2><p class="big">${fmt(t.spending)}</p><p class="muted">across ${CATEGORIES.length} categories</p></div>
  <div class="card"><h2>Left</h2><p class="big">${fmt(t.left)}</p><p class="muted">${fmt(t.left)} of ${fmt(t.income)} unspent</p></div>
  <div class="card"><h2>Saved</h2><p class="big">${t.savingsRate.toFixed(1)}%</p><p class="muted">savings rate this month</p></div>
</section>
<section class="mission" aria-label="Debt-free mission">
  <h2>The debt-free mission</h2>
  <p>The store card stood at ${fmt(5400)} in June. Six months of ${fmt(260)} payments later it is <strong>${fmt(4285)}</strong> — ${fmt(paidOff)} paid off, ${missionPct}% of the way there. At ${fmt(260)} a month the card is gone in July 2028. <a href="#/planner">What if we pay more?</a></p>
  ${payoffCurve(history, projectionPoints())}
  <p class="muted">Solid line: the balance so far. Dashed line: where ${fmt(260)} a month takes it.</p>
</section>
<section aria-label="Where the month went">
  <h2>Where ${monthLabel(key)} went</h2>
  ${donut(segments)}
</section>
<section aria-label="Needs attention">
  <h2>Needs attention</h2>
  <ul class="attention">
    ${overdue.length > 0 ? `<li><strong>${overdue.length} bill${overdue.length > 1 ? 's' : ''} overdue</strong> — ${overdue.map((b) => `${esc(b.bill.name)} (${b.daysOverdue} days)`).join(', ')}. <strong>${fmt(due)}</strong> still to pay. <a href="#/bills">See the bills</a></li>` : '<li>No bills overdue. Every bill this month is paid.</li>'}
    ${over.length > 0 ? over.map((c) => `<li><strong>${esc(c.name)} is ${fmt(Math.abs(c.remaining))} over budget</strong> — spent ${fmt(c.spent)} of a ${fmt(c.limit)} limit. <a href="#/budgets">Adjust the budgets</a></li>`).join('') : '<li>Every category is inside its budget this month.</li>'}
  </ul>
</section>
<section aria-label="Goals">
  <h2>Goals</h2>
  <div class="goal-grid">${goalCards}</div>
  <p><a href="#/goals">See all four goals</a> · <a href="#/trends">Six months of trends</a></p>
</section>`;
}

// -- transactions ----------------------------------------------------------
export function txRows(state) {
  const f = state.txFilter;
  let rows = transactionsForMonth(state.transactions, state.month)
    .filter((r) => r.type === 'spending');
  if (f.category) rows = rows.filter((r) => r.category === f.category);
  if (f.search) {
    const q = f.search.toLowerCase();
    rows = rows.filter((r) => r.payee.toLowerCase().includes(q));
  }
  const sorted = [...rows];
  if (f.sort === 'amount-desc') sorted.sort((a, b) => b.amount - a.amount || a.date.localeCompare(b.date));
  else if (f.sort === 'amount-asc') sorted.sort((a, b) => a.amount - b.amount || a.date.localeCompare(b.date));
  else if (f.sort === 'date-asc') sorted.sort((a, b) => a.date.localeCompare(b.date));
  else sorted.sort((a, b) => b.date.localeCompare(a.date));
  return sorted;
}

export function txTableRowsHtml(state) {
  const catName = (slug) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
  const rows = txRows(state);
  if (rows.length === 0) return '<tr><td colspan="4">Nothing matches. Try another filter.</td></tr>';
  return rows.map((r) => `<tr><td>${r.date.slice(5)}</td><td>${esc(r.payee)}</td><td>${esc(catName(r.category))}</td><td class="amount">${fmt(r.amount)}</td></tr>`).join('');
}

export function renderTransactions(state) {
  const key = state.month;
  const t = monthTotals(state.transactions, key);
  const f = state.txFilter;
  const rows = txRows(state);
  const monthOptions = MONTHS.map((m) => `<option value="${m.key}" ${m.key === key ? 'selected' : ''}>${m.label}</option>`).join('');
  const catOptions = `<option value="">All categories</option>` + CATEGORIES.map((c) => `<option value="${c.slug}" ${f.category === c.slug ? 'selected' : ''}>${c.name}</option>`).join('');
  const sortOptions = [
    ['date-desc', 'Newest first'],
    ['date-asc', 'Oldest first'],
    ['amount-desc', 'Amount: high to low'],
    ['amount-asc', 'Amount: low to high'],
  ].map(([v, l]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${l}</option>`).join('');
  return `<h1>Transactions</h1>
<p class="lead">Every pound of spending in ${monthLabel(key)} — <span id="tx-count">${rows.length}</span> rows. Income is ${fmt(t.income)}; spending is ${fmt(t.spending)}; ${fmt(t.left)} left.</p>
<div class="filters">
  <label>Month <select id="month-select">${monthOptions}</select></label>
  <label>Category <select id="filter-category">${catOptions}</select></label>
  <label>Search <input id="search" type="search" value="${esc(f.search)}" placeholder="a shop or a payee"></label>
  <label>Sort <select id="sort">${sortOptions}</select></label>
</div>
<div class="table-wrap">
<table id="tx-list">
  <thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="amount">Amount</th></tr></thead>
  <tbody>${txTableRowsHtml(state)}</tbody>
</table>
</div>
<section aria-label="Add a transaction">
  <h2>Add a transaction</h2>
  <p class="muted">A new row lands in ${monthLabel(key)} and the totals above move with it.</p>
  <div class="add-form">
    <label>Payee <input id="add-payee" type="text" placeholder="e.g. Test Bakery"></label>
    <label>Amount <input id="add-amount" type="number" min="0" step="0.01" placeholder="0.00"></label>
    <label>Category <select id="add-category">${CATEGORIES.map((c) => `<option value="${c.slug}">${c.name}</option>`).join('')}</select></label>
    <label>Date <input id="add-date" type="date" value="${key}-15"></label>
    <button id="add-submit" type="button">Add it</button>
  </div>
</section>`;
}

// -- budgets ---------------------------------------------------------------
export function renderBudgets(state) {
  const key = state.month;
  const t = monthTotals(state.transactions, key);
  const byCat = sumByCategory(transactionsForMonth(state.transactions, key));
  const cats = CATEGORIES.map((c) => ({ ...c, limit: state.limits[c.slug] }));
  const status = categoryStatus(cats, byCat);
  const totalLimit = cats.reduce((a, c) => a + c.limit, 0);
  const rows = status.map((c) => {
    const note = CATEGORIES.find((x) => x.slug === c.slug)?.note ?? '';
    const cls = c.over ? 'over' : 'ok';
    return `<article class="budget-row ${cls}">
      <h3>${esc(c.name)}</h3>
      <p class="muted">${esc(note)}</p>
      <p>Spent <strong>${fmt(c.spent)}</strong> of a <strong>${fmt(c.limit)}</strong> limit — <strong>${c.over ? `${fmt(Math.abs(c.remaining))} over` : `${fmt(c.remaining)} left`}</strong></p>
      ${progressBar(Math.min(100, (c.spent / c.limit) * 100))}
      <label>Change the limit <input type="number" min="0" step="1" value="${c.limit}" data-limit-for="${c.slug}"></label>
    </article>`;
  }).join('');
  return `<h1>Budgets</h1>
<p class="lead">The ten monthly limits for ${monthLabel(key)} add up to ${fmt(totalLimit)}. Spending so far is ${fmt(t.spending)}; ${fmt(t.left)} of the ${fmt(t.income)} income is left. Change any limit and the figures move at once.</p>
<div class="budget-grid">${rows}</div>
<p class="muted">A limit is a plan, not a wall: going over is shown plainly, never hidden.</p>`;
}

// -- goals -----------------------------------------------------------------
export function renderGoals(state) {
  const key = state.month;
  const cards = state.goals.map((g) => {
    const p = goalProgress(g);
    const isDebt = g.slug === 'debt';
    const path = isDebt ? payoffPath(MISSION) : null;
    const balance = isDebt ? path[path.length - 1].close : null;
    return `<article class="goal-card">
      <h2>${esc(g.name)}</h2>
      <p class="muted">${esc(g.note)}</p>
      <p>Saved <strong data-saved-for="${g.slug}">${fmt(g.saved)}</strong> of ${fmt(g.target)} — ${p.pct}%</p>
      ${progressBar(p.pct)}
      <p>${isDebt
        ? `The card balance is <strong>${fmt(balance)}</strong>. The ${fmt(g.monthly)} a month goes out as a payment, so the mission is tracked in the <a href="#/planner">planner</a>.`
        : `${p.monthsToGo === 0 ? 'Reached.' : `${p.monthsToGo} months to go at ${fmt(g.monthly)} a month.`}`}</p>
      ${isDebt ? '' : `<label>Add savings <input type="number" min="0" step="1" value="" placeholder="0" data-save-for="${g.slug}"></label>
      <button type="button" data-save-add="${g.slug}">Add it</button>`}
    </article>`;
  }).join('');
  return `<h1>Goals</h1>
<p class="lead">Four things the household is saving for, in ${monthLabel(key)}. The emergency fund comes first; the holiday and the bikes wait their turn; the debt is the mission.</p>
<div class="goal-grid">${cards}</div>`;
}

// -- bills -----------------------------------------------------------------
export function renderBills(state) {
  const key = state.month;
  const bills = billsForMonth(key, state);
  const due = stillToPay(key, state);
  const rows = bills.map(({ bill, paid, overdue, daysOverdue }) => {
    const statusText = paid ? 'Paid' : overdue ? `Overdue — ${daysOverdue} days` : `Due on the ${bill.dueDay}th`;
    const cls = paid ? 'paid' : overdue ? 'overdue' : 'due';
    return `<article class="bill-row ${cls}">
      <h3>${esc(bill.name)}</h3>
      <p><strong>${fmt(bill.amount)}</strong> a month · due on the ${bill.dueDay}th · ${esc(CATEGORIES.find((c) => c.slug === bill.category)?.name ?? bill.category)}</p>
      <p class="bill-status">${statusText}</p>
      ${paid ? '' : `<button type="button" data-pay-bill="${bill.slug}">Mark paid</button>`}
    </article>`;
  }).join('');
  return `<h1>Bills</h1>
<p class="lead">The eight bills that come out every month in ${monthLabel(key)} — ${fmt(1967)} in all, already inside the spending, never on top of it.</p>
<p class="big-line">Still to pay: <strong>${fmt(due)}</strong></p>
<div class="bill-grid">${rows}</div>
<p class="muted">A bill is the charge when it arrives; "paid" is whether the household has settled it. The phone and the bus pass are the two that slipped in November.</p>`;
}

// -- reports ---------------------------------------------------------------
export function renderReports(state) {
  const key = state.month;
  const t = monthTotals(state.transactions, key);
  const byCat = sumByCategory(transactionsForMonth(state.transactions, key));
  const status = categoryStatus(CATEGORIES, byCat);
  const over = status.filter((c) => c.over);
  const top = [...status].sort((a, b) => b.spent - a.spent).slice(0, 3);
  const bills = billsForMonth(key, state);
  const overdue = bills.filter((b) => b.overdue);
  const trends = MONTHS.map((m) => monthTotals(state.transactions, m.key));
  const spent6 = trends.reduce((a, x) => a + x.spending, 0);
  const left6 = trends.reduce((a, x) => a + x.left, 0);
  return `<h1>Reports</h1>
<p class="lead">The ${monthLabel(key)} report for ${esc(HOUSEHOLD.name)}, ${esc(HOUSEHOLD.town)}.</p>
<section aria-label="The month in brief">
  <h2>The month in brief</h2>
  <p>Income ${fmt(t.income)}. Spending ${fmt(t.spending)}. Left ${fmt(t.left)} — a savings rate of ${t.savingsRate.toFixed(1)}%.</p>
  <p>Biggest categories: ${top.map((c) => `${esc(c.name)} ${fmt(c.spent)}`).join(', ')}.</p>
  <p>${over.length > 0 ? `Over budget: ${over.map((c) => `${esc(c.name)} by ${fmt(Math.abs(c.remaining))}`).join(', ')}.` : 'No category went over budget.'}</p>
  <p>${overdue.length > 0 ? `${overdue.length} bills overdue, ${fmt(stillToPay(key, state))} still to pay.` : 'Every bill is paid.'}</p>
</section>
<section aria-label="Six months">
  <h2>Six months, June to November</h2>
  <p>Spent ${fmt(spent6)} of ${fmt(36120)} income; ${fmt(left6)} left — a savings rate that rose from 18.4% in June to 23.0% in November.</p>
  ${bars(MONTHS.map((m) => ({ label: shortMonth(m.key), value: monthTotals(state.transactions, m.key).spending })))}
</section>
<section aria-label="Goals and the mission">
  <h2>Goals and the mission</h2>
  <ul>
    ${state.goals.map((g) => {
      const p = goalProgress(g);
      return `<li>${esc(g.name)}: ${fmt(g.saved)} of ${fmt(g.target)} (${p.pct}%).</li>`;
    }).join('')}
  </ul>
  <p>The store card is ${fmt(4285)} after ${fmt(1115)} paid off in six months. <a href="#/planner">Open the planner</a> to see what paying more does.</p>
</section>
<button id="print-btn" type="button">Print this report</button>`;
}

// -- not found ---------------------------------------------------------------
export function renderNotFound() {
  return `<h1>Page not found</h1>
<p class="lead">There is no page here. The site has eight pages: Dashboard, Transactions, Budgets, Goals, Bills, Planner, Trends and Reports.</p>
<p><a href="#/">Back to the Dashboard</a></p>`;
}

