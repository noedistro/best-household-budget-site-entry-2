// The Hearth Ledger — the dataset for the fictional Okafor household.
// Every figure below is invented for June–November 2026 and reconciles by
// construction. Income is $6,020 a month (Amara $3,240 + Chidi $2,780).
// Category totals per month are the sums of that month's spending rows.
// The eight bills are a subset of the spending rows, not extra spending:
// a bill row is the charge when the bill arrives, and "paid" records whether
// the household has settled it — the two November bills flagged unpaid are
// recorded as spending and shown as overdue, with $170 still to pay.
// The debt payment ($260 a month) is a spending row in the Debt payoff
// category, so it is already inside monthly spending, never on top of it.
// In-site "today" is 28 November 2026.

export const HOUSEHOLD = {
  name: 'The Okafor household',
  members: 'Amara Okafor (hospital nurse) and Chidi Okafor (secondary-school teacher), with Ada, 11, and Obi, 7',
  town: 'Millbrook',
  todayLabel: '28 Nov 2026',
  todayDay: 28,
};

export const MONTHS = [
  { key: '2026-06', label: 'June 2026', year: 2026, month: 6 },
  { key: '2026-07', label: 'July 2026', year: 2026, month: 7 },
  { key: '2026-08', label: 'August 2026', year: 2026, month: 8 },
  { key: '2026-09', label: 'September 2026', year: 2026, month: 9 },
  { key: '2026-10', label: 'October 2026', year: 2026, month: 10 },
  { key: '2026-11', label: 'November 2026', year: 2026, month: 11 },
];

export const CATEGORIES = [
  { slug: 'groceries', name: 'Groceries', limit: 540, note: 'The big shop lands in the first week; the second shop tops it up.' },
  { slug: 'housing', name: 'Housing', limit: 1480, note: 'Rent is fixed, so this limit is the rent itself.' },
  { slug: 'transport', name: 'Transport', limit: 520, note: 'Fuel, the bus pass and the garage — one big service a month.' },
  { slug: 'utilities', name: 'Utilities', limit: 420, note: 'Five bills plus a small top-up; the phone is the one that slips.' },
  { slug: 'dining', name: 'Dining out', limit: 160, note: 'One family meal out a month, sometimes two.' },
  { slug: 'kids', name: 'Kids & school', limit: 480, note: 'School fund plus clothes and books for Ada and Obi.' },
  { slug: 'health', name: 'Health', limit: 320, note: 'Pharmacy, the gym and one check-up most months.' },
  { slug: 'fun', name: 'Fun & treats', limit: 420, note: 'Theatre, cinema and the streaming the kids will not give up.' },
  { slug: 'clothing', name: 'Clothing', limit: 180, note: 'One proper shop a month, never more.' },
  { slug: 'debt', name: 'Debt payoff', limit: 260, note: 'The card payment, every month without fail — the mission.' },
];

// The eight recurring bills. Each is also a transaction row (see TRANSACTIONS),
// so the $1,967 monthly total is part of monthly spending, not on top of it.
// `unpaidIn` lists the months a bill is still unpaid: only November's phone
// and bus pass are overdue on 28 Nov (7 and 3 days overdue; $170 still to pay).
export const BILLS = [
  { slug: 'rent', name: 'Rent', amount: 1480.00, dueDay: 1, category: 'housing', unpaidIn: [] },
  { slug: 'gym', name: 'Gym', amount: 45.00, dueDay: 5, category: 'health', unpaidIn: [] },
  { slug: 'electricity', name: 'Electricity', amount: 132.00, dueDay: 9, category: 'utilities', unpaidIn: [] },
  { slug: 'internet', name: 'Internet', amount: 68.00, dueDay: 12, category: 'utilities', unpaidIn: [] },
  { slug: 'streaming', name: 'Streaming', amount: 18.00, dueDay: 15, category: 'utilities', unpaidIn: [] },
  { slug: 'water', name: 'Water', amount: 54.00, dueDay: 18, category: 'utilities', unpaidIn: [] },
  { slug: 'phone', name: 'Phone ×2', amount: 96.00, dueDay: 21, category: 'utilities', unpaidIn: ['2026-11'] },
  { slug: 'bus', name: 'Bus pass', amount: 74.00, dueDay: 25, category: 'transport', unpaidIn: ['2026-11'] },
];

