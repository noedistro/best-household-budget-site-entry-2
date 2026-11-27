// The Hearth Ledger — money-math tests (TDD: written before the implementation).
// Every figure below comes from PLAN.md §3; the tests compute the sums from
// app/data.js and assert them against the plan, so a mistyped transaction fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOUSEHOLD, MONTHS, CATEGORIES, TRANSACTIONS, BILLS, GOALS, MISSION,
} from '../app/data.js';
import {
  monthKey, transactionsForMonth, sumByCategory, monthTotals, categoryStatus,
  goalProgress, payoffPath, weeklyTotals, trendFigures, roundCents,
  simulatePayoff, monthsBetween,
} from '../app/budgetMath.js';

const MONTH_KEYS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const EXPECTED_SPENT = {
  '2026-06': 4912, '2026-07': 4845, '2026-08': 4723,
  '2026-09': 4681, '2026-10': 4787, '2026-11': 4635,
};
const EXPECTED_LEFT = {
  '2026-06': 1108, '2026-07': 1175, '2026-08': 1297,
  '2026-09': 1339, '2026-10': 1233, '2026-11': 1385,
};
const EXPECTED_CATEGORY = {
  '2026-06': { groceries: 612, housing: 1480, transport: 534, utilities: 402, dining: 238, kids: 486, health: 296, fun: 428, clothing: 176, debt: 260 },
  '2026-07': { groceries: 621, housing: 1480, transport: 508, utilities: 396, dining: 204, kids: 472, health: 284, fun: 425, clothing: 195, debt: 260 },
  '2026-08': { groceries: 594, housing: 1480, transport: 496, utilities: 384, dining: 188, kids: 458, health: 276, fun: 412, clothing: 175, debt: 260 },
  '2026-09': { groceries: 585, housing: 1480, transport: 512, utilities: 388, dining: 212, kids: 445, health: 268, fun: 386, clothing: 145, debt: 260 },
  '2026-10': { groceries: 562, housing: 1480, transport: 486, utilities: 402, dining: 178, kids: 512, health: 295, fun: 402, clothing: 210, debt: 260 },
  '2026-11': { groceries: 591, housing: 1480, transport: 498, utilities: 376, dining: 196, kids: 468, health: 312, fun: 358, clothing: 96, debt: 260 },
};

test('every transaction has a valid date, category, type and amount', () => {
  const slugs = new Set(CATEGORIES.map((c) => c.slug));
  for (const t of TRANSACTIONS) {
    assert.match(t.date, /^\d{4}-\d{2}-\d{2}$/, `bad date ${t.date}`);
    if (t.type === 'spending') {
      assert.ok(slugs.has(t.category), `unknown category ${t.category}`);
    } else {
      assert.equal(t.category, 'income', 'income rows carry category income');
    }
    assert.ok(t.type === 'spending' || t.type === 'income', `bad type ${t.type}`);
    assert.equal(typeof t.amount, 'number');
    assert.ok(t.amount > 0, `amount must be positive, got ${t.amount}`);
    assert.equal(roundCents(t.amount), t.amount, `amount not in cents: ${t.amount}`);
    assert.ok(t.payee.length > 0, 'payee must not be empty');
  }
  assert.ok(TRANSACTIONS.length >= 100, `expected ~108 rows, got ${TRANSACTIONS.length}`);
});

test('monthKey derives the month from a date', () => {
  assert.equal(monthKey('2026-06-03'), '2026-06');
  assert.equal(monthKey('2026-11-28'), '2026-11');
});

test('each month has income rows summing to $6,020', () => {
  for (const key of MONTH_KEYS) {
    const rows = transactionsForMonth(TRANSACTIONS, key);
    const income = rows.filter((r) => r.type === 'income');
    assert.equal(income.length, 2, `${key} should have exactly 2 income rows`);
    const sum = roundCents(income.reduce((a, r) => a + r.amount, 0));
    assert.equal(sum, 6020, `${key} income`);
  }
});

test('each month spending rows sum to the plan total', () => {
  for (const key of MONTH_KEYS) {
    const rows = transactionsForMonth(TRANSACTIONS, key);
    const spent = roundCents(rows.filter((r) => r.type === 'spending')
      .reduce((a, r) => a + r.amount, 0));
    assert.equal(spent, EXPECTED_SPENT[key], `${key} spent`);
  }
});

test('each category sums to its plan total every month', () => {
  for (const key of MONTH_KEYS) {
    const byCat = sumByCategory(transactionsForMonth(TRANSACTIONS, key));
    for (const [slug, expected] of Object.entries(EXPECTED_CATEGORY[key])) {
      assert.equal(roundCents(byCat[slug] ?? 0), expected, `${key} ${slug}`);
    }
  }
});

