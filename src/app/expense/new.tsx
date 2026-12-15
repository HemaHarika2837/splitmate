import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ExpenseForm } from '@/components/ExpenseForm';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Screen } from '@/components/ui';

/** Add expense opened from a group (pre-selects that group). */
export default function NewExpense() {
  const { groupId } = useLocalSearchParams<{ groupId?: string }>();
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Add expense" />
      <ExpenseForm initialGroupId={groupId} onSaved={() => router.back()} />
    </Screen>
  );
}
