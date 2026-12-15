import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Avatar, Button, Card, Divider, EmptyState, IconBadge, IconName, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { confirm } from '@/lib/dialogs';
import { formatDate, formatMoney } from '@/lib/format';
import { memberName } from '@/lib/selectors';
import { colors, expenseCategoryMeta, font, spacing } from '@/lib/theme';

export default function ExpenseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, data, deleteExpense } = useApp();
  const me = user!;
  const expense = data.expenses.find((e) => e.id === id);
  if (!expense) {
    return (
      <Screen>
        <ScreenHeader title="Expense" />
        <EmptyState icon="alert-circle-outline" title="Expense not found" message="It may have been deleted." />
      </Screen>
    );
  }
  const group = data.groups.find((g) => g.id === expense.groupId);
  const meta = expenseCategoryMeta[expense.category];

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Expense details" />
      <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
        <IconBadge icon={meta.icon as IconName} color={meta.color} size={56} />
        <Text style={[font.h2, { marginTop: spacing.md, textAlign: 'center' }]}>{expense.title}</Text>
        <Text style={{ fontSize: 32, fontWeight: '800', color: colors.navy, marginTop: 4 }}>
          {formatMoney(expense.amount, me.currency)}
        </Text>
        <Text style={[font.small, { marginTop: 4 }]}>
          {expense.category} · {formatDate(expense.date)}
        </Text>
      </Card>

      <Card style={{ marginTop: spacing.md }}>
        <InfoRow label="Group" value={group?.name ?? '—'} />
        <Divider />
        <InfoRow label="Paid by" value={memberName(group, expense.paidBy, me.id)} />
        <Divider />
        <InfoRow label="Split" value={expense.splitType === 'equal' ? 'Equally' : 'Custom amounts'} />
        {expense.notes ? (
          <>
            <Divider />
            <InfoRow label="Notes" value={expense.notes} />
          </>
        ) : null}
      </Card>

      <SectionHeader title={`Split between ${expense.shares.length}`} />
      <Card style={{ paddingVertical: spacing.sm }}>
        {expense.shares.map((s) => {
          const name = memberName(group, s.memberId);
          const owes = s.memberId !== expense.paidBy;
          return (
            <View key={s.memberId} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
              <Avatar name={name} id={s.memberId} size={32} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ color: colors.navy, fontWeight: '600' }}>{memberName(group, s.memberId, me.id)}</Text>
                <Text style={font.tiny}>
                  {owes ? `owes ${memberName(group, expense.paidBy, me.id)}` : 'paid for this'}
                </Text>
              </View>
              <Text style={{ fontWeight: '700', color: colors.navy }}>{formatMoney(s.amount, me.currency)}</Text>
            </View>
          );
        })}
      </Card>

      <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
        <Button
          title="Edit expense"
          variant="secondary"
          icon="create-outline"
          onPress={() => router.push(`/expense/edit/${expense.id}`)}
        />
        <Button
          title="Delete expense"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            if (await confirm('Delete expense?', `"${expense.title}" will be removed and balances recalculated.`, 'Delete', true)) {
              deleteExpense(expense.id);
              router.back();
            }
          }}
        />
      </View>
    </Screen>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text style={font.small}>{label}</Text>
      <Text style={{ color: colors.navy, fontWeight: '600', flexShrink: 1, textAlign: 'right', marginLeft: 12 }}>
        {value}
      </Text>
    </View>
  );
}
