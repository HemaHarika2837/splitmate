import * as Crypto from 'expo-crypto';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { validateSplit } from '@/lib/calculations';
import { buildDemoData, DEMO_EMAIL, DEMO_PASSWORD, DEMO_USER_ID } from '@/lib/demo';
import { isValidEmail, uid } from '@/lib/format';
import { emptyData, storage } from '@/lib/storage';
import { avatarColors } from '@/lib/theme';
import type { Cents, Expense, Group, GroupCategory, Settlement, User, UserData } from '@/lib/types';

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
const OK: Result = { ok: true };

export type ExpenseInput = Omit<Expense, 'id' | 'createdAt'>;

interface AppContextValue {
  ready: boolean;
  user: User | null;
  data: UserData;
  // auth
  login(email: string, password: string): Promise<Result>;
  register(name: string, email: string, password: string): Promise<Result>;
  loginDemo(): Promise<void>;
  logout(): Promise<void>;
  updateProfile(patch: Partial<Pick<User, 'name' | 'email' | 'currency' | 'avatarColor'>>): Promise<Result>;
  changePassword(current: string, next: string): Promise<Result>;
  deleteAccount(): Promise<void>;
  resetData(): Promise<void>;
  // groups
  createGroup(name: string, category: GroupCategory, memberNames: string[]): Result & { id?: string };
  updateGroup(id: string, patch: Partial<Pick<Group, 'name' | 'category'>>): Result;
  addMember(groupId: string, name: string): Result;
  removeMember(groupId: string, memberId: string): Result;
  deleteGroup(id: string): void;
  // expenses
  saveExpense(input: ExpenseInput, id?: string): Result & { id?: string };
  deleteExpense(id: string): void;
  // settlements
  settle(groupId: string, from: string, to: string, amount: Cents): Result;
  deleteSettlement(id: string): void;
}

const AppContext = createContext<AppContextValue | null>(null);

