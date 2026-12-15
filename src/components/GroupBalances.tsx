import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatMoney } from '@/lib/format';
import { memberName, type GroupSummary } from '@/lib/selectors';
import { colors, font, spacing } from '@/lib/theme';
import type { Debt } from '@/lib/types';
import { DebtRow } from './domain';
import { SettleSheet } from './SettleUp';
import { Avatar, Card, Divider, Segmented } from './ui';

/** Individual balances + who-owes-whom (detailed or simplified) with settle actions for one group. */
export function GroupBalances({
  summary,
  meId,
  currency,
  showTitle = false,
}: {
  summary: GroupSummary;
  meId: string;
  currency: string;
  showTitle?: boolean;
}) {
  const [mode, setMode] = useState<'simplified' | 'detailed'>('simplified');
  const [settling, setSettling] = useState<Debt | null>(null);
  const { group, net } = summary;
  const debts = mode === 'simplified' ? summary.simplified : summary.pairwise;
  const allSettled = summary.simplified.length === 0;

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      {showTitle ? <Text style={[font.h3, { marginBottom: spacing.sm }]}>{group.name}</Text> : null}

      <Text style={[font.small, { fontWeight: '700', marginBottom: 4 }]}>Individual balances</Text>
      {group.members.map((m) => {
        const v = net[m.id] ?? 0;
        return (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
            <Avatar name={m.name} id={m.id} size={28} />
            <Text style={{ flex: 1, marginLeft: 10, color: colors.navy, fontWeight: '600' }}>
              {m.id === meId ? 'You' : m.name}
            </Text>
            <Text style={{ fontWeight: '700', color: v > 0 ? colors.green : v < 0 ? colors.red : colors.textMuted }}>
              {v === 0 ? 'settled' : `${v > 0 ? 'gets back' : 'owes'} ${formatMoney(Math.abs(v), currency)}`}
            </Text>
          </View>
        );
      })}

      <Divider />
      {allSettled ? (
        <Text style={[font.small, { paddingVertical: spacing.sm, color: colors.green, fontWeight: '600' }]}>
          ✓ Everyone is settled up in this group.
        </Text>
      ) : (
        <>
          <View style={{ marginVertical: spacing.sm }}>
            <Segmented
              value={mode}
              onChange={setMode}
              options={[
                { value: 'simplified', label: `Suggested (${summary.simplified.length})` },
                { value: 'detailed', label: `Who owes whom (${summary.pairwise.length})` },
              ]}
            />
          </View>
          <Text style={font.tiny}>
            {mode === 'simplified'
              ? 'Fewest payments needed to settle everyone.'
              : 'Direct debts from each shared expense.'}
          </Text>
          {debts.map((d) => (
            <DebtRow
              key={`${d.from}-${d.to}`}
              debt={d}
              group={group}
              meId={meId}
              currency={currency}
              action={
                <Pressable
                  onPress={() => setSettling(d)}
                  accessibilityLabel={`Settle ${memberName(group, d.from)} to ${memberName(group, d.to)}`}
                  style={{
                    backgroundColor: colors.tealSoft,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ color: colors.tealDark, fontWeight: '700', fontSize: 13 }}>Settle</Text>
                </Pressable>
              }
            />
          ))}
        </>
      )}
      <SettleSheet debt={settling} group={group} onClose={() => setSettling(null)} />
    </Card>
  );
}
