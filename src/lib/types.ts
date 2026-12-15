/** All money values are stored as integer minor units (cents/paise) to keep math exact. */
export type Cents = number;

export const GROUP_CATEGORIES = ['Travel', 'Roommates', 'Food', 'Events'] as const;
export type GroupCategory = (typeof GROUP_CATEGORIES)[number];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Rent',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Transport',
  'Other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type SplitType = 'equal' | 'custom';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  currency: string;
  avatarColor: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
}

export interface Group {
  id: string;
  name: string;
  category: GroupCategory;
  members: Member[];
  createdAt: string;
}

export interface Share {
  memberId: string;
  amount: Cents;
}

export interface Expense {
  id: string;
  groupId: string;
  title: string;
  amount: Cents;
  paidBy: string;
  splitType: SplitType;
  shares: Share[];
  category: ExpenseCategory;
  date: string; // ISO
  notes?: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  from: string; // member who paid back
  to: string; // member who received
  amount: Cents;
  date: string;
}

export interface UserData {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
}

export interface Debt {
  from: string;
  to: string;
  amount: Cents;
}
