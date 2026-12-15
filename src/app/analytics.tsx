import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { CategoryPieChart, HorizontalBars, SpendingBarChart } from '@/components/charts';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Card, Chip, ChipRow, EmptyState, Screen, SectionHeader, Segmented } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { categoryTotals, monthlyTotals } from '@/lib/analytics';
import { formatMoney } from '@/lib/format';
import { colors, expenseCategoryMeta, font, spacing } from '@/lib/theme';
import type { Expense } from '@/lib/types';

type Metric = 'group' | 'mine';

export default function Analytics() {
  const { user, data } = useApp();
  const me = user!;
  const [scope, setScope] = useState<string>('all');
  const [metric, setMetric] = useState<Metric>('group');

  const expenses = useMemo(
    () => data.expenses.filter((e) => scope === 'all' || e.groupId === scope),
    [data.expenses, scope],
  );
  const valueOf = (e: Expense) =>
    metric === 'group' ? e.amount : (e.shares.find((s) => s.memberId === me.id)?.amount ?? 0);

  const months = monthlyTotals(expenses, 6, valueOf);
  const cats = categoryTotals(expenses, valueOf);
  const total = expenses.reduce((s, e) => s + valueOf(e), 0);
  const avgMonth = Math.round(months.reduce((s, m) => s + m.total, 0) / months.length);

  // Individual contributions: what each person paid vs their share. In "all groups" view, people
  // with the same name in different groups are merged by name.
  const contributions = useMemo(() => {
    const map = new Map<string, { label: string; paid: number; share: number }>();
    const keyFor = (memberId: string, groupId: string) => {
      if (memberId === me.id) return { key: 'me', label: 'You' };
      const name = data.groups.find((g) => g.id === groupId)?.members.find((m) => m.id === memberId)?.name ?? 'Unknown';
      return { key: scope === 'all' ? name.toLowerCase() : memberId, label: name };
    };
    for (const e of expenses) {
      const p = keyFor(e.paidBy, e.groupId);
      const row = map.get(p.key) ?? { label: p.label, paid: 0, share: 0 };
      row.paid += e.amount;
      map.set(p.key, row);
      for (const s of e.shares) {
        const k = keyFor(s.memberId, e.groupId);
        const r = map.get(k.key) ?? { label: k.label, paid: 0, share: 0 };
        r.share += s.amount;
        map.set(k.key, r);
      }
    }
    return [...map.values()].sort((a, b) => b.paid - a.paid);
  }, [expenses, data.groups, me.id, scope]);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Insights" />
      {data.expenses.length === 0 ? (
        <EmptyState icon="bar-chart-outline" title="No data yet" message="Add some expenses to see charts and insights." />
      ) : (
        <>
          <ChipRow>
            <Chip label="All groups" selected={scope === 'all'} onPress={() => setScope('all')} />
            {data.groups.map((g) => (
              <Chip key={g.id} label={g.name} selected={scope === g.id} onPress={() => setScope(g.id)} />
            ))}
          </ChipRow>
          <View style={{ marginTop: spacing.md }}>
            <Segmented
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'group', label: 'Group spending' },
                { value: 'mine', label: 'My share' },
              ]}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
            <Card style={{ flex: 1, padding: spacing.md }}>
              <Text style={font.small}>Total</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.navy }}>{formatMoney(total, me.currency)}</Text>
            </Card>
            <Card style={{ flex: 1, padding: spacing.md }}>
              <Text style={font.small}>Avg / month (6 mo)</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.teal }}>{formatMoney(avgMonth, me.currency)}</Text>
            </Card>
          </View>

          <SectionHeader title="Monthly spending" />
          <Card>
            <SpendingBarChart labels={months.map((m) => m.label)} values={months.map((m) => m.total)} />
          </Card>

          <SectionHeader title="By category" />
          <Card>
            {cats.length ? (
              <CategoryPieChart
                currency={me.currency}
                slices={cats.map((c) => ({ name: c.category, value: c.total, color: expenseCategoryMeta[c.category].color }))}
              />
            ) : (
              <Text style={font.small}>No spending in this view.</Text>
            )}
            {cats.map((c) => (
              <View key={c.category} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
                <Text style={{ color: colors.navySoft }}>{c.category}</Text>
                <Text style={{ color: colors.navy, fontWeight: '700' }}>{formatMoney(c.total, me.currency)}</Text>
              </View>
            ))}
          </Card>

          <SectionHeader title="Individual contributions" />
          <Card>
            <Text style={[font.tiny, { marginBottom: spacing.md }]}>Bar = amount paid. Below: their own share of the costs.</Text>
            <HorizontalBars
              currency={me.currency}
              items={contributions.map((c) => ({
                label: c.label,
                value: c.paid,
                color: c.label === 'You' ? colors.teal : colors.navySoft,
                secondary: `Share ${formatMoney(c.share, me.currency)} · ${
                  c.paid - c.share >= 0 ? 'paid extra' : 'paid less'
                } ${formatMoney(Math.abs(c.paid - c.share), me.currency)}`,
              }))}
            />
          </Card>
        </>
      )}
    </Screen>
  );
}
