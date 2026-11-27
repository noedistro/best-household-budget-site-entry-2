// The Hearth Ledger — the controls. After main.js renders a page, bind()
// attaches the listeners for that page's controls. Each handler updates the
// state and either refreshes the list in place (filter, search, sort — so
// the field keeps focus) or re-renders the page (month, add, limits, goals,
// bills). No control here touches the network or a cookie.
import { txRows, txTableRowsHtml } from './views.js';

// Refresh the transactions table in place (no full re-render, so the search
// box and the selects keep focus and their values).
function refreshTxList(state) {
  const tbody = document.querySelector('#tx-list tbody');
  if (tbody) tbody.innerHTML = txTableRowsHtml(state);
  const count = document.querySelector('#tx-count');
  if (count) count.textContent = String(txRows(state).length);
}

export function bind(state, rerender) {
  const route = document.querySelector('#app')?.dataset.route ?? '';

  // The month selector lives on the Transactions page and sets the month
  // for the whole site.
  const monthSelect = document.querySelector('#month-select');
  if (monthSelect) {
    monthSelect.addEventListener('change', () => {
      state.month = monthSelect.value;
      rerender();
    });
  }

  // Transactions: filter, search and sort refresh the list in place.
  const filter = document.querySelector('#filter-category');
  if (filter) {
    filter.addEventListener('change', () => {
      state.txFilter.category = filter.value;
      refreshTxList(state);
    });
  }
  const search = document.querySelector('#search');
  if (search) {
    search.addEventListener('input', () => {
      state.txFilter.search = search.value;
      refreshTxList(state);
    });
  }
  const sort = document.querySelector('#sort');
  if (sort) {
    sort.addEventListener('change', () => {
      state.txFilter.sort = sort.value;
      refreshTxList(state);
    });
  }

  // Transactions: the add form appends a spending row to the current month.
  const addSubmit = document.querySelector('#add-submit');
  if (addSubmit) {
    addSubmit.addEventListener('click', () => {
      const payee = document.querySelector('#add-payee')?.value.trim() ?? '';
      const amount = Number(document.querySelector('#add-amount')?.value ?? '');
      const category = document.querySelector('#add-category')?.value ?? '';
      const date = document.querySelector('#add-date')?.value ?? '';
      if (!payee || !Number.isFinite(amount) || amount <= 0 || !category || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      state.transactions.push({ date, payee, category, type: 'spending', amount: Math.round(amount * 100) / 100 });
      rerender();
    });
  }

  // Budgets: changing a limit updates the state and re-renders the figures.
  for (const input of document.querySelectorAll('[data-limit-for]')) {
    input.addEventListener('change', () => {
      const slug = input.getAttribute('data-limit-for');
      const value = Number(input.value);
      if (slug && Number.isFinite(value) && value >= 0) {
        state.limits[slug] = Math.round(value);
        rerender();
      }
    });
  }

  // Goals: adding savings raises the goal's saved figure.
  for (const button of document.querySelectorAll('[data-save-add]')) {
    button.addEventListener('click', () => {
      const slug = button.getAttribute('data-save-add');
      const input = document.querySelector(`[data-save-for="${slug}"]`);
      const value = Number(input?.value ?? '');
      if (!slug || !Number.isFinite(value) || value <= 0) return;
      const goal = state.goals.find((g) => g.slug === slug);
      if (!goal) return;
      goal.saved = Math.round((goal.saved + value) * 100) / 100;
      rerender();
    });
  }

  // Bills: marking a bill paid records it for the current month.
  for (const button of document.querySelectorAll('[data-pay-bill]')) {
    button.addEventListener('click', () => {
      const slug = button.getAttribute('data-pay-bill');
      if (!slug) return;
      state.paidExtra.add(`${state.month}:${slug}`);
      rerender();
    });
  }

  // Reports: the print button opens the browser's print dialog.
  const printBtn = document.querySelector('#print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  void route;
}
