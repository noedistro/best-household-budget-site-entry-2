// The Hearth Ledger — the debt-free planner. Loaded only when the Planner
// page is opened (main.js imports this module dynamically), so it stays out
// of the first load. The planner answers one question: what happens to the
// store-card debt if the household pays more than $260 a month?
import { MISSION } from './data.js';
import { simulatePayoff } from './budgetMath.js';
import { fmt } from './views.js';

const BALANCE = 4285;

function monthName(ym) {
  const [y, m] = ym.split('-').map(Number);
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[m - 1]} ${y}`;
}

// The result line for a monthly payment: debt-free date, months, interest,
// total paid. The tests read the year out of this line.
export function plannerResultHtml(monthly) {
  const r = simulatePayoff(BALANCE, monthly, MISSION.rate, 2026, 11);
  if (r.months === Infinity) {
    return `<p>At ${fmt(monthly)} a month the balance never falls — the interest alone is ${fmt(Math.round(BALANCE * MISSION.rate))} a month. Pay more than that to make headway.</p>`;
  }
  const totalPaid = BALANCE + r.totalInterest;
  return `<p><strong>Debt-free in ${monthName(r.debtFree)}</strong> — ${r.months} months from now.</p>
<p>Total paid ${fmt(totalPaid)} (the ${fmt(BALANCE)} owed plus ${fmt(r.totalInterest)} of interest). The last payment is ${fmt(r.finalPayment)}.</p>`;
}

export function renderPlanner(state) {
  const base = simulatePayoff(BALANCE, MISSION.monthly, MISSION.rate, 2026, 11);
  const presets = [260, 300, 350, 400, 500].map((m) => {
    const r = simulatePayoff(BALANCE, m, MISSION.rate, 2026, 11);
    const saved = base.totalInterest - r.totalInterest;
    return `<tr><td class="amount">${fmt(m)}</td><td>${monthName(r.debtFree)}</td><td class="amount">${r.months}</td><td class="amount">${fmt(r.totalInterest)}</td><td class="amount">${saved > 0 ? fmt(saved) : '—'}</td></tr>`;
  }).join('');
  void state;
  return `<h1>Debt-free Planner</h1>
<p class="lead">The store card stands at ${fmt(BALANCE)} after six months of ${fmt(260)} payments. Interest runs at 1.5% a month, rounded to whole dollars. Try a bigger payment and watch the debt-free date move.</p>
<section aria-label="Try a payment">
  <h2>Try a monthly payment</h2>
  <label>Pay each month <input id="extra-amount" type="number" min="1" step="10" value="${MISSION.monthly}"></label>
  <div id="planner-result">${plannerResultHtml(MISSION.monthly)}</div>
</section>
<section aria-label="Compare payments">
  <h2>What paying more does</h2>
  <div class="table-wrap">
  <table>
    <thead><tr><th class="amount">A month</th><th>Debt-free</th><th class="amount">Months</th><th class="amount">Interest</th><th class="amount">Interest saved</th></tr></thead>
    <tbody>${presets}</tbody>
  </table>
  </div>
  <p class="muted">Paying ${fmt(400)} instead of ${fmt(260)} clears the card eight months sooner and saves ${fmt(base.totalInterest - simulatePayoff(BALANCE, 400, MISSION.rate, 2026, 11).totalInterest)} of interest. The money has to come from somewhere — the budget pages show where it can come from.</p>
</section>`;
}

export function bindPlanner() {
  const input = document.querySelector('#extra-amount');
  const result = document.querySelector('#planner-result');
  if (!input || !result) return;
  input.addEventListener('input', () => {
    const monthly = Number(input.value);
    if (!Number.isFinite(monthly) || monthly <= 0) return;
    result.innerHTML = plannerResultHtml(monthly);
  });
}
