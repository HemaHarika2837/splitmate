import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { centsToInput, parseAmount, splitEqually, sumShares } from '@/lib/calculations';
import { notify } from '@/lib/dialogs';
import { currencySymbol, formatMoney, parseDateInput, toDateInput } from '@/lib/format';
import { colors, expenseCategoryMeta, font, groupCategoryMeta, radius, spacing } from '@/lib/theme';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory, type Share, type SplitType } from '@/lib/types';
import { Avatar, Button, Card, Chip, ChipRow, EmptyState, IconName, Input, Segmented } from './ui';

interface Props {
  initialGroupId?: string;
  editing?: Expense;
  onSaved?: (expenseId: string, groupId: string) => void;
}

/** Shared add/edit expense form. All amounts are converted to integer cents before saving. */
export function ExpenseForm({ initialGroupId, editing, onSaved }: Props) {
  const { data, user, saveExpense } = useApp();
  const meId = user!.id;
  const currency = user!.currency;

  const [title, setTitle] = useState(editing?.title ?? '');
  const [amountText, setAmountText] = useState(editing ? centsToInput(editing.amount) : '');
  const [groupId, setGroupId] = useState<string | undefined>(
    editing?.groupId ?? initialGroupId ?? data.groups[0]?.id,
  );
  const [paidBy, setPaidBy] = useState<string>(editing?.paidBy ?? meId);
  const [participants, setParticipants] = useState<string[]>(editing?.shares.map((s) => s.memberId) ?? []);
  const [splitType, setSplitType] = useState<SplitType>(editing?.splitType ?? 'equal');
  const [custom, setCustom] = useState<Record<string, string>>(
    editing?.splitType === 'custom'
      ? Object.fromEntries(editing.shares.map((s) => [s.memberId, centsToInput(s.amount)]))
      : {},
  );
  const [category, setCategory] = useState<ExpenseCategory>(editing?.category ?? 'Food');
  const [dateText, setDateText] = useState(toDateInput(editing?.date ?? new Date().toISOString()));
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const group = data.groups.find((g) => g.id === groupId);

  // Keep group selection valid (e.g. a group was deleted, or first group created)
  useEffect(() => {
    if (!group && data.groups.length) setGroupId(data.groups[0].id);
  }, [group, data.groups]);

  // When the group changes (not on first edit render), default payer = me and everyone participates
  const prevGroup = useRef(groupId);
  useEffect(() => {
    if (!group) return;
    const changed = prevGroup.current !== groupId;
    prevGroup.current = groupId;
    if (changed || (!editing && participants.length === 0)) {
      setPaidBy(group.members.some((m) => m.id === meId) ? meId : group.members[0].id);
      setParticipants(group.members.map((m) => m.id));
      setCustom({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, group?.id]);

  const amount = parseAmount(amountText);

  const shares: Share[] = useMemo(() => {
    if (!group) return [];
    const ordered = group.members.map((m) => m.id).filter((id) => participants.includes(id));
    if (splitType === 'equal') return amount ? splitEqually(amount, ordered) : [];
    return ordered.map((id) => ({ memberId: id, amount: parseAmount(custom[id] || '0') ?? -1 }));
  }, [group, participants, splitType, amount, custom]);

  const customSum = splitType === 'custom' ? sumShares(shares.filter((s) => s.amount >= 0)) : 0;
  const remaining = (amount ?? 0) - customSum;

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Enter a title.';
    else if (title.trim().length > 60) e.title = 'Keep the title under 60 characters.';
    if (amount === null) e.amount = 'Enter a valid amount (up to 2 decimals).';
    else if (amount <= 0) e.amount = 'Amount must be greater than zero.';
    else if (amount > 100_000_000_00) e.amount = 'Amount is too large.';
    if (!group) e.group = 'Select a group.';
    if (participants.length === 0) e.participants = 'Choose at least one participant.';
    if (splitType === 'custom' && amount) {
      if (shares.some((s) => s.amount < 0)) e.split = 'Enter valid amounts for every participant.';
      else if (remaining !== 0)
        e.split =
          remaining > 0
            ? `${formatMoney(remaining, currency)} still to assign.`
            : `Over by ${formatMoney(-remaining, currency)}.`;
    }
    if (!parseDateInput(dateText)) e.date = 'Use the format YYYY-MM-DD.';
    return e;
  }

  // live validation after first submit attempt
  useEffect(() => {
    if (submitted) setErrors(validate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, title, amountText, groupId, participants, splitType, custom, dateText]);

  function save() {
    setSubmitted(true);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length || !group || amount === null) return;
    const res = saveExpense(
      {
        groupId: group.id,
        title,
        amount,
        paidBy,
        splitType,
        shares,
        category,
        date: parseDateInput(dateText)!,
        notes,
      },
      editing?.id,
    );
    if (!res.ok) {
      setErrors({ form: res.error });
      return;
    }
    if (!editing) {
      setTitle('');
      setAmountText('');
      setNotes('');
      setCustom({});
      setSubmitted(false);
      setErrors({});
    }
    onSaved?.(res.id!, group.id);
  }

  if (data.groups.length === 0) {
    return (
      <EmptyState
        icon="people"
        title="Create a group first"
        message="Expenses belong to a group. Create one with your friends, roommates or travel buddies."
        actionLabel="Create group"
        onAction={() => router.push('/group/new')}
      />
    );
  }

  const toggleParticipant = (id: string) =>
    setParticipants((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <View>
      <Input
        label="Title"
        placeholder="e.g. Dinner at Marina"
        value={title}
        onChangeText={setTitle}
        error={errors.title}
        icon="create-outline"
        maxLength={60}
      />
      <Input
        label={`Amount (${currencySymbol(currency).trim()})`}
        placeholder="0.00"
        keyboardType="decimal-pad"
        value={amountText}
        onChangeText={(t) => setAmountText(t.replace(/[^0-9.,]/g, ''))}
        error={errors.amount}
        icon="cash-outline"
        style={{ fontSize: 20, fontWeight: '700' }}
      />

      <Text style={label}>Group</Text>
      <ChipRow>
        {data.groups.map((g) => (
          <Chip
            key={g.id}
            label={g.name}
            icon={groupCategoryMeta[g.category].icon as IconName}
            selected={g.id === groupId}
            onPress={() => setGroupId(g.id)}
          />
        ))}
      </ChipRow>
      {errors.group ? <Text style={errorText}>{errors.group}</Text> : null}

      {group ? (
        <>
          <Text style={[label, { marginTop: spacing.lg }]}>Paid by</Text>
          <ChipRow>
            {group.members.map((m) => (
              <Chip
                key={m.id}
                label={m.id === meId ? 'You' : m.name}
                selected={paidBy === m.id}
                onPress={() => setPaidBy(m.id)}
                color={colors.navy}
              />
            ))}
          </ChipRow>

          <Text style={[label, { marginTop: spacing.lg }]}>Split</Text>
          <Segmented
            value={splitType}
            onChange={setSplitType}
            options={[
              { value: 'equal', label: 'Equally' },
              { value: 'custom', label: 'Custom amounts' },
            ]}
          />

          <Card style={{ marginTop: spacing.md, paddingVertical: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text style={font.small}>Participants ({participants.length})</Text>
              <Pressable
                onPress={() =>
                  setParticipants(participants.length === group.members.length ? [] : group.members.map((m) => m.id))
                }
              >
                <Text style={{ color: colors.teal, fontWeight: '600', fontSize: 13 }}>
                  {participants.length === group.members.length ? 'Clear' : 'Select all'}
                </Text>
              </Pressable>
            </View>
            {group.members.map((m) => {
              const on = participants.includes(m.id);
              const share = shares.find((s) => s.memberId === m.id);
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
                  <Pressable
                    onPress={() => toggleParticipant(m.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                  >
                    <Ionicons
                      name={on ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={on ? colors.teal : colors.textFaint}
                    />
                    <View style={{ width: 10 }} />
                    <Avatar name={m.name} id={m.id} size={30} />
                    <Text style={{ marginLeft: 10, color: colors.navy, fontWeight: '600' }}>
                      {m.id === meId ? 'You' : m.name}
                    </Text>
                  </Pressable>
                  {on && splitType === 'equal' ? (
                    <Text style={{ color: colors.navySoft, fontWeight: '600' }}>
                      {share ? formatMoney(share.amount, currency) : '—'}
                    </Text>
                  ) : null}
                  {on && splitType === 'custom' ? (
                    <View style={{ width: 110 }}>
                      <Input
                        placeholder="0.00"
                        keyboardType="decimal-pad"
                        value={custom[m.id] ?? ''}
                        onChangeText={(t) => setCustom((c) => ({ ...c, [m.id]: t.replace(/[^0-9.,]/g, '') }))}
                        style={{ textAlign: 'right', paddingVertical: 6 }}
                        compact
                        accessibilityLabel={`Share for ${m.name}`}
                      />
                    </View>
                  ) : null}
                </View>
              );
            })}
            {splitType === 'custom' && amount ? (
              <View
                style={{
                  marginTop: 4,
                  padding: 10,
                  borderRadius: radius.sm,
                  backgroundColor: remaining === 0 ? colors.greenSoft : colors.redSoft,
                }}
              >
                <Text style={{ color: remaining === 0 ? colors.green : colors.red, fontWeight: '600', fontSize: 13 }}>
                  {remaining === 0
                    ? `All ${formatMoney(amount, currency)} assigned ✓`
                    : remaining > 0
                      ? `${formatMoney(remaining, currency)} left of ${formatMoney(amount, currency)}`
                      : `${formatMoney(-remaining, currency)} over the total`}
                </Text>
              </View>
            ) : null}
          </Card>
          {errors.participants ? <Text style={errorText}>{errors.participants}</Text> : null}
          {errors.split ? <Text style={errorText}>{errors.split}</Text> : null}
        </>
      ) : null}

      <Text style={[label, { marginTop: spacing.lg }]}>Category</Text>
      <ChipRow>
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

      <View style={{ marginTop: spacing.lg }}>
        <Input
          label="Date (YYYY-MM-DD)"
          value={dateText}
          onChangeText={setDateText}
          error={errors.date}
          icon="calendar-outline"
          maxLength={10}
        />
        <Input
          label="Notes (optional)"
          placeholder="Add a note"
          value={notes}
          onChangeText={setNotes}
          icon="document-text-outline"
          multiline
        />
      </View>

      {errors.form ? <Text style={[errorText, { marginBottom: 8 }]}>{errors.form}</Text> : null}
      <Button title={editing ? 'Save changes' : 'Save expense'} icon="checkmark" onPress={save} testID="save-expense" />
    </View>
  );
}

const label = { fontSize: 13, fontWeight: '600' as const, color: colors.navySoft, marginBottom: 8 };
const errorText = { color: colors.red, fontSize: 12, marginTop: 6 };

export function useSavedExpenseHandler() {
  return (expenseId: string, groupId: string) => {
    notify('Expense saved', 'Balances have been updated.');
    router.push(`/group/${groupId}`);
  };
}
