import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ExpenseRow } from '@/components/domain';
import { GroupBalances } from '@/components/GroupBalances';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  Avatar,
  Button,
  Card,
  Chip,
  EmptyState,
  IconBadge,
  IconButton,
  IconName,
  Input,
  Screen,
  SectionHeader,
  Segmented,
} from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { confirm, notify } from '@/lib/dialogs';
import { formatMoney } from '@/lib/format';
import { summarizeGroup } from '@/lib/selectors';
import { colors, font, groupCategoryMeta, radius, spacing } from '@/lib/theme';
import { GROUP_CATEGORIES } from '@/lib/types';

type TabKey = 'expenses' | 'balances' | 'members';

export default function GroupDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, data, addMember, removeMember, deleteGroup, updateGroup } = useApp();
  const me = user!;
  const group = data.groups.find((g) => g.id === id);
  const summary = useMemo(() => (group ? summarizeGroup(group, data, me.id) : null), [group, data, me.id]);
  const [tab, setTab] = useState<TabKey>('expenses');
  const [newMember, setNewMember] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');

  if (!group || !summary) {
    return (
      <Screen>
        <ScreenHeader title="Group" />
        <EmptyState icon="alert-circle-outline" title="Group not found" message="It may have been deleted." />
      </Screen>
    );
  }
  const meta = groupCategoryMeta[group.category];
  const expenses = [...summary.expenses].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title={group.name}
        right={
          <IconButton
            icon="trash-outline"
            color={colors.red}
            bg={colors.redSoft}
            label="Delete group"
            onPress={async () => {
              const ok = await confirm(
                'Delete group?',
                `This permanently deletes "${group.name}" with its ${summary.expenses.length} expenses and payments on this device. This cannot be undone.`,
                'Delete',
                true,
              );
              if (ok) {
                deleteGroup(group.id);
                router.back();
              }
            }}
          />
        }
      />

      <View style={{ backgroundColor: colors.navy, borderRadius: radius.xl, padding: spacing.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <IconBadge icon={meta.icon as IconName} color={'#5EEAD4'} size={44} />
          <View style={{ marginLeft: spacing.md, flex: 1 }}>
            <Text style={{ color: '#B9C6D8', fontSize: 13 }}>
              {group.category} · {group.members.length} members
            </Text>
            <Text style={{ color: colors.white, fontSize: 26, fontWeight: '800' }}>
              {formatMoney(summary.total, me.currency)}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setEditName(group.name);
              setEditing(!editing);
            }}
            accessibilityLabel="Edit group"
          >
            <Ionicons name="create-outline" size={22} color="#B9C6D8" />
          </Pressable>
        </View>
        <Text style={{ color: colors.white, marginTop: spacing.md, fontWeight: '600' }}>
          {summary.myNet === 0
            ? 'You are settled up in this group'
            : summary.myNet > 0
              ? `You are owed ${formatMoney(summary.myNet, me.currency)}`
              : `You owe ${formatMoney(-summary.myNet, me.currency)}`}
        </Text>
      </View>

      {editing ? (
        <Card style={{ marginTop: spacing.md }}>
          <Input label="Group name" value={editName} onChangeText={setEditName} maxLength={40} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.md }}>
            {GROUP_CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={c}
                icon={groupCategoryMeta[c].icon as IconName}
                color={groupCategoryMeta[c].color}
                selected={group.category === c}
                onPress={() => updateGroup(group.id, { category: c })}
              />
            ))}
          </View>
          <Button
            title="Save"
            onPress={() => {
              const res = updateGroup(group.id, { name: editName });
              if (!res.ok) notify('Could not save', res.error);
              else setEditing(false);
            }}
          />
        </Card>
      ) : null}

      <Button
        title="Add expense"
        icon="add-circle"
        onPress={() => router.push({ pathname: '/expense/new', params: { groupId: group.id } })}
        style={{ marginTop: spacing.md }}
      />

      <View style={{ marginTop: spacing.lg }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'expenses', label: `Expenses` },
            { value: 'balances', label: 'Balances' },
            { value: 'members', label: 'Members' },
          ]}
        />
      </View>

      {tab === 'expenses' &&
        (expenses.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No expenses in this group"
            message="Add the first shared expense to start tracking."
          />
        ) : (
          <Card style={{ paddingVertical: spacing.xs, marginTop: spacing.lg }}>
            {expenses.map((e, i) => (
              <View key={e.id} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}>
                <ExpenseRow
                  expense={e}
                  group={group}
                  meId={me.id}
                  currency={me.currency}
                  showGroup={false}
                  onPress={() => router.push(`/expense/${e.id}`)}
                />
              </View>
            ))}
          </Card>
        ))}

      {tab === 'balances' && (
        <View style={{ marginTop: spacing.lg }}>
          {group.members.length < 2 ? (
            <Text style={font.small}>Add members to start splitting.</Text>
          ) : (
            <GroupBalances summary={summary} meId={me.id} currency={me.currency} />
          )}
        </View>
      )}

      {tab === 'members' && (
        <>
          <SectionHeader title={`Members (${group.members.length})`} />
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Input
                placeholder="New member name"
                value={newMember}
                onChangeText={(t) => {
                  setNewMember(t);
                  setMemberError(null);
                }}
                error={memberError}
                icon="person-add-outline"
                maxLength={30}
              />
            </View>
            <Button
              title="Add"
              variant="secondary"
              style={{ paddingHorizontal: 16 }}
              onPress={() => {
                const res = addMember(group.id, newMember);
                if (!res.ok) setMemberError(res.error);
                else setNewMember('');
              }}
            />
          </View>
          <Card style={{ paddingVertical: spacing.sm }}>
            {group.members.map((m) => {
              const net = summary.net[m.id] ?? 0;
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
                  <Avatar name={m.name} id={m.id} size={34} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ color: colors.navy, fontWeight: '600' }}>{m.id === me.id ? `${m.name} (you)` : m.name}</Text>
                    <Text style={font.tiny}>
                      {net === 0 ? 'settled' : net > 0 ? `gets back ${formatMoney(net, me.currency)}` : `owes ${formatMoney(-net, me.currency)}`}
                    </Text>
                  </View>
                  {m.id !== me.id ? (
                    <Pressable
                      accessibilityLabel={`Remove ${m.name}`}
                      onPress={async () => {
                        if (!(await confirm('Remove member?', `Remove ${m.name} from ${group.name}?`, 'Remove', true))) return;
                        const res = removeMember(group.id, m.id);
                        if (!res.ok) notify('Cannot remove member', res.error);
                      }}
                    >
                      <Ionicons name="remove-circle-outline" size={22} color={colors.red} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </Card>
        </>
      )}
    </Screen>
  );
}
