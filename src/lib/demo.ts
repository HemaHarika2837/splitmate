import { splitEqually } from './calculations';
import type { Expense, ExpenseCategory, Group, Settlement, Share, UserData } from './types';

export const DEMO_EMAIL = 'demo@splitmate.app';
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_USER_ID = 'demo-user';

/** Builds realistic sample data spread over the last few months, relative to `now`. */
export function buildDemoData(now = new Date()): UserData {
  const me = DEMO_USER_ID;
  const daysAgo = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    d.setHours(12, 0, 0, 0);
    return d.toISOString();
  };

  const groups: Group[] = [
    {
      id: 'g-goa',
      name: 'Goa Trip',
      category: 'Travel',
      createdAt: daysAgo(120),
      members: [
        { id: me, name: 'Alex Morgan' },
        { id: 'm-priya', name: 'Priya' },
        { id: 'm-rahul', name: 'Rahul' },
        { id: 'm-sam', name: 'Sam' },
      ],
    },
    {
      id: 'g-flat',
      name: 'Flat 4B',
      category: 'Roommates',
      createdAt: daysAgo(150),
      members: [
        { id: me, name: 'Alex Morgan' },
        { id: 'm-neha', name: 'Neha' },
        { id: 'm-arjun', name: 'Arjun' },
      ],
    },
    {
      id: 'g-dinner',
      name: 'Friday Dinners',
      category: 'Food',
      createdAt: daysAgo(90),
      members: [
        { id: me, name: 'Alex Morgan' },
        { id: 'm-priya2', name: 'Priya' },
        { id: 'm-kabir', name: 'Kabir' },
      ],
    },
  ];

  let n = 0;
  const e = (
    groupId: string,
    title: string,
    rupees: number,
    paidBy: string,
    participants: string[],
    category: ExpenseCategory,
    ago: number,
    custom?: Share[],
  ): Expense => {
    const amount = Math.round(rupees * 100);
    return {
      id: `e-demo-${++n}`,
      groupId,
      title,
      amount,
      paidBy,
      splitType: custom ? 'custom' : 'equal',
      shares: custom ?? splitEqually(amount, participants),
      category,
      date: daysAgo(ago),
      createdAt: daysAgo(ago),
    };
  };

  const goa = [me, 'm-priya', 'm-rahul', 'm-sam'];
  const flat = [me, 'm-neha', 'm-arjun'];
  const dinner = [me, 'm-priya2', 'm-kabir'];

  const expenses: Expense[] = [
    e('g-flat', 'Rent – month 1', 36000, me, flat, 'Rent', 140),
    e('g-flat', 'Electricity bill', 2850, 'm-neha', flat, 'Utilities', 128),
    e('g-flat', 'Rent – month 2', 36000, 'm-arjun', flat, 'Rent', 110),
    e('g-flat', 'Wi‑Fi', 999, me, flat, 'Utilities', 100),
    e('g-goa', 'Flight tickets', 24800, me, goa, 'Travel', 85),
    e('g-goa', 'Beach villa', 18000, 'm-priya', goa, 'Travel', 80),
    e('g-goa', 'Seafood dinner', 4320.5, 'm-rahul', goa, 'Food', 79),
    e('g-goa', 'Scooter rental', 2400, 'm-sam', ['m-sam', 'm-rahul', me], 'Transport', 78),
    e('g-goa', 'Water sports', 7500, me, goa, 'Entertainment', 77, [
      { memberId: me, amount: 150000 },
      { memberId: 'm-priya', amount: 300000 },
      { memberId: 'm-rahul', amount: 150000 },
      { memberId: 'm-sam', amount: 150000 },
    ]),
    e('g-dinner', 'Sushi night', 3600, 'm-kabir', dinner, 'Food', 60),
    e('g-flat', 'Rent – month 3', 36000, me, flat, 'Rent', 75),
    e('g-flat', 'Groceries', 3245.75, 'm-arjun', flat, 'Shopping', 45),
    e('g-dinner', 'Pizza & drinks', 2750, 'm-kabir', dinner, 'Food', 32),
    e('g-flat', 'Electricity bill', 3120, me, flat, 'Utilities', 20),
    e('g-dinner', 'Thai place', 4185, 'm-priya2', dinner, 'Food', 11),
    e('g-flat', 'Cleaning supplies', 860, 'm-neha', flat, 'Shopping', 6),
    e('g-dinner', 'Movie tickets', 1350, me, dinner, 'Entertainment', 3),
  ];

  const settlements: Settlement[] = [
    { id: 's-demo-1', groupId: 'g-flat', from: 'm-neha', to: me, amount: 1000000, date: daysAgo(70) },
    { id: 's-demo-2', groupId: 'g-goa', from: me, to: 'm-priya', amount: 200000, date: daysAgo(60) },
  ];

  return { groups, expenses, settlements };
}
