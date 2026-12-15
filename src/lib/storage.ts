import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, UserData } from './types';

const USERS_KEY = 'splitmate:users';
const SESSION_KEY = 'splitmate:session';
const dataKey = (userId: string) => `splitmate:data:${userId}`;

export const emptyData = (): UserData => ({ groups: [], expenses: [], settlements: [] });

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const storage = {
  loadUsers: () => readJSON<User[]>(USERS_KEY, []),
  saveUsers: (users: User[]) => AsyncStorage.setItem(USERS_KEY, JSON.stringify(users)),

  loadSession: () => AsyncStorage.getItem(SESSION_KEY),
  saveSession: (userId: string | null) =>
    userId ? AsyncStorage.setItem(SESSION_KEY, userId) : AsyncStorage.removeItem(SESSION_KEY),

  loadData: async (userId: string): Promise<UserData> => {
    const d = await readJSON<Partial<UserData>>(dataKey(userId), emptyData());
    return { groups: d.groups ?? [], expenses: d.expenses ?? [], settlements: d.settlements ?? [] };
  },
  saveData: (userId: string, data: UserData) => AsyncStorage.setItem(dataKey(userId), JSON.stringify(data)),
  deleteData: (userId: string) => AsyncStorage.removeItem(dataKey(userId)),
};
