import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider, useTheme, typography } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { QuickAddSheet } from '../features/transactions/QuickAddSheet';
import { ensureNotificationHandler } from '../services/device/deviceHelpers';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AnimatedBrandSplash({ onDone }: { onDone: () => void }) {
  const scale = useSharedValue(0.84);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 420 });
    scale.value = withSequence(
      withTiming(1.04, { duration: 520 }),
      withTiming(1, { duration: 280 })
    );
    const timer = setTimeout(onDone, 1050);
    return () => clearTimeout(timer);
  }, [onDone, opacity, scale]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View exiting={FadeOut.duration(260)} style={styles.splash}>
      <Animated.View style={[styles.splashInner, logoStyle]}>
        <Image
          source={require('../assets/splash-icon.png')}
          style={styles.splashImage}
          resizeMode="contain"
        />
        <Text style={[typography.display, { color: '#F4F6FA', letterSpacing: -0.5 }]}>
          FinFlow AI
        </Text>
        <Text style={[typography.caption, { color: '#A2ADC1', marginTop: 4 }]}>
          Personal Finance Intelligence
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

function AppShell() {
  const { isDark, colors } = useTheme();
  const isHydrated = useAppStore((s) => s.isHydrated);
  const hydrate = useAppStore((s) => s.hydrate);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    ensureNotificationHandler();
    hydrate().finally(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, [hydrate]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="budgets" />
        <Stack.Screen name="goals" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="news" />
        <Stack.Screen name="subscriptions" />
        <Stack.Screen name="simulator" />
        <Stack.Screen name="import-center" />
        <Stack.Screen name="backup" />
        <Stack.Screen name="safe-to-spend" />
        <Stack.Screen name="settings" />
      </Stack>
      <QuickAddSheet />
      {(showSplash || !isHydrated) ? (
        <AnimatedBrandSplash onDone={() => setShowSplash(false)} />
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  const themeMode = useAppStore((s) => s.preferences?.themeMode ?? 'dark');
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider mode={themeMode}>
          <AppShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0B1020',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  splashInner: {
    alignItems: 'center',
  },
  splashImage: {
    width: 148,
    height: 148,
    marginBottom: 8,
  },
});
