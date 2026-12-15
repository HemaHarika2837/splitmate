import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { ExpenseRow } from '@/components/domain';
import { Card, Chip, ChipRow, EmptyState, IconButton, IconName, Input, PageTitle, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { formatMoney } from '@/lib/format';
import { colors, expenseCategoryMeta, font, spacing } from '@/lib/theme';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/types';

const DATE_RANGES = [
  { key: 'all', label: 'All time' },
  { key: 'month', label: 'This month' },
  { key: '30d', label: 'Last 30 days' },
  { key: '90d', label: 'Last 3 months' },
  { key: 'year', label: 'This year' },
] as const;
type RangeKey = (typeof DATE_RANGES)[number]['key'];

function inRange(iso: string, range: RangeKey, now = new Date()): boolean {
  const d = new Date(iso);
  switch (range) {
    case 'all':
      return true;
    case 'month':
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    case '30d':
      return now.getTime() - d.getTime() <= 30 * 86400000;
    case '90d':
      return now.getTime() - d.getTime() <= 90 * 86400000;
    case 'year':
      return d.getFullYear() === now.getFullYear();
  }
}

export default function History() {
  const { user, data } = useApp();
  const me = user!;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | 'All'>('All');
  const [range, setRange] = useState<RangeKey>('all');
  const [groupId, setGroupId] = useState<string>('all');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.expenses
      .filter((e) => {
        const g = data.groups.find((x) => x.id === e.groupId);
        if (category !== 'All' && e.category !== category) return false;
        if (groupId !== 'all' && e.groupId !== groupId) return false;
        if (!inRange(e.date, range)) return false;
        if (!q) return true;
        const payer = g?.members.find((m) => m.id === e.paidBy)?.name ?? '';
        return [e.title, e.notes ?? '', g?.name ?? '', payer, e.category].some((s) => s.toLowerCase().includes(q));
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, query, category, range, groupId]);

  const total = results.reduce((s, e) => s + e.amount, 0);
  const hasFilters = query || category !== 'All' || range !== 'all' || groupId !== 'all';

  return (
    <Screen>
      <PageTitle
        title="Activity"
        subtitle="Search and filter every expense."
        right={<IconButton icon="bar-chart" label="Open insights" onPress={() => router.push('/analytics')} />}
      />
      <Input
        placeholder="Search title, group, payer, notes…"
        value={query}
        onChangeText={setQuery}
        icon="search"
        autoCapitalize="none"
        clearButtonMode="while-editing"
      />
      <View style={{ gap: spacing.sm }}>
        <ChipRow>
          {DATE_RANGES.map((r) => (
            <Chip key={r.key} label={r.label} selected={range === r.key} onPress={() => setRange(r.key)} color={colors.navy} />
          ))}
        </ChipRow>
        <ChipRow>
          <Chip label="All categories" selected={category === 'All'} onPress={() => setCategory('All')} />
          {EXPENSE_CATEGORIES.map((c) => (
            <Chip
              key={c}
              label={c}
              icon={expenseCategoryMeta[c].icon as IconName}
              color={expenseCategoryMeta[c].color}
              selected={category === c}
              onPress={() => setCategory(c)}
            />
          ))}
        </ChipRow>
        {data.groups.length > 1 ? (
          <ChipRow>
            <Chip label="All groups" selected={groupId === 'all'} onPress={() => setGroupId('all')} color={colors.tealDark} />
            {data.groups.map((g) => (
              <Chip key={g.id} label={g.name} selected={groupId === g.id} onPress={() => setGroupId(g.id)} color={colors.tealDark} />
            ))}
          </ChipRow>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.lg, marginBottom: spacing.sm }}>
        <Text style={font.small}>
          {results.length} expense{results.length === 1 ? '' : 's'}
        </Text>
        <Text style={[font.small, { fontWeight: '700', color: colors.navy }]}>{formatMoney(total, me.currency)}</Text>
      </View>

      {results.length === 0 ? (
        <EmptyState
          icon={hasFilters ? 'search' : 'receipt-outline'}
          title={hasFilters ? 'No matching expenses' : 'No expenses yet'}
          message={hasFilters ? 'Try a different search or clear some filters.' : 'Expenses you add will show up here.'}
          actionLabel={hasFilters ? 'Clear filters' : undefined}
          onAction={
            hasFilters
              ? () => {
                  setQuery('');
                  setCategory('All');
                  setRange('all');
                  setGroupId('all');
                }
              : undefined
          }
        />
      ) : (
        <Card style={{ paddingVertical: spacing.xs }}>
          {results.map((e, i) => (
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
