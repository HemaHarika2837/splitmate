import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpendingBarChart } from '@/components/charts';
import { ExpenseRow, StatTile } from '@/components/domain';
import { Avatar, Card, EmptyState, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { monthlyTotals } from '@/lib/analytics';
import { formatMoney } from '@/lib/format';
import { summarizeAll } from '@/lib/selectors';
import { colors, font, radius, spacing } from '@/lib/theme';

export default function Dashboard() {
  const { user, data } = useApp();
  const me = user!;
  const summary = useMemo(() => summarizeAll(data, me.id), [data, me.id]);
  const recent = useMemo(
    () => [...data.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [data.expenses],
  );
  const months = useMemo(() => monthlyTotals(data.expenses, 6), [data.expenses]);
  const net = summary.owedToYou - summary.youOwe;
  const firstName = me.name.split(' ')[0];

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={font.small}>Hello,</Text>
          <Text style={font.h1}>{firstName} 👋</Text>
        </View>
        <Pressable onPress={() => router.push('/profile')} accessibilityLabel="Open profile">
          <Avatar name={me.name} id={me.id} color={me.avatarColor} size={44} />
        </Pressable>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Total group expenses</Text>
        <Text style={styles.heroValue}>{formatMoney(summary.totalExpenses, me.currency)}</Text>
        <Text style={styles.heroSub}>
          Your share {formatMoney(summary.myShare, me.currency)} · {data.groups.length} group
          {data.groups.length === 1 ? '' : 's'}
        </Text>
        <View style={styles.netPill}>
          <Ionicons
            name={net >= 0 ? 'trending-up' : 'trending-down'}
            size={14}
            color={net >= 0 ? '#5EEAD4' : '#FCA5A5'}
          />
          <Text style={{ color: colors.white, marginLeft: 6, fontWeight: '600', fontSize: 13 }}>
            {net === 0
              ? 'You are all settled up'
              : net > 0
                ? `Overall you are owed ${formatMoney(net, me.currency)}`
                : `Overall you owe ${formatMoney(-net, me.currency)}`}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.md }}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/balances')}>
          <StatTile label="You owe" value={formatMoney(summary.youOwe, me.currency)} color={colors.red} icon="arrow-up" />
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/balances')}>
          <StatTile
            label="Owed to you"
            value={formatMoney(summary.owedToYou, me.currency)}
            color={colors.green}
            icon="arrow-down"
          />
        </Pressable>
      </View>

      <SectionHeader title="Spending overview" action="Insights" onAction={() => router.push('/analytics')} />
      <Card>
        {data.expenses.length ? (
          <>
            <Text style={font.small}>Group spending, last 6 months</Text>
            <SpendingBarChart labels={months.map((m) => m.label)} values={months.map((m) => m.total)} height={180} />
          </>
        ) : (
          <Text style={font.small}>Add expenses to see your spending trends.</Text>
        )}
      </Card>

      <SectionHeader title="Recent transactions" action="See all" onAction={() => router.push('/history')} />
      {recent.length === 0 ? (
        <Card>
          <EmptyState
            icon="receipt-outline"
            title="No expenses yet"
            message={
              data.groups.length
                ? 'Add your first expense to start tracking balances.'
                : 'Create a group, then add your first shared expense.'
            }
            actionLabel={data.groups.length ? 'Add expense' : 'Create group'}
            onAction={() => router.push(data.groups.length ? '/add' : '/group/new')}
          />
        </Card>
      ) : (
        <Card style={{ paddingVertical: spacing.xs }}>
          {recent.map((e, i) => (
            <View key={e.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}>
              <ExpenseRow
                expense={e}
                group={data.groups.find((g) => g.id === e.groupId)}
                meId={me.id}
                currency={me.currency}
                onPress={() => router.push(`/expense/${e.id}`)}
              />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  hero: { backgroundColor: colors.navy, borderRadius: radius.xl, padding: spacing.xl },
  heroLabel: { color: '#B9C6D8', fontSize: 13, fontWeight: '600' },
  heroValue: { color: colors.white, fontSize: 34, fontWeight: '800', marginTop: 4, letterSpacing: -0.5 },
  heroSub: { color: '#B9C6D8', fontSize: 13, marginTop: 4 },
  netPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
});