// Savings goals. `started` is the June opening balance; each month adds
// `monthly`, so November saved = started + 5 × monthly. The debt goal is
// tracked separately by MISSION (its "saved" is the amount paid off).
export const GOALS = [
  { slug: 'emergency', name: 'Emergency fund', target: 7200, saved: 4180, monthly: 300, started: 2680, note: 'First, always: three months of rent and bills, so one bad month never becomes a crisis.' },
  { slug: 'debt', name: 'Debt-free mission', target: 5400, saved: 1115, monthly: 260, started: 0, note: 'The store card: $5,400 in June, $4,285 left in November — $1,115 paid off in six months.' },
  { slug: 'holiday', name: 'Family holiday to the coast', target: 2400, saved: 1150, monthly: 150, started: 400, note: 'The fun one, saved for after the practical things are covered.' },
  { slug: 'bikes', name: 'New bikes for Ada and Obi', target: 520, saved: 310, monthly: 60, started: 10, note: 'Two bikes before spring, bought outright — never on the card again.' },
];

// The debt mission: opening balance 1 June 2026, 1.5% monthly interest rounded
// to whole dollars, $260 paid every month. Balance path (tests enforce it):
// Jun $5,221, Jul $5,039, Aug $4,855, Sep $4,668, Oct $4,478, Nov $4,285.
export const MISSION = {
  opening: 5400,
  monthly: 260,
  rate: 0.015,
  startKey: '2026-06',
  name: 'Debt-free mission',
};

