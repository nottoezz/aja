import { Platform } from 'react-native';

/**
 * Run animations on the native thread on iOS and Android. The web has no
 * native animation module (asking for it there only logs a warning), so it
 * animates in JavaScript.
 */
export const USE_NATIVE_DRIVER = Platform.OS !== 'web';
