// The Hearth Ledger — pure money math (no DOM, no I/O).
// Every function here is covered by tests/budgetMath.test.mjs.
import { MONTHS } from './data.js';

// Round a number to whole cents. Uses toFixed so half-cent values round the
// way money does (10.005 -> 10.01), not the way binary floats drift.
export function roundCents(n) {
  return Number(n.toFixed(2));
}

// '2026-06-03' -> '2026-06'.
export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

// Rows (any type) whose date falls in the given month key.
export function transactionsForMonth(transactions, key) {
  return transactions.filter((t) => monthKey(t.date) === key);
}

// Spending totals by category slug, from spending rows only.
// Income rows (category 'income') are never counted here.
export function sumByCategory(transactions) {
  const out = {};
  for (const t of transactions) {
    if (t.type !== 'spending') continue;
    out[t.category] = roundCents((out[t.category] ?? 0) + t.amount);
  }
  return out;
}

// Income, spending, money left and the savings rate for one month.
export function monthTotals(transactions, key) {
  const rows = transactionsForMonth(transactions, key);
  const income = roundCents(rows.filter((r) => r.type === 'income')
    .reduce((a, r) => a + r.amount, 0));
  const spending = roundCents(rows.filter((r) => r.type === 'spending')
    .reduce((a, r) => a + r.amount, 0));
  const left = roundCents(income - spending);
  const savingsRate = income > 0 ? roundCents((left / income) * 100) : 0;
  return { income, spending, left, savingsRate };
}

// Per-category status against its monthly limit.
export function categoryStatus(categories, spentByCat) {
  return categories.map((c) => {
    const spent = roundCents(spentByCat[c.slug] ?? 0);
    const remaining = roundCents(c.limit - spent);
    return {
      slug: c.slug, name: c.name, limit: c.limit, spent, remaining,
      over: spent > c.limit,
    };
  });
}

// A savings goal: whole-percent progress and months to go (rounds up).
// A goal already at target needs 0 months; with no monthly saving it never
// arrives (Infinity).
export function goalProgress(goal) {
  const pct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
  let monthsToGo;
  if (goal.saved >= goal.target) monthsToGo = 0;
  else if (goal.monthly <= 0) monthsToGo = Infinity;
  else monthsToGo = Math.ceil((goal.target - goal.saved) / goal.monthly);
  return { pct, monthsToGo };
}

// The debt mission's balance path over the dataset months: each month charges
// interest (rounded to whole dollars) and then takes the payment.
export function payoffPath(mission) {
  let balance = mission.opening;
  return MONTHS.map((m) => {
    const interest = Math.round(balance * mission.rate);
    const payment = mission.monthly;
    const close = balance + interest - payment;
    const row = { month: m.key, label: m.label, interest, payment, close };
    balance = close;
    return row;
  });
}

// Simulate paying a balance off from (startYear, startMonth). The first
// simulated payment is the month AFTER the start month (the start month's
// payment is already in the balance). Interest is rounded to whole dollars
// every simulated month, and the last payment is partial when the balance
// left is smaller than the monthly payment.
export function simulatePayoff(balance, monthly, rate, startYear, startMonth) {
  const startLabel = `${startYear}-${String(startMonth).padStart(2, '0')}`;
  if (balance <= 0) {
    return { months: 0, debtFree: startLabel, totalInterest: 0, finalPayment: 0 };
  }
  if (monthly <= 0) {
    return { months: Infinity, debtFree: null, totalInterest: Infinity, finalPayment: 0 };
  }
  let b = balance;
  let totalInterest = 0;
  let months = 0;
  let finalPayment = 0;
  while (b > 0 && months < 1200) {
    const interest = Math.round(b * rate);
    totalInterest += interest;
    const owed = b + interest;
    months += 1;
    if (monthly >= owed) {
      finalPayment = owed;
      b = 0;
    } else {
      b = owed - monthly;
      finalPayment = monthly;
    }
  }
  if (b > 0) {
    return { months: Infinity, debtFree: null, totalInterest: Infinity, finalPayment: 0 };
  }
  const index = (startYear * 12 + (startMonth - 1)) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return {
    months,
    debtFree: `${year}-${String(month).padStart(2, '0')}`,
    totalInterest,
    finalPayment,
  };
}

// Spending grouped by week of the month (days 1-7, 8-14, 15-21, 22-28, 29+).
// Only weeks with spending are returned.
export function weeklyTotals(transactions, key) {
  const rows = transactionsForMonth(transactions, key)
    .filter((r) => r.type === 'spending');
  const weeks = new Map();
  for (const r of rows) {
    const day = Number(r.date.slice(8, 10));
    const week = Math.min(5, Math.ceil(day / 7));
    weeks.set(week, roundCents((weeks.get(week) ?? 0) + r.amount));
  }
  const monthShort = key.slice(5, 7);
  const starts = { 1: 1, 2: 8, 3: 15, 4: 22, 5: 29 };
  const ends = { 1: 7, 2: 14, 3: 21, 4: 28, 5: 31 };
  return [...weeks.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([week, spent]) => ({
      week,
      label: `${starts[week]}–${ends[week]} ${monthName(monthShort)}`,
      spent,
    }));
}

function monthName(mm) {
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(mm) - 1];
}

// One row per month key, in order: income, spending, left, savings rate.
export function trendFigures(transactions, monthKeys) {
  return monthKeys.map((key) => {
    const t = monthTotals(transactions, key);
    const label = MONTHS.find((m) => m.key === key)?.label ?? key;
    return { key, label, ...t };
  });
}

// Whole months from (y1, m1) to (y2, m2).
export function monthsBetween(y1, m1, y2, m2) {
  return (y2 - y1) * 12 + (m2 - m1);
}
