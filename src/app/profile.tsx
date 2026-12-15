import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Avatar, Button, Card, IconName, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { confirm } from '@/lib/dialogs';
import { formatDate, formatMoney } from '@/lib/format';
import { summarizeAll } from '@/lib/selectors';
import { colors, font, spacing } from '@/lib/theme';

export default function Profile() {
  const { user, data, logout } = useApp();
  const me = user!;
  const summary = useMemo(() => summarizeAll(data, me.id), [data, me.id]);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Profile" />
      <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
        <Avatar name={me.name} id={me.id} color={me.avatarColor} size={76} />
        <Text style={[font.h2, { marginTop: spacing.md }]}>{me.name}</Text>
        <Text style={font.small}>{me.email}</Text>
        {me.isDemo ? (
          <View style={{ backgroundColor: colors.tealSoft, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginTop: 8 }}>
            <Text style={{ color: colors.tealDark, fontWeight: '700', fontSize: 12 }}>Demo account</Text>
          </View>
        ) : null}
        <Text style={[font.tiny, { marginTop: 8 }]}>Member since {formatDate(me.createdAt)}</Text>
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.md }}>
        <Stat label="Groups" value={String(data.groups.length)} />
        <Stat label="Expenses" value={String(data.expenses.length)} />
        <Stat label="Your share" value={formatMoney(summary.myShare, me.currency)} />
      </View>

      <Card style={{ marginTop: spacing.lg, paddingVertical: spacing.xs }}>
        <MenuItem icon="person-circle-outline" label="Edit profile" onPress={() => router.push('/edit-profile')} />
        <MenuItem icon="settings-outline" label="Account settings" onPress={() => router.push('/settings')} />
        <MenuItem icon="bar-chart-outline" label="Insights" onPress={() => router.push('/analytics')} last />
      </Card>

      <Button
        title="Log out"
        variant="danger"
        icon="log-out-outline"
        style={{ marginTop: spacing.xl }}
        testID="logout"
        onPress={async () => {
          if (await confirm('Log out?', 'Your data stays saved on this device.', 'Log out')) await logout();
        }}
      />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, padding: spacing.md, alignItems: 'center' }}>
      <Text style={{ fontWeight: '800', color: colors.navy, fontSize: 16 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={font.tiny}>{label}</Text>
    </Card>
  );
}

export function MenuItem({ icon, label, onPress, last }: { icon: IconName; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Ionicons name={icon} size={22} color={colors.teal} />
      <Text style={{ flex: 1, marginLeft: 12, color: colors.navy, fontWeight: '600', fontSize: 15 }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
    </Pressable>
  );
}
