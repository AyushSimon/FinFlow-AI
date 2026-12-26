import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import {
  CalendarDays,
  Home,
  LayoutGrid,
  ListOrdered,
  Plus,
  Sparkles,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, sizes, spacing } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { triggerHaptic } from '../../services/device/deviceHelpers';

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const setQuickAddOpen = useAppStore((s) => s.setQuickAddOpen);
  const hapticsEnabled = useAppStore((s) => s.preferences?.hapticsEnabled ?? true);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.tabBarBorder,
            borderTopWidth: 1,
            height: sizes.tabBarHeight + Math.max(insets.bottom, 6),
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="activity"
          options={{
            title: 'Activity',
            tabBarIcon: ({ color, size }) => <ListOrdered size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Calendar',
            tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="coach"
          options={{
            title: 'Coach',
            tabBarIcon: ({ color, size }) => <Sparkles size={size} color={color} strokeWidth={2.1} />,
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: 'More',
            tabBarIcon: ({ color, size }) => <LayoutGrid size={size} color={color} strokeWidth={2.1} />,
          }}
        />
      </Tabs>

      {/* Prominent floating Quick Add button */}
      <Pressable
        onPress={() => {
          triggerHaptic('medium', hapticsEnabled);
          setQuickAddOpen(true, null);
        }}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            bottom: sizes.tabBarHeight + Math.max(insets.bottom, 6) + spacing.sm,
            transform: [{ scale: pressed ? 0.94 : 1 }],
            shadowColor: colors.primary,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Quick add transaction"
      >
        <Plus size={26} color={colors.white} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing.md,
    width: sizes.fabSize,
    height: sizes.fabSize,
    borderRadius: sizes.fabSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.42,
    shadowRadius: 16,
    elevation: Platform.OS === 'android' ? 8 : 6,
  },
});
