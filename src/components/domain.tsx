import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatShortDate } from '@/lib/format';
import { memberName, type GroupSummary } from '@/lib/selectors';
import { colors, expenseCategoryMeta, font, groupCategoryMeta, radius, spacing } from '@/lib/theme';
import type { Debt, Expense, Group } from '@/lib/types';
import { Avatar, IconBadge, IconName } from './ui';

export function ExpenseRow({
  expense,
  group,
  meId,
  currency,
  onPress,
  showGroup = true,
}: {
  expense: Expense;
  group?: Group;
  meId: string;
  currency: string;
  onPress?: () => void;
  showGroup?: boolean;
}) {
  const meta = expenseCategoryMeta[expense.category];
  const myShare = expense.shares.find((s) => s.memberId === meId)?.amount ?? 0;
  const iPaid = expense.paidBy === meId;
  // effect on my balance: what I paid minus my share
  const impact = (iPaid ? expense.amount : 0) - myShare;
  const payer = memberName(group, expense.paidBy, meId);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <IconBadge icon={meta.icon as IconName} color={meta.color} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={styles.title} numberOfLines={1}>
          {expense.title}
        </Text>
        <Text style={font.small} numberOfLines={1}>
          {payer} paid · {formatShortDate(expense.date)}
          {showGroup && group ? ` · ${group.name}` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={styles.amount}>{formatMoney(expense.amount, currency)}</Text>
        {impact !== 0 ? (
          <Text style={{ fontSize: 12, fontWeight: '600', color: impact > 0 ? colors.green : colors.red }}>
            {impact > 0 ? 'you lent ' : 'you owe '}
            {formatMoney(Math.abs(impact), currency)}
          </Text>
        ) : (
          <Text style={font.tiny}>not involved</Text>
        )}
      </View>
    </Pressable>
  );
}

export function GroupCard({
  summary,
  currency,
  onPress,
}: {
  summary: GroupSummary;
  currency: string;
  onPress: () => void;
}) {
  const { group, total, myNet } = summary;
  const meta = groupCategoryMeta[group.category];
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.groupCard, pressed && { opacity: 0.85 }]}>
      <IconBadge icon={meta.icon as IconName} color={meta.color} size={46} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={styles.title}>{group.name}</Text>
        <Text style={font.small}>
          {group.category} · {group.members.length} members · {formatMoney(total, currency)}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {myNet === 0 ? (
          <Text style={[font.small, { fontWeight: '600' }]}>settled up</Text>
        ) : (
          <>
            <Text style={font.tiny}>{myNet > 0 ? 'you are owed' : 'you owe'}</Text>
            <Text style={{ fontWeight: '800', color: myNet > 0 ? colors.green : colors.red }}>
              {formatMoney(Math.abs(myNet), currency)}
            </Text>
          </>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textFaint} style={{ marginLeft: 6 }} />
    </Pressable>
  );
}

export function DebtRow({
  debt,
  group,
  meId,
  currency,
  action,
}: {
  debt: Debt;
  group?: Group;
  meId: string;
  currency: string;
  action?: React.ReactNode;
}) {
  const from = memberName(group, debt.from, meId);
  const to = memberName(group, debt.to, meId);
  const involvesMe = debt.from === meId || debt.to === meId;
  return (
    <View style={styles.debtRow}>
      <Avatar name={memberName(group, debt.from)} id={debt.from} size={34} />
      <Ionicons name="arrow-forward" size={16} color={colors.textFaint} style={{ marginHorizontal: 6 }} />
      <Avatar name={memberName(group, debt.to)} id={debt.to} size={34} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={[styles.title, { fontSize: 14 }]} numberOfLines={2}>
          {from} {from === 'You' ? 'owe' : 'owes'} {to}
        </Text>
        <Text
          style={{
            fontWeight: '800',
            fontSize: 15,
            color: !involvesMe ? colors.navy : debt.from === meId ? colors.red : colors.green,
          }}
        >
          {formatMoney(debt.amount, currency)}
        </Text>
      </View>
      {action}
    </View>
  );
}

export function StatTile({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string;
  color: string;
  icon: IconName;
}) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: color + '1F' }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={font.small}>{label}</Text>
      <Text style={{ fontSize: 18, fontWeight: '800', color, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.navy },
  amount: { fontSize: 15, fontWeight: '700', color: colors.navy },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  debtRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  statTile: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
});
