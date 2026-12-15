import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ExpenseForm } from '@/components/ExpenseForm';
import { ScreenHeader } from '@/components/ScreenHeader';
import { EmptyState, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';

export default function EditExpense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useApp();
  const expense = data.expenses.find((e) => e.id === id);
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Edit expense" />
      {expense ? (
        <ExpenseForm editing={expense} onSaved={() => router.back()} />
      ) : (
        <EmptyState icon="alert-circle-outline" title="Expense not found" message="It may have been deleted." />
      )}
    </Screen>
  );
}
