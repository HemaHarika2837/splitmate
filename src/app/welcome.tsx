import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, IconName, Screen } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { colors, radius, spacing } from '@/lib/theme';

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'people', title: 'Groups for everything', text: 'Trips, roommates, dinners and events.' },
  { icon: 'git-compare', title: 'Fair, exact splits', text: 'Equal or custom shares, down to the cent.' },
  { icon: 'swap-horizontal', title: 'Fewer payments', text: 'Smart settle-up suggestions.' },
];

export default function Welcome() {
  const { loginDemo } = useApp();
  const [loading, setLoading] = useState(false);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Ionicons name="wallet" size={34} color={colors.white} />
        </View>
        <Text style={styles.brand}>SplitMate</Text>
        <Text style={styles.tagline}>Smart group expense manager.{'\n'}Know exactly who owes whom.</Text>
      </View>

      <View style={{ gap: spacing.md, marginVertical: spacing.xl }}>
        {FEATURES.map((f) => (
          <View key={f.title} style={styles.feature}>
            <View style={styles.featureIcon}>
              <Ionicons name={f.icon} size={20} color={colors.teal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ gap: spacing.md }}>
        <Button title="Create an account" onPress={() => router.push('/register')} />
        <Button title="Log in" variant="ghost" onPress={() => router.push('/login')} />
        <Button
          title="Try the demo"
          variant="secondary"
          icon="play-circle"
          loading={loading}
          testID="demo-login"
          onPress={async () => {
            setLoading(true);
            await loginDemo();
          }}
        />
      </View>
      <Text style={styles.note}>
        Your data is stored only on this device. SplitMate records payments between friends — it does not move money.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.navy,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  brand: { fontSize: 32, fontWeight: '800', color: colors.white, letterSpacing: -0.5 },
  tagline: { color: '#B9C6D8', textAlign: 'center', marginTop: 8, fontSize: 15, lineHeight: 22 },
  feature: { flexDirection: 'row', alignItems: 'center' },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featureTitle: { fontWeight: '700', color: colors.navy, fontSize: 15 },
  featureText: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  note: { textAlign: 'center', color: colors.textFaint, fontSize: 12, marginTop: spacing.xl, lineHeight: 18 },
});
