import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Avatar, Button, Input, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { isValidEmail } from '@/lib/format';
import { avatarColors, colors, spacing } from '@/lib/theme';

export default function EditProfile() {
  const { user, updateProfile } = useApp();
  const me = user!;
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [color, setColor] = useState(me.avatarColor);
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});

  async function save() {
    const e: typeof errors = {};
    if (name.trim().length < 2) e.name = 'Name must be at least 2 characters.';
    if (!isValidEmail(email)) e.email = 'Enter a valid email address.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = await updateProfile({ name, email, avatarColor: color });
    if (!res.ok) return setErrors({ form: res.error });
    router.back();
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Edit profile" />
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Avatar name={name || me.name} id={me.id} color={color} size={84} />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: spacing.lg }}>
          {avatarColors.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              accessibilityLabel={`Avatar colour ${c}`}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: c,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {color === c ? <Ionicons name="checkmark" size={18} color={colors.white} /> : null}
            </Pressable>
          ))}
        </View>
      </View>
      <Input label="Full name" value={name} onChangeText={setName} error={errors.name} icon="person-outline" maxLength={40} />
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        icon="mail-outline"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      {errors.form ? <Text style={{ color: colors.red, marginBottom: spacing.md }}>{errors.form}</Text> : null}
      <Button title="Save changes" icon="checkmark" onPress={save} />
    </Screen>
  );
}