const hash = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `splitmate:${s}`);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<UserData>(emptyData());
  const loadedFor = useRef<string | null>(null);

  // Initial load: users + session
  useEffect(() => {
    (async () => {
      const [u, session] = await Promise.all([storage.loadUsers(), storage.loadSession()]);
      setUsers(u);
      const current = u.find((x) => x.id === session) ?? null;
      if (current) {
        setData(await storage.loadData(current.id));
        loadedFor.current = current.id;
        setUser(current);
      }
      setReady(true);
    })();
  }, []);

  // Persist data whenever it changes for the signed-in user
  useEffect(() => {
    if (user && loadedFor.current === user.id) storage.saveData(user.id, data);
  }, [data, user]);

  const persistUsers = useCallback(async (next: User[]) => {
    setUsers(next);
    await storage.saveUsers(next);
  }, []);

  const startSession = useCallback(async (u: User) => {
    const d = await storage.loadData(u.id);
    loadedFor.current = u.id;
    setData(d);
    setUser(u);
    await storage.saveSession(u.id);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<Result> => {
      const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!found) return fail('No account found with this email.');
      if (found.passwordHash !== (await hash(password))) return fail('Incorrect password.');
      await startSession(found);
      return OK;
    },
    [users, startSession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<Result> => {
      if (name.trim().length < 2) return fail('Please enter your name.');
      if (!isValidEmail(email)) return fail('Please enter a valid email.');
      if (password.length < 6) return fail('Password must be at least 6 characters.');
      if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
        return fail('An account with this email already exists.');
      const u: User = {
        id: uid('u-'),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: await hash(password),
        currency: 'INR',
        avatarColor: avatarColors[users.length % avatarColors.length],
        createdAt: new Date().toISOString(),
      };
      await persistUsers([...users, u]);
      await storage.saveData(u.id, emptyData());
      await startSession(u);
      return OK;
    },
    [users, persistUsers, startSession],
  );

  const loginDemo = useCallback(async () => {
    let demo = users.find((u) => u.id === DEMO_USER_ID);
    if (!demo) {
      demo = {
        id: DEMO_USER_ID,
        name: 'Alex Morgan',
        email: DEMO_EMAIL,
        passwordHash: await hash(DEMO_PASSWORD),
        currency: 'INR',
        avatarColor: avatarColors[0],
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      await persistUsers([...users, demo]);
      await storage.saveData(demo.id, buildDemoData());
    }
    await startSession(demo);
  }, [users, persistUsers, startSession]);

  const logout = useCallback(async () => {
    loadedFor.current = null;
    setUser(null);
    setData(emptyData());
    await storage.saveSession(null);
  }, []);

  const updateProfile: AppContextValue['updateProfile'] = useCallback(
    async (patch) => {
      if (!user) return fail('Not signed in.');
      if (patch.name !== undefined && patch.name.trim().length < 2) return fail('Name is too short.');
      if (patch.email !== undefined) {
        if (!isValidEmail(patch.email)) return fail('Please enter a valid email.');
        const taken = users.some(
          (u) => u.id !== user.id && u.email.toLowerCase() === patch.email!.trim().toLowerCase(),
        );
        if (taken) return fail('That email is used by another account.');
      }
      const updated: User = {
        ...user,
        ...patch,
        name: patch.name?.trim() ?? user.name,
        email: patch.email?.trim().toLowerCase() ?? user.email,
      };
      await persistUsers(users.map((u) => (u.id === user.id ? updated : u)));
      setUser(updated);
      // keep the user's display name in sync inside their groups
      if (patch.name) {
        setData((d) => ({
          ...d,
          groups: d.groups.map((g) => ({
            ...g,
            members: g.members.map((m) => (m.id === user.id ? { ...m, name: updated.name } : m)),
          })),
        }));
      }
      return OK;
    },
    [user, users, persistUsers],
  );

  const changePassword = useCallback(
    async (current: string, next: string): Promise<Result> => {
      if (!user) return fail('Not signed in.');
      if (user.passwordHash !== (await hash(current))) return fail('Current password is incorrect.');
      if (next.length < 6) return fail('New password must be at least 6 characters.');
      const updated = { ...user, passwordHash: await hash(next) };
      await persistUsers(users.map((u) => (u.id === user.id ? updated : u)));
      setUser(updated);
      return OK;
    },
    [user, users, persistUsers],
  );

  const deleteAccount = useCallback(async () => {
    if (!user) return;
    await storage.deleteData(user.id);
    await persistUsers(users.filter((u) => u.id !== user.id));
    await logout();
  }, [user, users, persistUsers, logout]);

  const resetData = useCallback(async () => {
    if (!user) return;
    setData(user.isDemo ? buildDemoData() : emptyData());
  }, [user]);

  // ---------- groups ----------
  const createGroup: AppContextValue['createGroup'] = (name, category, memberNames) => {
    if (!user) return fail('Not signed in.');
    if (!name.trim()) return fail('Group name is required.');
    const cleaned = memberNames.map((n) => n.trim()).filter(Boolean);
    const lower = cleaned.map((n) => n.toLowerCase());
    if (new Set(lower).size !== lower.length) return fail('Member names must be unique.');
    if (lower.includes(user.name.toLowerCase())) return fail('You are added automatically.');
    const group: Group = {
      id: uid('g-'),
      name: name.trim(),
      category,
      createdAt: new Date().toISOString(),
      members: [{ id: user.id, name: user.name }, ...cleaned.map((n) => ({ id: uid('m-'), name: n }))],
    };
    setData((d) => ({ ...d, groups: [group, ...d.groups] }));
    return { ok: true, id: group.id };
  };

  const updateGroup: AppContextValue['updateGroup'] = (id, patch) => {
    if (patch.name !== undefined && !patch.name.trim()) return fail('Group name is required.');
    setData((d) => ({
      ...d,
      groups: d.groups.map((g) => (g.id === id ? { ...g, ...patch, name: patch.name?.trim() ?? g.name } : g)),
    }));
    return OK;
  };

  const addMember: AppContextValue['addMember'] = (groupId, name) => {
    const n = name.trim();
    if (!n) return fail('Enter a name.');
    const g = data.groups.find((x) => x.id === groupId);
    if (!g) return fail('Group not found.');
    if (g.members.some((m) => m.name.toLowerCase() === n.toLowerCase())) return fail(`${n} is already in this group.`);
    setData((d) => ({
      ...d,
      groups: d.groups.map((x) => (x.id === groupId ? { ...x, members: [...x.members, { id: uid('m-'), name: n }] } : x)),
    }));
    return OK;
  };

  const removeMember: AppContextValue['removeMember'] = (groupId, memberId) => {
    if (user && memberId === user.id) return fail('You cannot remove yourself from a group.');
    const involved =
      data.expenses.some(
        (e) => e.groupId === groupId && (e.paidBy === memberId || e.shares.some((s) => s.memberId === memberId)),
      ) || data.settlements.some((s) => s.groupId === groupId && (s.from === memberId || s.to === memberId));
    if (involved) return fail('This member is part of existing expenses or payments and cannot be removed.');
    setData((d) => ({
      ...d,
      groups: d.groups.map((g) => (g.id === groupId ? { ...g, members: g.members.filter((m) => m.id !== memberId) } : g)),
    }));
    return OK;
  };

  const deleteGroup = (id: string) =>
    setData((d) => ({
      groups: d.groups.filter((g) => g.id !== id),
      expenses: d.expenses.filter((e) => e.groupId !== id),
      settlements: d.settlements.filter((s) => s.groupId !== id),
    }));

  // ---------- expenses ----------
  const saveExpense: AppContextValue['saveExpense'] = (input, id) => {
    if (!input.title.trim()) return fail('Title is required.');
    const g = data.groups.find((x) => x.id === input.groupId);
    if (!g) return fail('Select a group.');
    const memberIds = new Set(g.members.map((m) => m.id));
    if (!memberIds.has(input.paidBy)) return fail('Select who paid.');
    if (input.shares.some((s) => !memberIds.has(s.memberId))) return fail('Participants must be group members.');
    const v = validateSplit(input.amount, input.shares);
    if (!v.ok) return v;
    const shares = input.shares.filter((s) => s.amount > 0 || input.splitType === 'equal');
    const expense: Expense = {
      ...input,
      title: input.title.trim(),
      notes: input.notes?.trim() || undefined,
      shares,
      id: id ?? uid('e-'),
      createdAt: id ? data.expenses.find((e) => e.id === id)?.createdAt ?? new Date().toISOString() : new Date().toISOString(),
    };
    setData((d) => ({
      ...d,
      expenses: id ? d.expenses.map((e) => (e.id === id ? expense : e)) : [expense, ...d.expenses],
    }));
    return { ok: true, id: expense.id };
  };

  const deleteExpense = (id: string) => setData((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }));

  // ---------- settlements ----------
  const settle: AppContextValue['settle'] = (groupId, from, to, amount) => {
    if (from === to) return fail('Payer and receiver must be different.');
    if (!Number.isInteger(amount) || amount <= 0) return fail('Enter a valid amount.');
    const s: Settlement = { id: uid('s-'), groupId, from, to, amount, date: new Date().toISOString() };
    setData((d) => ({ ...d, settlements: [s, ...d.settlements] }));
    return OK;
  };

  const deleteSettlement = (id: string) =>
    setData((d) => ({ ...d, settlements: d.settlements.filter((s) => s.id !== id) }));

  const value: AppContextValue = {
    ready,
    user,
    data,
    login,
    register,
    loginDemo,
    logout,
    updateProfile,
    changePassword,
    deleteAccount,
    resetData,
    createGroup,
    updateGroup,
    addMember,
    removeMember,
    deleteGroup,
    saveExpense,
    deleteExpense,
    settle,
    deleteSettlement,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
