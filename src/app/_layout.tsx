import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '@/components/DialogHost';
import { AppProvider, useApp } from '@/context/AppContext';
import { colors } from '@/lib/theme';

function RootNavigator() {
  const { ready, user } = useApp();
  const signedIn = !!user;
  // When the user signs in or out, move to the right entry screen.
  const prev = useRef<boolean | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (prev.current !== null && prev.current !== signedIn) router.replace(signedIn ? '/home' : '/welcome');
    prev.current = signedIn;
  }, [ready, signedIn]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white }}>
        <ActivityIndicator color={colors.teal} size="large" />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.white } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="group/new" />
        <Stack.Screen name="group/[id]" />
        <Stack.Screen name="expense/new" />
        <Stack.Screen name="expense/[id]" />
        <Stack.Screen name="expense/edit/[id]" />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="settings" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
        <DialogHost />
      </AppProvider>
    </SafeAreaProvider>
  );
}
