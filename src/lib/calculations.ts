/**
 * Pure expense math. Every amount is an integer number of cents, so sums are exact.
 * This file has no runtime imports so it can be unit-tested directly with `node --test`.
 */
import type { Cents, Debt, Expense, Settlement, Share } from './types';

/** Parse user input like "12", "12.5", "1,234.56" into cents. Returns null when invalid. */
export function parseAmount(input: string): Cents | null {
  const cleaned = input.replace(/,/g, '').trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned) && !/^\.\d{1,2}$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const cents = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Cents -> "1234.50" (no currency symbol). */
export function centsToInput(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/**
 * Split `total` equally between participants. Leftover cents (when the total is not
 * divisible) go one each to the first participants, so shares always sum to `total`.
 */
export function splitEqually(total: Cents, participantIds: string[]): Share[] {
  if (participantIds.length === 0) return [];
  const n = participantIds.length;
  const base = Math.floor(total / n);
  const remainder = total - base * n;
  return participantIds.map((memberId, i) => ({
    memberId,
    amount: base + (i < remainder ? 1 : 0),
  }));
}

export function sumShares(shares: Share[]): Cents {
  return shares.reduce((s, x) => s + x.amount, 0);
}

export type SplitValidation = { ok: true } | { ok: false; error: string };

export function validateSplit(total: Cents, shares: Share[]): SplitValidation {
  if (total <= 0) return { ok: false, error: 'Amount must be greater than zero.' };
  if (shares.length === 0) return { ok: false, error: 'Choose at least one participant.' };
  if (shares.some((s) => s.amount < 0)) return { ok: false, error: 'Shares cannot be negative.' };
  const sum = sumShares(shares);
  if (sum !== total) {
    const diff = total - sum;
    return {
      ok: false,
      error:
        diff > 0
          ? `Shares are ${centsToInput(diff)} short of the total.`
          : `Shares exceed the total by ${centsToInput(-diff)}.`,
    };
  }
  return { ok: true };
}

/**
 * Net balance per member: positive = others owe them, negative = they owe others.
 * paid - owed, adjusted by recorded settlements. Sum of all balances is always 0.
 */
export function computeNetBalances(
  memberIds: string[],
  expenses: Expense[],
  settlements: Settlement[],
): Record<string, Cents> {
  const net: Record<string, Cents> = {};
  for (const id of memberIds) net[id] = 0;
  const add = (id: string, v: Cents) => {
    net[id] = (net[id] ?? 0) + v;
  };
  for (const e of expenses) {
    add(e.paidBy, e.amount);
    for (const s of e.shares) add(s.memberId, -s.amount);
  }
  for (const st of settlements) {
    add(st.from, st.amount); // payer reduces what they owe
    add(st.to, -st.amount); // receiver is owed less
  }
  return net;
}

/**
 * Direct "who owes whom" from the raw expenses: each participant owes the payer their share,
 * netted per pair and reduced by settlements between that pair.
 */
export function computePairwiseDebts(expenses: Expense[], settlements: Settlement[]): Debt[] {
  // key "a|b" with a<b; positive value means a owes b
  const pair: Record<string, Cents> = {};
  const addDebt = (debtor: string, creditor: string, amount: Cents) => {
    if (debtor === creditor || amount === 0) return;
    const [a, b] = debtor < creditor ? [debtor, creditor] : [creditor, debtor];
    const key = `${a}|${b}`;
    pair[key] = (pair[key] ?? 0) + (debtor === a ? amount : -amount);
  };
  for (const e of expenses) {
    for (const s of e.shares) addDebt(s.memberId, e.paidBy, s.amount);
  }
  for (const st of settlements) addDebt(st.to, st.from, st.amount); // a payment reverses debt
  const debts: Debt[] = [];
  for (const [key, v] of Object.entries(pair)) {
    if (v === 0) continue;
    const [a, b] = key.split('|');
    debts.push(v > 0 ? { from: a, to: b, amount: v } : { from: b, to: a, amount: -v });
  }
  return cancelCycles(debts).sort((x, y) => y.amount - x.amount || x.from.localeCompare(y.from));
}

/**
 * Remove circular debts (A→B→C→A) by subtracting the smallest edge along each cycle.
 * Every member's net balance is unchanged; only redundant round-trips disappear. This matters
 * after settlements made via simplified suggestions, which can leave cycles in the pair graph.
 */
export function cancelCycles(input: Debt[]): Debt[] {
  const debts = input.map((d) => ({ ...d }));
  for (;;) {
    const cycle = findCycle(debts);
    if (!cycle) break;
    const min = Math.min(...cycle.map((d) => d.amount));
    for (const d of cycle) d.amount -= min;
    for (let i = debts.length - 1; i >= 0; i--) if (debts[i].amount === 0) debts.splice(i, 1);
  }
  return debts;
}

function findCycle(debts: Debt[]): Debt[] | null {
  const out = new Map<string, Debt[]>();
  for (const d of debts) out.set(d.from, [...(out.get(d.from) ?? []), d]);
  const state = new Map<string, 1 | 2>(); // 1 = on stack, 2 = done
  const stack: Debt[] = [];
  const visit = (node: string): Debt[] | null => {
    state.set(node, 1);
    for (const edge of out.get(node) ?? []) {
      const s = state.get(edge.to);
      if (s === 1) {
        const start = stack.findIndex((e) => e.from === edge.to);
        return [...stack.slice(start === -1 ? stack.length : start), edge];
      }
      if (s === undefined) {
        stack.push(edge);
        const found = visit(edge.to);
        if (found) return found;
        stack.pop();
      }
    }
    state.set(node, 2);
    return null;
  };
  for (const node of out.keys()) {
    if (!state.has(node)) {
      const c = visit(node);
      if (c) return c;
    }
  }
  return null;
}

/**
 * Minimise the number of payments: repeatedly match the largest debtor with the largest
 * creditor. Produces at most (n - 1) transfers and settles every balance exactly.
 */
export function simplifyDebts(net: Record<string, Cents>): Debt[] {
  const debtors = Object.entries(net)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, amt: -v }));
  const creditors = Object.entries(net)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, amt: v }));
  const result: Debt[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));
    creditors.sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));
    const d = debtors[0];
    const c = creditors[0];
    const amt = Math.min(d.amt, c.amt);
    result.push({ from: d.id, to: c.id, amount: amt });
    d.amt -= amt;
    c.amt -= amt;
    if (d.amt === 0) debtors.shift();
    if (c.amt === 0) creditors.shift();
  }
  return result;
}

/** How much a member paid in total across expenses. */
export function totalPaidBy(memberId: string, expenses: Expense[]): Cents {
  return expenses.filter((e) => e.paidBy === memberId).reduce((s, e) => s + e.amount, 0);
}

/** A member's own share of expenses (their consumption). */
export function totalShareOf(memberId: string, expenses: Expense[]): Cents {
  let t = 0;
  for (const e of expenses) for (const s of e.shares) if (s.memberId === memberId) t += s.amount;
  return t;
}
