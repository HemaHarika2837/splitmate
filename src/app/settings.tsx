import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Button, Card, Chip, Input, Screen, SectionHeader } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { confirm, notify } from '@/lib/dialogs';
import { CURRENCIES } from '@/lib/format';
import { colors, font, spacing } from '@/lib/theme';

export default function Settings() {
  const { user, updateProfile, changePassword, resetData, deleteAccount } = useApp();
  const me = user!;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Account settings" />

      <SectionHeader title="Currency" />
      <Card>
        <Text style={[font.small, { marginBottom: spacing.md }]}>
          Used to display amounts. Changing it does not convert existing values.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CURRENCIES.map((c) => (
            <Chip
              key={c.code}
              label={`${c.symbol} ${c.code}`}
              selected={me.currency === c.code}
              onPress={() => updateProfile({ currency: c.code })}
            />
          ))}
        </View>
      </Card>

      <SectionHeader title="Change password" />
      <Card>
        <Input label="Current password" secureTextEntry value={current} onChangeText={setCurrent} icon="lock-closed-outline" />
        <Input
          label="New password"
          secureTextEntry
          value={next}
          onChangeText={setNext}
          icon="key-outline"
          error={pwError}
          placeholder="At least 6 characters"
        />
        <Button
          title="Update password"
          variant="secondary"
          onPress={async () => {
            const res = await changePassword(current, next);
            if (!res.ok) return setPwError(res.error);
            setPwError(null);
            setCurrent('');
            setNext('');
            notify('Password updated');
          }}
        />
      </Card>

      <SectionHeader title="Data" />
      <Card style={{ gap: spacing.md }}>
        <Text style={font.small}>
          All data is stored locally on this device with AsyncStorage. Nothing is uploaded and no real payments are made.
        </Text>
        <Button
          title={me.isDemo ? 'Reset demo data' : 'Clear all my groups & expenses'}
          variant="ghost"
          icon="refresh"
          onPress={async () => {
            const ok = await confirm(
              me.isDemo ? 'Reset demo data?' : 'Clear all data?',
              me.isDemo
                ? 'Restores the original sample groups and expenses.'
                : 'Permanently deletes all your groups, expenses and payments on this device. This cannot be undone.',
              me.isDemo ? 'Reset' : 'Clear',
              true,
            );
            if (ok) await resetData();
          }}
        />
        <Button
          title="Delete account"
          variant="danger"
          icon="trash-outline"
          onPress={async () => {
            const ok = await confirm(
              'Delete account?',
              'Your account and all its data will be permanently removed from this device. This cannot be undone.',
              'Delete',
              true,
            );
            if (ok) await deleteAccount();
          }}
        />
      </Card>
      <Text style={[font.tiny, { textAlign: 'center', marginTop: spacing.xl, color: colors.textFaint }]}>SplitMate v1.0.0</Text>
    </Screen>
  );
}
