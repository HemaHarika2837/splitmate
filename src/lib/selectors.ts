import { computeNetBalances, computePairwiseDebts, simplifyDebts, totalShareOf } from './calculations';
import type { Cents, Debt, Expense, Group, Settlement, UserData } from './types';

export interface GroupSummary {
  group: Group;
  expenses: Expense[];
  settlements: Settlement[];
  total: Cents;
  net: Record<string, Cents>;
  pairwise: Debt[];
  simplified: Debt[];
  myNet: Cents;
}

export function summarizeGroup(group: Group, data: UserData, meId: string): GroupSummary {
  const expenses = data.expenses.filter((e) => e.groupId === group.id);
  const settlements = data.settlements.filter((s) => s.groupId === group.id);
  const net = computeNetBalances(
    group.members.map((m) => m.id),
    expenses,
    settlements,
  );
  return {
    group,
    expenses,
    settlements,
    total: expenses.reduce((s, e) => s + e.amount, 0),
    net,
    pairwise: computePairwiseDebts(expenses, settlements),
    simplified: simplifyDebts(net),
    myNet: net[meId] ?? 0,
  };
}

export interface OverallSummary {
  groups: GroupSummary[];
  totalExpenses: Cents;
  myShare: Cents;
  youOwe: Cents;
  owedToYou: Cents;
}

/** Owe/owed is summed per group: debts in different groups are separate obligations. */
export function summarizeAll(data: UserData, meId: string): OverallSummary {
  const groups = data.groups.map((g) => summarizeGroup(g, data, meId));
  let youOwe = 0;
  let owedToYou = 0;
  for (const g of groups) {
    if (g.myNet < 0) youOwe += -g.myNet;
    else owedToYou += g.myNet;
  }
  return {
    groups,
    totalExpenses: groups.reduce((s, g) => s + g.total, 0),
    myShare: totalShareOf(meId, data.expenses),
    youOwe,
    owedToYou,
  };
}

export function memberName(group: Group | undefined, id: string, meId?: string): string {
  if (meId && id === meId) return 'You';
  return group?.members.find((m) => m.id === id)?.name ?? 'Unknown';
}
