// The Hearth Ledger — the trends page. Loaded only when the Trends page is
// opened (main.js imports this module dynamically), so it stays out of the
// first load. Six months side by side: the spending fell, the savings rate
// rose, and the table proves both.
import { MONTHS } from './data.js';
import { monthTotals, trendFigures } from './budgetMath.js';
import { bars, lineChart } from './charts.js';
import { fmt } from './views.js';

function shortMonth(key) {
  const label = MONTHS.find((m) => m.key === key)?.label ?? key;
  return label.replace(' 2026', '').slice(0, 3);
}

export function renderTrends(state) {
  const figures = trendFigures(state.transactions, MONTHS.map((m) => m.key));
  const spent6 = figures.reduce((a, f) => a + f.spending, 0);
  const income6 = figures.reduce((a, f) => a + f.income, 0);
  const left6 = figures.reduce((a, f) => a + f.left, 0);
  const rows = figures.map((f) => `<tr><td>${f.label}</td><td class="amount">${fmt(f.income)}</td><td class="amount">${fmt(f.spending)}</td><td class="amount">${fmt(f.left)}</td><td class="amount">${f.savingsRate.toFixed(1)}%</td></tr>`).join('');
  const spendBars = bars(figures.map((f) => ({ label: shortMonth(f.key), value: f.spending })));
  const rateLine = lineChart(figures.map((f) => ({ label: shortMonth(f.key), value: Math.round(f.savingsRate * 10) / 10 })), 'trend-line', 560, 220, '%');
  return `<h1>Trends</h1>
<p class="lead">Six months, June to November 2026. Spending fell from ${fmt(figures[0].spending)} to ${fmt(figures[5].spending)} while income stayed at ${fmt(6020)} a month — so the savings rate climbed from ${figures[0].savingsRate.toFixed(1)}% to ${figures[5].savingsRate.toFixed(1)}%.</p>
<section aria-label="Six months in numbers">
  <h2>Six months in numbers</h2>
  <div class="table-wrap">
  <table>
    <thead><tr><th>Month</th><th class="amount">Income</th><th class="amount">Spent</th><th class="amount">Left</th><th class="amount">Saved</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Six months</td><td class="amount">${fmt(income6)}</td><td class="amount">${fmt(spent6)}</td><td class="amount">${fmt(left6)}</td><td class="amount">${(left6 / income6 * 100).toFixed(1)}%</td></tr></tfoot>
  </table>
  </div>
</section>
<section aria-label="Spending by month">
  <h2>Spending by month</h2>
  ${spendBars}
</section>
<section aria-label="Savings rate">
  <h2>The savings rate, month by month</h2>
  ${rateLine}
  <p class="muted">The rate rose every month from June to September, dipped in October when the kids needed new shoes and school things, and reached its best, 23.0%, in November.</p>
</section>`;
}
