import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export async function triggerHaptic(
  style: 'light' | 'medium' | 'success' | 'warning' = 'light',
  enabled = true
) {
  if (!enabled || Platform.OS === 'web') return;
  try {
    if (style === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (style === 'warning') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else if (style === 'medium') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Graceful no-op on devices without haptic hardware
  }
}

export async function scheduleLocalReminder(params: {
  title: string;
  body: string;
  secondsFromNow?: number;
}): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const perms = await Notifications.getPermissionsAsync();
    let granted = perms.granted;
    if (!granted) {
      const req = await Notifications.requestPermissionsAsync();
      granted = req.granted;
    }
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: params.title,
        body: params.body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(5, params.secondsFromNow ?? 60),
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function ensureNotificationHandler() {
  if (Platform.OS === 'web') return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch {
    // Ignore on unsupported runtime
  }
}