test('monthTotals: left and savings rate match the plan', () => {
  const expectedRate = {
    '2026-06': 18.4, '2026-07': 19.5, '2026-08': 21.5,
    '2026-09': 22.2, '2026-10': 20.5, '2026-11': 23.0,
  };
  for (const key of MONTH_KEYS) {
    const t = monthTotals(TRANSACTIONS, key);
    assert.equal(t.income, 6020);
    assert.equal(t.spending, EXPECTED_SPENT[key]);
    assert.equal(t.left, EXPECTED_LEFT[key]);
    assert.ok(Math.abs(t.savingsRate - expectedRate[key]) < 0.05, `${key} rate ${t.savingsRate}`);
  }
});

test('6-month totals reconcile', () => {
  const all = TRANSACTIONS.filter((r) => r.type === 'spending');
  const spent = roundCents(all.reduce((a, r) => a + r.amount, 0));
  assert.equal(spent, 28583);
  const income = roundCents(TRANSACTIONS.filter((r) => r.type === 'income')
    .reduce((a, r) => a + r.amount, 0));
  assert.equal(income, 36120);
  assert.equal(roundCents(income - spent), 7537);
});

test('bills are a subset of the spending rows and total $1,967 a month', () => {
  assert.equal(BILLS.length, 8);
  const billTotal = roundCents(BILLS.reduce((a, b) => a + b.amount, 0));
  assert.equal(billTotal, 1967);
  for (const key of MONTH_KEYS) {
    const rows = transactionsForMonth(TRANSACTIONS, key);
    for (const bill of BILLS) {
      const match = rows.filter((r) => r.type === 'spending'
        && r.amount === bill.amount
        && r.category === bill.category);
      assert.ok(match.length >= 1, `${key}: no spending row for bill ${bill.slug} $${bill.amount}`);
    }
  }
});

test('bill-to-category mapping: rent is the whole housing total; utilities other is exact', () => {
  const otherUtilities = {
    '2026-06': 34, '2026-07': 28, '2026-08': 16,
    '2026-09': 20, '2026-10': 34, '2026-11': 8,
  };
  for (const key of MONTH_KEYS) {
    const byCat = sumByCategory(transactionsForMonth(TRANSACTIONS, key));
    assert.equal(roundCents(byCat.housing), 1480, `${key} housing is rent alone`);
    const utilityBills = BILLS.filter((b) => b.category === 'utilities')
      .reduce((a, b) => a + b.amount, 0);
    assert.equal(roundCents(utilityBills), 368, 'utilities bills total');
    assert.equal(roundCents(byCat.utilities - utilityBills), otherUtilities[key], `${key} other utilities`);
  }
});

test('categoryStatus flags over-limit categories', () => {
  const status = categoryStatus(CATEGORIES, EXPECTED_CATEGORY['2026-11']);
  const groceries = status.find((s) => s.slug === 'groceries');
  assert.equal(groceries.spent, 591);
  assert.equal(groceries.limit, 540);
  assert.equal(groceries.over, true);
  assert.equal(groceries.remaining, -51);
  const housing = status.find((s) => s.slug === 'housing');
  assert.equal(housing.over, false);
  assert.equal(housing.remaining, 0);
  const clothing = status.find((s) => s.slug === 'clothing');
  assert.equal(clothing.spent, 96);
  assert.equal(clothing.remaining, 84);
});

test('goals reconcile: starting balance + months × monthly = saved', () => {
  // Nov saved is Jun starting balance + 5 monthly contributions.
  const starts = { emergency: 2680, holiday: 400, bikes: 10 };
  for (const goal of GOALS.filter((g) => g.slug !== 'debt')) {
    const expected = starts[goal.slug] + 5 * goal.monthly;
    assert.equal(goal.saved, expected, `${goal.slug} saved`);
    assert.equal(goal.started, starts[goal.slug], `${goal.slug} starting balance`);
  }
  const p = goalProgress(GOALS.find((g) => g.slug === 'emergency'));
  assert.equal(p.pct, 58);
  assert.equal(p.monthsToGo, 11); // (7200-4180)/300 = 10.07, rounds up to 11
});

test('goalProgress: percent and months-to-go round up', () => {
  assert.deepEqual(goalProgress({ target: 7200, saved: 4180, monthly: 300 }),
    { pct: 58, monthsToGo: 11 });
  assert.deepEqual(goalProgress({ target: 2400, saved: 1150, monthly: 150 }),
    { pct: 48, monthsToGo: 9 });
  assert.deepEqual(goalProgress({ target: 520, saved: 310, monthly: 60 }),
    { pct: 60, monthsToGo: 4 });
  // Already at target: 100% and 0 months to go.
  assert.deepEqual(goalProgress({ target: 500, saved: 500, monthly: 50 }),
    { pct: 100, monthsToGo: 0 });
  // No monthly saving: never reaches the target.
  assert.deepEqual(goalProgress({ target: 500, saved: 100, monthly: 0 }),
    { pct: 20, monthsToGo: Infinity });
});

