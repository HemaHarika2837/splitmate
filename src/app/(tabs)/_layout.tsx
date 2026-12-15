import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { ColorValue, Platform, View } from 'react-native';
import { colors, shadow } from '@/lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const tabIcon =
  (active: IconName, inactive: IconName) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <Ionicons name={focused ? active : inactive} size={22} color={color as string} />
  );

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.white,
          height: Platform.OS === 'web' ? 64 : undefined,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tabs.Screen name="groups" options={{ title: 'Groups', tabBarIcon: tabIcon('people', 'people-outline') }} />
      <Tabs.Screen
        name="add"
        options={{
          title: 'Add',
          tabBarLabel: () => null,
          tabBarIcon: () => (
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: colors.teal,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: Platform.OS === 'web' ? 0 : 14,
                ...shadow,
                shadowOpacity: 0.25,
              }}
            >
              <Ionicons name="add" size={30} color={colors.white} />
            </View>
          ),
          tabBarAccessibilityLabel: 'Add expense',
        }}
      />
      <Tabs.Screen name="balances" options={{ title: 'Balances', tabBarIcon: tabIcon('scale', 'scale-outline') }} />
      <Tabs.Screen name="history" options={{ title: 'Activity', tabBarIcon: tabIcon('receipt', 'receipt-outline') }} />
    </Tabs>
  );
}
