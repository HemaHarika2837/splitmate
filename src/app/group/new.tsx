import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Avatar, Button, Card, Chip, IconName, Input, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, font, groupCategoryMeta, spacing } from '@/lib/theme';
import { GROUP_CATEGORIES, type GroupCategory } from '@/lib/types';

export default function NewGroup() {
  const { user, createGroup } = useApp();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroupCategory>('Travel');
  const [memberName, setMemberName] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ name?: string; member?: string; form?: string }>({});

  function addMember() {
    const n = memberName.trim();
    if (!n) return setErrors({ ...errors, member: 'Enter a name.' });
    if (n.length > 30) return setErrors({ ...errors, member: 'Name is too long.' });
    if ([...members, user!.name].some((m) => m.toLowerCase() === n.toLowerCase()))
      return setErrors({ ...errors, member: `${n} is already added.` });
    setMembers([...members, n]);
    setMemberName('');
    setErrors({ ...errors, member: undefined });
  }

  function submit() {
    if (!name.trim()) return setErrors({ name: 'Give your group a name.' });
    const res = createGroup(name, category, members);
    if (!res.ok) return setErrors({ form: res.error });
    router.replace(`/group/${res.id}`);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="New group" />
      <Input
        label="Group name"
        placeholder="e.g. Goa Trip 2026"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setErrors({ ...errors, name: undefined });
        }}
        error={errors.name}
        icon="people-outline"
        maxLength={40}
      />
      <Text style={labelStyle}>Category</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.lg }}>
        {GROUP_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            icon={groupCategoryMeta[c].icon as IconName}
            color={groupCategoryMeta[c].color}
            selected={category === c}
            onPress={() => setCategory(c)}
          />
        ))}
      </View>

      <Text style={labelStyle}>Members</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Add a friend's name"
            value={memberName}
            onChangeText={setMemberName}
            onSubmitEditing={addMember}
            error={errors.member}
            icon="person-add-outline"
            returnKeyType="done"
          />
        </View>
        <Button title="Add" variant="secondary" onPress={addMember} style={{ paddingHorizontal: 16 }} />
      </View>
      <Card style={{ paddingVertical: spacing.sm, marginBottom: spacing.xl }}>
        <MemberLine name={user!.name} id={user!.id} label="You (admin)" />
        {members.map((m) => (
          <MemberLine
            key={m}
            name={m}
            id={m}
            onRemove={() => setMembers(members.filter((x) => x !== m))}
          />
        ))}
        {members.length === 0 ? (
          <Text style={[font.tiny, { paddingVertical: 6 }]}>Add at least one friend to split with (you can also add later).</Text>
        ) : null}
      </Card>
      {errors.form ? <Text style={{ color: colors.red, marginBottom: spacing.md }}>{errors.form}</Text> : null}
      <Button title="Create group" icon="checkmark" onPress={submit} testID="create-group" />
    </Screen>
  );
}

function MemberLine({ name, id, label, onRemove }: { name: string; id: string; label?: string; onRemove?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
      <Avatar name={name} id={id} size={30} />
      <Text style={{ flex: 1, marginLeft: 10, color: colors.navy, fontWeight: '600' }}>{label ?? name}</Text>
      {onRemove ? (
        <Pressable onPress={onRemove} accessibilityLabel={`Remove ${name}`} hitSlop={8}>
          <Ionicons name="close-circle" size={22} color={colors.textFaint} />
        </Pressable>
      ) : null}
    </View>
  );
}

const labelStyle = { fontSize: 13, fontWeight: '600' as const, color: colors.navySoft, marginBottom: 8 };
