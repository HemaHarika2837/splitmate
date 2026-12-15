import React, { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useApp } from '@/context/AppContext';
import { centsToInput, parseAmount } from '@/lib/calculations';
import { formatMoney } from '@/lib/format';
import { memberName } from '@/lib/selectors';
import { colors, font, radius, spacing } from '@/lib/theme';
import type { Debt, Group } from '@/lib/types';
import { Button, Input } from './ui';

/**
 * "Mark as settled" sheet. Records a payment between two members (full or partial).
 * This only records that money changed hands outside the app — no real payment is made.
 */
export function SettleSheet({
  debt,
  group,
  onClose,
}: {
  debt: Debt | null;
  group?: Group;
  onClose: (settled: boolean) => void;
}) {
  const { user, settle } = useApp();
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastDebt, setLastDebt] = useState<Debt | null>(null);

  if (debt !== lastDebt) {
    setLastDebt(debt);
    setAmountText(debt ? centsToInput(debt.amount) : '');
    setError(null);
  }
  if (!debt || !group || !user) return null;
  const from = memberName(group, debt.from, user.id);
  const to = memberName(group, debt.to, user.id);

  function confirm() {
    const amt = parseAmount(amountText);
    if (amt === null || amt <= 0) return setError('Enter a valid amount.');
    if (amt > debt!.amount) return setError(`Cannot exceed the outstanding ${formatMoney(debt!.amount, user!.currency)}.`);
    const res = settle(group!.id, debt!.from, debt!.to, amt);
    if (!res.ok) return setError(res.error);
    onClose(true);
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => onClose(false)}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(11,31,58,0.45)', justifyContent: 'flex-end' }}
        onPress={() => onClose(false)}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: colors.white,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            padding: spacing.xl,
            paddingBottom: 36,
            width: '100%',
            maxWidth: 560,
            alignSelf: 'center',
          }}
        >
          <Text style={font.h2}>Record a payment</Text>
          <Text style={[font.small, { marginTop: 4, marginBottom: spacing.lg }]}>
            {from} {from === 'You' ? 'pay' : 'pays'} {to} in {group.name}. Outstanding:{' '}
            {formatMoney(debt.amount, user.currency)}
          </Text>
          <Input
            label="Amount paid"
            keyboardType="decimal-pad"
            value={amountText}
            onChangeText={(t) => {
              setAmountText(t.replace(/[^0-9.,]/g, ''));
              setError(null);
            }}
            error={error}
            icon="cash-outline"
          />
          <Text style={[font.tiny, { marginBottom: spacing.lg }]}>
            SplitMate only records settlements. Pay your friend by cash or your usual payment app.
          </Text>
          <Button title="Mark as settled" icon="checkmark-done" onPress={confirm} testID="confirm-settle" />
          <View style={{ height: spacing.sm }} />
          <Button title="Cancel" variant="ghost" onPress={() => onClose(false)} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
