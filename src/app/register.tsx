import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Button, Input, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { isValidEmail } from '@/lib/format';
import { colors, font, spacing } from '@/lib/theme';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm' | 'form', string>>;

export default function Register() {
  const { register } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = 'Enter your name (at least 2 characters).';
    if (!isValidEmail(email)) e.email = 'Enter a valid email address.';
    if (password.length < 6) e.password = 'Use at least 6 characters.';
    if (confirm !== password) e.confirm = 'Passwords do not match.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    const res = await register(name, email, password);
    setLoading(false);
    if (!res.ok) setErrors({ form: res.error });
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="" />
      <Text style={font.h1}>Create account</Text>
      <Text style={[font.small, { marginBottom: spacing.xl, marginTop: 4 }]}>Start splitting expenses in seconds.</Text>
      <Input label="Full name" icon="person-outline" placeholder="Jane Doe" value={name} onChangeText={setName} error={errors.name} />
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 6 characters"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        error={errors.password}
      />
      <Input
        label="Confirm password"
        icon="lock-closed-outline"
        placeholder="Repeat password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        onSubmitEditing={submit}
      />
      {errors.form ? <Text style={{ color: colors.red, marginBottom: spacing.md }}>{errors.form}</Text> : null}
      <Button title="Create account" onPress={submit} loading={loading} testID="register-submit" />
      <Pressable onPress={() => router.replace('/login')} style={{ marginTop: spacing.xl, alignItems: 'center' }}>
        <Text style={font.small}>
          Already have an account? <Text style={{ color: colors.teal, fontWeight: '700' }}>Log in</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}
