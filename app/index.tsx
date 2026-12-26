import React from 'react';
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useAppStore } from '../store/useAppStore';

export default function IndexGate() {
  const isHydrated = useAppStore((s) => s.isHydrated);
  const activeProfile = useAppStore((s) => s.activeProfile);

  if (!isHydrated) {
    return <View style={{ flex: 1, backgroundColor: '#0B1020' }} />;
  }

  if (!activeProfile) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
