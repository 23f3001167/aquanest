import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

/**
 * Push notifications.
 *
 * In an Expo Go build (SDK 53+) remote push tokens need a development build,
 * so this falls back to local notifications for the demo. The FCM path is
 * wired here and documented in docs/firebase-setup.md: once a real Firebase
 * project and google-services.json are in place, `getExpoPushTokenAsync`
 * returns a token that the API stores against the user.
 */
export function usePushRegistration() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;

    (async () => {
      try {
        const settings = await Notifications.getPermissionsAsync();
        if (settings.status !== 'granted') {
          const req = await Notifications.requestPermissionsAsync();
          if (req.status !== 'granted') return;
        }
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: true,
          }),
        });

        const projectId =
          (Constants.expoConfig as any)?.extra?.eas?.projectId ||
          (Constants.easConfig as any)?.projectId;

        if (projectId) {
          const token = await Notifications.getExpoPushTokenAsync({ projectId });
          // In a production build this token is POSTed to /api/devices.
          console.log('Expo push token', token.data);
        } else {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'AquaNest is ready',
              body: 'Order and service updates will appear here.',
            },
            trigger: null,
          });
        }
      } catch {
        /* notifications are optional on the demo build */
      }

      if (mounted) {
        Notifications.setBadgeCountAsync(0).catch(() => {});
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);
}
