import React from 'react';
import { ExpenseForm, useSavedExpenseHandler } from '@/components/ExpenseForm';
import { PageTitle, Screen } from '@/components/ui';

export default function AddExpenseTab() {
  const onSaved = useSavedExpenseHandler();
  return (
    <Screen>
      <PageTitle title="Add expense" subtitle="Record a shared payment and split it." />
      <ExpenseForm onSaved={onSaved} />
    </Screen>
  );
}