test('debt mission path matches the plan (interest rounded to whole dollars)', () => {
  const path = payoffPath(MISSION);
  assert.deepEqual(path.map((p) => p.close), [5221, 5039, 4855, 4668, 4478, 4285]);
  assert.deepEqual(path.map((p) => p.interest), [81, 78, 76, 73, 70, 67]);
  assert.equal(MISSION.opening, 5400);
  assert.equal(MISSION.monthly, 260);
  assert.equal(5400 - 4285, 1115, 'paid off in 6 months');
});

test('simulatePayoff: extra payment brings the debt-free date forward', () => {
  const base = simulatePayoff(4285, 260, 0.015, 2026, 11);
  assert.ok(base.months > 12, `base payoff takes ${base.months} months`);
  const faster = simulatePayoff(4285, 400, 0.015, 2026, 11);
  assert.ok(faster.months < base.months, 'extra payment shortens the payoff');
  assert.ok(faster.totalInterest < base.totalInterest, 'extra payment saves interest');
  // A payment larger than the balance finishes in one month.
  const one = simulatePayoff(4285, 5000, 0.015, 2026, 11);
  assert.equal(one.months, 1);
  assert.equal(one.finalPayment, 4349); // 4285 + 64 interest, rounded
  // Zero payment never pays it off.
  const zero = simulatePayoff(4285, 0, 0.015, 2026, 11);
  assert.equal(zero.months, Infinity);
});

test('weekly totals sum to the month total', () => {
  for (const key of MONTH_KEYS) {
    const weeks = weeklyTotals(TRANSACTIONS, key);
    const sum = roundCents(weeks.reduce((a, w) => a + w.spent, 0));
    assert.equal(sum, EXPECTED_SPENT[key], `${key} weekly sum`);
    assert.ok(weeks.length >= 4 && weeks.length <= 5, `${key} has 4-5 weeks`);
  }
});

test('trendFigures: six months in order with falling spending trend', () => {
  const trends = trendFigures(TRANSACTIONS, MONTH_KEYS);
  assert.equal(trends.length, 6);
  assert.deepEqual(trends.map((t) => t.key), MONTH_KEYS);
  assert.equal(trends[5].spending, 4635);
  assert.equal(trends[0].spending, 4912);
  assert.ok(trends[5].left > trends[0].left, 'November leaves more than June');
});

test('roundCents rounds half-cents and long decimals', () => {
  assert.equal(roundCents(10.005), 10.01);
  assert.equal(roundCents(10.004), 10.0);
  assert.equal(roundCents(0.1 + 0.2), 0.3);
  assert.equal(roundCents(-5.555), -5.55);
});

test('edge cases: empty input never crashes', () => {
  assert.deepEqual(transactionsForMonth([], '2026-06'), []);
  assert.deepEqual(sumByCategory([]), {});
  assert.deepEqual(monthTotals([], '2026-06'),
    { income: 0, spending: 0, left: 0, savingsRate: 0 });
  assert.deepEqual(weeklyTotals([], '2026-06'), []);
  assert.deepEqual(categoryStatus(CATEGORIES, {}).map((s) => s.spent),
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(simulatePayoff(0, 260, 0.015, 2026, 11),
    { months: 0, debtFree: '2026-11', totalInterest: 0, finalPayment: 0 });
});

test('edge cases: a month with no rows, a category with no spending', () => {
  const rows = transactionsForMonth(TRANSACTIONS, '2026-12');
  assert.deepEqual(rows, []);
  const byCat = sumByCategory(rows);
  assert.equal(byCat.groceries ?? 0, 0);
  const t = monthTotals(TRANSACTIONS, '2026-12');
  assert.equal(t.spending, 0);
  assert.equal(t.left, 0);
});

test('monthsBetween counts whole months', () => {
  assert.equal(monthsBetween(2026, 6, 2026, 11), 5);
  assert.equal(monthsBetween(2026, 11, 2027, 6), 7);
  assert.equal(monthsBetween(2026, 11, 2026, 11), 0);
});

test('household and months metadata are complete', () => {
  assert.equal(HOUSEHOLD.name, 'The Okafor household');
  assert.equal(HOUSEHOLD.town, 'Millbrook');
  assert.equal(MONTHS.length, 6);
  assert.equal(MONTHS[0].key, '2026-06');
  assert.equal(MONTHS[5].key, '2026-11');
  assert.equal(CATEGORIES.length, 10);
  assert.equal(BILLS.length, 8);
  assert.equal(GOALS.length, 4);
});
