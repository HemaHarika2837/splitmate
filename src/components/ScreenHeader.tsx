import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { colors, font, spacing } from '@/lib/theme';
import { IconButton } from './ui';

/** Header for stack (non-tab) screens with a back button. */
export function ScreenHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg }}>
      <IconButton
        icon="chevron-back"
        label="Go back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
      <Text style={[font.h2, { flex: 1, marginLeft: spacing.md }]} numberOfLines={1}>
        {title}
      </Text>
      {right}
      <View style={{ width: 0, backgroundColor: colors.white }} />
    </View>
  );
}
