import { monthLabel } from './format';
import { EXPENSE_CATEGORIES, type Cents, type Expense, type ExpenseCategory } from './types';

/** Totals for the last `count` calendar months (oldest first), including empty months. */
export function monthlyTotals(
  expenses: Expense[],
  count: number,
  valueOf: (e: Expense) => Cents = (e) => e.amount,
  now = new Date(),
): { key: string; label: string; total: Cents }[] {
  const buckets: { key: string; label: string; total: Cents }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: monthLabel(d.getFullYear(), d.getMonth()),
      total: 0,
    });
  }
  for (const e of expenses) {
    const d = new Date(e.date);
    const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (b) b.total += valueOf(e);
  }
  return buckets;
}

export function categoryTotals(
  expenses: Expense[],
  valueOf: (e: Expense) => Cents = (e) => e.amount,
): { category: ExpenseCategory; total: Cents }[] {
  const map = new Map<ExpenseCategory, Cents>();
  for (const e of expenses) map.set(e.category, (map.get(e.category) ?? 0) + valueOf(e));
  return EXPENSE_CATEGORIES.map((c) => ({ category: c, total: map.get(c) ?? 0 }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);
}