// Spending rows, in date order. Category totals per month (tests enforce):
// Jun $4,912, Jul $4,845, Aug $4,723, Sep $4,681, Oct $4,787, Nov $4,635.
// June — Groceries 612, Housing 1480, Transport 534, Utilities 402,
// Dining 238, Kids 486, Health 296, Fun 428, Clothing 176, Debt 260.
export const TRANSACTIONS = [
  { date: '2026-06-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-06-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-06-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-06-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 312.40 },
  { date: '2026-06-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 312.00 },
  { date: '2026-06-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-06-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 460.00 },
  { date: '2026-06-11', payee: 'The Copper Kettle', category: 'dining', type: 'spending', amount: 238.00 },
  { date: '2026-06-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-06-13', payee: 'Millbrook Theatre', category: 'fun', type: 'spending', amount: 428.00 },
  { date: '2026-06-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 251.00 },
  { date: '2026-06-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-06-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 176.00 },
  { date: '2026-06-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-06-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-06-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 299.60 },
  { date: '2026-06-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-06-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-06-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 174.00 },
  { date: '2026-06-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 34.00 },
  { date: '2026-06-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
  // July — Groceries 621, Housing 1480, Transport 508, Utilities 396,
  // Dining 204, Kids 472, Health 284, Fun 425, Clothing 195, Debt 260.
  { date: '2026-07-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-07-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-07-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-07-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 318.25 },
  { date: '2026-07-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 296.00 },
  { date: '2026-07-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-07-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 434.00 },
  { date: '2026-07-11', payee: 'Millbrook Pizza House', category: 'dining', type: 'spending', amount: 204.00 },
  { date: '2026-07-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-07-13', payee: 'Millbrook Cinema', category: 'fun', type: 'spending', amount: 425.00 },
  { date: '2026-07-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 239.00 },
  { date: '2026-07-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-07-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 195.00 },
  { date: '2026-07-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-07-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-07-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 302.75 },
  { date: '2026-07-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-07-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-07-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 176.00 },
  { date: '2026-07-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 28.00 },
  { date: '2026-07-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
  // August — Groceries 594, Housing 1480, Transport 496, Utilities 384,
  // Dining 188, Kids 458, Health 276, Fun 412, Clothing 175, Debt 260.
  { date: '2026-08-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-08-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-08-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-08-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 301.10 },
  { date: '2026-08-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 284.00 },
  { date: '2026-08-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-08-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 422.00 },
  { date: '2026-08-11', payee: 'Noodle Bar Millbrook', category: 'dining', type: 'spending', amount: 188.00 },
  { date: '2026-08-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-08-13', payee: 'Millbrook Theatre', category: 'fun', type: 'spending', amount: 412.00 },
  { date: '2026-08-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 231.00 },
  { date: '2026-08-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-08-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 175.00 },
  { date: '2026-08-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-08-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-08-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 292.90 },
  { date: '2026-08-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-08-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-08-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 174.00 },
  { date: '2026-08-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 16.00 },
  { date: '2026-08-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
  // September — Groceries 585, Housing 1480, Transport 512, Utilities 388,
  // Dining 212, Kids 445, Health 268, Fun 386, Clothing 145, Debt 260.
  { date: '2026-09-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-09-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-09-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-09-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 296.50 },
  { date: '2026-09-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 271.00 },
  { date: '2026-09-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-09-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 438.00 },
  { date: '2026-09-11', payee: 'The Copper Kettle', category: 'dining', type: 'spending', amount: 212.00 },
  { date: '2026-09-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-09-13', payee: 'Millbrook Cinema', category: 'fun', type: 'spending', amount: 386.00 },
  { date: '2026-09-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 223.00 },
  { date: '2026-09-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-09-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 145.00 },
  { date: '2026-09-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-09-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-09-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 288.50 },
  { date: '2026-09-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-09-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-09-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 174.00 },
  { date: '2026-09-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 20.00 },
  { date: '2026-09-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
  // October — Groceries 562, Housing 1480, Transport 486, Utilities 402,
  // Dining 178, Kids 512, Health 295, Fun 402, Clothing 210, Debt 260.
  { date: '2026-10-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-10-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-10-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-10-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 284.75 },
  { date: '2026-10-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 318.00 },
  { date: '2026-10-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-10-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 412.00 },
  { date: '2026-10-11', payee: 'Spice Corner', category: 'dining', type: 'spending', amount: 178.00 },
  { date: '2026-10-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-10-13', payee: 'Millbrook Theatre', category: 'fun', type: 'spending', amount: 402.00 },
  { date: '2026-10-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 250.00 },
  { date: '2026-10-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-10-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 210.00 },
  { date: '2026-10-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-10-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-10-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 277.25 },
  { date: '2026-10-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-10-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-10-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 194.00 },
  { date: '2026-10-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 34.00 },
  { date: '2026-10-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
  // November — Groceries 591, Housing 1480, Transport 498, Utilities 376,
  // Dining 196, Kids 468, Health 312, Fun 358, Clothing 96, Debt 260.
  // The phone (21st) and bus pass (25th) are overdue on 28 Nov.
  { date: '2026-11-01', payee: 'Millbrook Lettings', category: 'housing', type: 'spending', amount: 1480.00 },
  { date: '2026-11-03', payee: 'Amara Okafor — hospital pay', category: 'income', type: 'income', amount: 3240.00 },
  { date: '2026-11-05', payee: 'Millbrook Gym', category: 'health', type: 'spending', amount: 45.00 },
  { date: '2026-11-06', payee: "Marlow's Market", category: 'groceries', type: 'spending', amount: 298.20 },
  { date: '2026-11-07', payee: 'Millbrook School Fund', category: 'kids', type: 'spending', amount: 294.00 },
  { date: '2026-11-09', payee: 'Millbrook Energy', category: 'utilities', type: 'spending', amount: 132.00 },
  { date: '2026-11-10', payee: 'Millbrook Garage', category: 'transport', type: 'spending', amount: 424.00 },
  { date: '2026-11-11', payee: 'Millbrook Pizza House', category: 'dining', type: 'spending', amount: 196.00 },
  { date: '2026-11-12', payee: 'Millbrook Broadband', category: 'utilities', type: 'spending', amount: 68.00 },
  { date: '2026-11-13', payee: 'Millbrook Cinema', category: 'fun', type: 'spending', amount: 358.00 },
  { date: '2026-11-14', payee: 'Millbrook Pharmacy', category: 'health', type: 'spending', amount: 267.00 },
  { date: '2026-11-15', payee: 'Streamline', category: 'utilities', type: 'spending', amount: 18.00 },
  { date: '2026-11-16', payee: 'Thread & Needle', category: 'clothing', type: 'spending', amount: 96.00 },
  { date: '2026-11-17', payee: 'Millbrook Credit Union — card payment', category: 'debt', type: 'spending', amount: 260.00 },
  { date: '2026-11-18', payee: 'Millbrook Water', category: 'utilities', type: 'spending', amount: 54.00 },
  { date: '2026-11-19', payee: 'Greenleaf Grocers', category: 'groceries', type: 'spending', amount: 292.80 },
  { date: '2026-11-20', payee: 'Chidi Okafor — school pay', category: 'income', type: 'income', amount: 2780.00 },
  { date: '2026-11-21', payee: 'Millbrook Mobile', category: 'utilities', type: 'spending', amount: 96.00 },
  { date: '2026-11-22', payee: 'Millbrook Outfitters', category: 'kids', type: 'spending', amount: 174.00 },
  { date: '2026-11-24', payee: 'Gas Top-Up Millbrook', category: 'utilities', type: 'spending', amount: 8.00 },
  { date: '2026-11-25', payee: 'Millbrook Bus Co', category: 'transport', type: 'spending', amount: 74.00 },
];
