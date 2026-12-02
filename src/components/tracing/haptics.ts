import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** A small buzz: `light` for a finished stroke, `success` for a finished letter. */
export function haptic(kind: 'light' | 'success') {
  if (Platform.OS === 'web') return;
  const done =
    kind === 'success'
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  done.catch(() => {}); // no haptics on this device; nothing to do
}
