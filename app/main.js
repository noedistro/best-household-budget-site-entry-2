// The Hearth Ledger — the entrypoint. A hash router over eight pages, with
// the household's state held in memory: the month on show, the transactions
// (a household can add one), the goals, the limits and the bills marked paid.
// The Planner and Trends pages are loaded only when opened, by a dynamic
// import, so they stay out of the first load. window.__shotReady is set
// only after the page has rendered (and, for the two late pages, after
// their module has loaded), so a screenshot never catches a half-built page.
import { TRANSACTIONS, GOALS, CATEGORIES } from './data.js';
import {
  renderDashboard, renderTransactions, renderBudgets, renderGoals,
  renderBills, renderReports, renderNotFound,
} from './views.js';
import { bind } from './controls.js';

const state = {
  month: '2026-11',
  transactions: TRANSACTIONS.map((t) => ({ ...t })),
  goals: GOALS.map((g) => ({ ...g })),
  limits: Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.limit])),
  paidExtra: new Set(),
  txFilter: { category: '', search: '', sort: 'date-desc' },
};

const app = document.querySelector('#app');

function routeOf() {
  const hash = location.hash || '#/';
  const path = hash.slice(1) || '/';
  return path === '' ? '/' : path;
}

async function render() {
  const route = routeOf();
  window.__shotReady = false;
  let html;
  let bindLate = null;
  if (route === '/') {
    html = renderDashboard(state);
  } else if (route === '/transactions') {
    html = renderTransactions(state);
  } else if (route === '/budgets') {
    html = renderBudgets(state);
  } else if (route === '/goals') {
    html = renderGoals(state);
  } else if (route === '/bills') {
    html = renderBills(state);
  } else if (route === '/planner') {
    const mod = await import('./planner.js');
    html = mod.renderPlanner(state);
    bindLate = mod.bindPlanner;
  } else if (route === '/trends') {
    const mod = await import('./trends.js');
    html = mod.renderTrends(state);
  } else if (route === '/reports') {
    html = renderReports(state);
  } else {
    html = renderNotFound();
  }
  app.innerHTML = html;
  app.dataset.route = route;
  bind(state, render);
  if (bindLate) bindLate();
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
