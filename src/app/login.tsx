import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Button, Input, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/lib/demo';
import { isValidEmail } from '@/lib/format';
import { colors, font, spacing } from '@/lib/theme';

export default function Login() {
  const { login, loginDemo } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const e: typeof errors = {};
    if (!isValidEmail(email)) e.email = 'Enter a valid email address.';
    if (!password) e.password = 'Enter your password.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) setErrors({ form: res.error });
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="" />
      <Text style={font.h1}>Welcome back</Text>
      <Text style={[font.small, { marginBottom: spacing.xl, marginTop: 4 }]}>Log in to see your groups and balances.</Text>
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
        placeholder="Your password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        onSubmitEditing={submit}
      />
      {errors.form ? <Text style={{ color: colors.red, marginBottom: spacing.md }}>{errors.form}</Text> : null}
      <Button title="Log in" onPress={submit} loading={loading} testID="login-submit" />
      <View style={{ height: spacing.md }} />
      <Button title="Use demo account" variant="secondary" icon="play-circle" onPress={() => loginDemo()} />
      <Text style={[font.tiny, { textAlign: 'center', marginTop: spacing.sm }]}>
        Demo login: {DEMO_EMAIL} / {DEMO_PASSWORD}
      </Text>
      <Pressable onPress={() => router.replace('/register')} style={{ marginTop: spacing.xl, alignItems: 'center' }}>
        <Text style={font.small}>
          New to SplitMate? <Text style={{ color: colors.teal, fontWeight: '700' }}>Create an account</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}
