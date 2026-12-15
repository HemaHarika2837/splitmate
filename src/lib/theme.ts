import type { ExpenseCategory, GroupCategory } from './types';

export const colors = {
  background: '#FFFFFF',
  surface: '#F6F8FB',
  card: '#FFFFFF',
  border: '#E6EAF0',
  navy: '#0B1F3A',
  navySoft: '#2A3B55',
  text: '#0B1F3A',
  textMuted: '#6B7A90',
  textFaint: '#9AA6B8',
  teal: '#0FA3A3',
  tealDark: '#0B7F80',
  tealSoft: '#E3F6F5',
  green: '#16A34A',
  greenSoft: '#E7F7EC',
  red: '#E5484D',
  redSoft: '#FDECEC',
  amber: '#F59E0B',
  white: '#FFFFFF',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const shadow = {
  shadowColor: '#0B1F3A',
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const font = {
  h1: { fontSize: 28, fontWeight: '800' as const, color: colors.navy, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.navy },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.navy },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.textMuted },
  tiny: { fontSize: 11, color: colors.textMuted },
};

type IconName = string;

export const groupCategoryMeta: Record<GroupCategory, { icon: IconName; color: string }> = {
  Travel: { icon: 'airplane', color: '#3B82F6' },
  Roommates: { icon: 'home', color: '#0FA3A3' },
  Food: { icon: 'restaurant', color: '#F97316' },
  Events: { icon: 'sparkles', color: '#A855F7' },
};

export const expenseCategoryMeta: Record<ExpenseCategory, { icon: IconName; color: string }> = {
  Food: { icon: 'fast-food', color: '#F97316' },
  Travel: { icon: 'airplane', color: '#3B82F6' },
  Rent: { icon: 'home', color: '#0FA3A3' },
  Utilities: { icon: 'flash', color: '#EAB308' },
  Entertainment: { icon: 'film', color: '#A855F7' },
  Shopping: { icon: 'bag-handle', color: '#EC4899' },
  Transport: { icon: 'car', color: '#22C55E' },
  Other: { icon: 'pricetag', color: '#64748B' },
};

export const avatarColors = ['#0FA3A3', '#3B82F6', '#A855F7', '#F97316', '#16A34A', '#EC4899', '#0B1F3A'];

export function colorForId(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return avatarColors[h % avatarColors.length];
}
