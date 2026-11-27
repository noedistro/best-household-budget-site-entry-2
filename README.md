# The Hearth Ledger — Okafor Family Budget

[![best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/noedistro/best-household-budget-site-entry-2/rank.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/noedistro/best-household-budget-site-entry-2/reward.svg)](https://make.fun/c/best-household-budget-site-20261126-1457)

A household budget site for the fictional Okafor family of Millbrook — six months of real, reconciling figures, a debt-free mission, and tools that do what they say. An entry for [best-household-budget-site-20261126-1457](https://make.fun/c/best-household-budget-site-20261126-1457) on make.fun.

## The household

Amara Okafor (hospital nurse) and Chidi Okafor (secondary-school teacher), with Ada, 11, and Obi, 7, in Millbrook. Income is $6,020 a month. In November 2026 they spent $4,635, left $1,385, and saved 23.0% — the best month of the six. Over six months they spent $28,583 of $36,120 and left $7,537.

## The mission

A store card stood at $5,400 in June 2026. Six months of $260 payments later it is $4,285 — $1,115 paid off. The site carries the mission on its cover: the balance curve, the payoff date (July 2028 at $260 a month), and a planner that shows what paying more does (at $400 a month the card is gone in November 2027, saving $250 of interest).

## The pages

Eight pages, each reached by a link in the header:

- **Dashboard** — this month in numbers, the mission curve, where the money went, what needs attention, and the goals.
- **Transactions** — every row of spending for the month, with a month switcher, a category filter, a search box, sorting, and a form to add a row.
- **Budgets** — the ten monthly limits against what was spent, with a limit you can change and figures that move at once.
- **Goals** — four savings goals with progress and months to go; add savings to any of them.
- **Bills** — the eight monthly bills, which are paid and which are overdue (the phone and the bus pass slipped in November: $170 still to pay).
- **Planner** — the debt-free planner: try a monthly payment and see the debt-free date, the interest and the total paid.
- **Trends** — six months side by side, with spending bars and the savings-rate line.
- **Reports** — the month in brief, six months together, and a print button.

## The figures

Every figure is invented and every figure adds up. The dataset (app/data.js) holds about 126 transactions across June to November 2026: two pays, eight bills and the rest of the spending each month. The bills are a subset of the spending, not extra spending — a bill row is the charge when it arrives, and "paid" is a separate settlement flag. The $260 debt payment is already inside monthly spending. The debt path charges 1.5% interest a month, rounded to whole dollars. The tests (tests/) prove the reconciliation: monthly totals, category sums, bill subsets, goal progress and the payoff path.

## Run it

Node.js 22 or later, no install, no build step:

```
node serve.ts
```

Then open http://localhost:8080. To hand the site in:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The tests run with `node --test tests/*.test.mjs` (the browser tests drive the real site in headless Chromium over CDP).

## License

MIT. See LICENSE.
