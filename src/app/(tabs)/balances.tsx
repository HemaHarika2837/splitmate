import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StatTile } from '@/components/domain';
import { GroupBalances } from '@/components/GroupBalances';
import { Card, Chip, ChipRow, EmptyState, PageTitle, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { confirm } from '@/lib/dialogs';
import { formatDate, formatMoney } from '@/lib/format';
import { memberName, summarizeAll } from '@/lib/selectors';
import { colors, font, spacing } from '@/lib/theme';

export default function Balances() {
  const { user, data, deleteSettlement } = useApp();
  const me = user!;
  const summary = useMemo(() => summarizeAll(data, me.id), [data, me.id]);
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const groups = summary.groups.filter((g) => groupFilter === 'all' || g.group.id === groupFilter);
  const settlements = data.settlements
    .filter((s) => groupFilter === 'all' || s.groupId === groupFilter)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);

  return (
    <Screen>
      <PageTitle title="Balances" subtitle="Who owes whom, and how to settle up." />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <StatTile label="You owe" value={formatMoney(summary.youOwe, me.currency)} color={colors.red} icon="arrow-up" />
        <StatTile
          label="Owed to you"
          value={formatMoney(summary.owedToYou, me.currency)}
          color={colors.green}
          icon="arrow-down"
        />
      </View>

      {data.groups.length === 0 ? (
        <EmptyState
          icon="scale-outline"
          title="Nothing to balance yet"
          message="Create a group and add expenses — balances are calculated automatically."
          actionLabel="Create group"
          onAction={() => router.push('/group/new')}
        />
      ) : (
        <>
          <View style={{ marginVertical: spacing.lg }}>
            <ChipRow>
              <Chip label="All groups" selected={groupFilter === 'all'} onPress={() => setGroupFilter('all')} />
              {data.groups.map((g) => (
                <Chip key={g.id} label={g.name} selected={groupFilter === g.id} onPress={() => setGroupFilter(g.id)} />
              ))}
            </ChipRow>
          </View>
          {groups.map((g) => (
            <GroupBalances key={g.group.id} summary={g} meId={me.id} currency={me.currency} showTitle />
          ))}

          <SectionHeader title="Recent settlements" />
          {settlements.length === 0 ? (
            <Text style={font.small}>No payments recorded yet.</Text>
          ) : (
            <Card style={{ paddingVertical: spacing.xs }}>
              {settlements.map((s, i) => {
                const g = data.groups.find((x) => x.id === s.groupId);
                return (
                  <View
                    key={s.id}
                    style={[
                      { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
                      i > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.navy, fontWeight: '600' }}>
                        {memberName(g, s.from, me.id)} paid {memberName(g, s.to, me.id)}
                      </Text>
                      <Text style={font.small}>
                        {g?.name} · {formatDate(s.date)}
                      </Text>
                    </View>
                    <Text style={{ fontWeight: '800', color: colors.green, marginRight: spacing.md }}>
                      {formatMoney(s.amount, me.currency)}
                    </Text>
                    <Pressable
                      accessibilityLabel="Undo settlement"
                      onPress={async () => {
                        if (await confirm('Undo payment?', 'This will restore the balance.', 'Undo', true))
                          deleteSettlement(s.id);
                      }}
                    >
                      <Text style={{ color: colors.red, fontWeight: '600', fontSize: 13 }}>Undo</Text>
                    </Pressable>
                  </View>
                );
              })}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}
