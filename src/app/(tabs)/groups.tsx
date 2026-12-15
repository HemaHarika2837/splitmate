import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GroupCard } from '@/components/domain';
import { Chip, ChipRow, EmptyState, IconButton, IconName, PageTitle, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { summarizeAll } from '@/lib/selectors';
import { colors, groupCategoryMeta, spacing } from '@/lib/theme';
import { GROUP_CATEGORIES, type GroupCategory } from '@/lib/types';

export default function Groups() {
  const { user, data } = useApp();
  const me = user!;
  const [filter, setFilter] = useState<GroupCategory | 'All'>('All');
  const summary = useMemo(() => summarizeAll(data, me.id), [data, me.id]);
  const list = summary.groups.filter((g) => filter === 'All' || g.group.category === filter);

  return (
    <Screen>
      <PageTitle
        title="Groups"
        subtitle={`${data.groups.length} group${data.groups.length === 1 ? '' : 's'}`}
        right={
          <IconButton
            icon="add"
            label="Create group"
            bg={colors.teal}
            color={colors.white}
            onPress={() => router.push('/group/new')}
          />
        }
      />
      {data.groups.length > 0 && (
        <View style={{ marginBottom: spacing.lg }}>
          <ChipRow>
            <Chip label="All" selected={filter === 'All'} onPress={() => setFilter('All')} />
            {GROUP_CATEGORIES.map((c) => (
              <Chip
                key={c}
                label={c}
                icon={groupCategoryMeta[c].icon as IconName}
                color={groupCategoryMeta[c].color}
                selected={filter === c}
                onPress={() => setFilter(c)}
              />
            ))}
          </ChipRow>
        </View>
      )}
      {data.groups.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No groups yet"
          message="Create a group for a trip, your flat, a dinner club or an event, then add members."
          actionLabel="Create your first group"
          onAction={() => router.push('/group/new')}
        />
      ) : list.length === 0 ? (
        <EmptyState icon="filter" title={`No ${filter} groups`} message="Try another category." />
      ) : (
        list.map((s) => (
          <GroupCard
            key={s.group.id}
            summary={s}
            currency={me.currency}
            onPress={() => router.push(`/group/${s.group.id}`)}
          />
        ))
      )}
    </Screen>
  );
}
