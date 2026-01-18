import { AppRegistry, PermissionsAndroid, Platform } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, {
  AndroidImportance,
  AndroidVisibility,
  EventType,
} from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';

// -------------------------------------------------------
// 📌 0. طلب إذن الإشعارات لأندرويد 13+
// -------------------------------------------------------
async function requestNotificationPermission() {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log('✔ Notification permission granted');
      } else {
        console.log('❌ Notification permission denied');
      }
    } catch (err) {
      console.log('⚠️ Permission error:', err);
    }
  }
}

// ننفذه مباشرة عند تشغيل التطبيق
requestNotificationPermission();

// -------------------------------------------------------
// 📌 1. إنشاء قناة الإشعارات (يتم تنفيذها مرة واحدة فقط)
// -------------------------------------------------------
async function setupNotificationChannel() {
  try {
    await notifee.createChannel({
      id: 'default',
      name: 'Default Notifications',
      sound: 'default',
      importance: AndroidImportance.HIGH,
      visibility: AndroidVisibility.PUBLIC,
    });
  } catch (e) {
    console.log("⚠️ Channel creation error:", e);
  }
}

// -------------------------------------------------------
// 📌 2. استقبال الإشعارات في الخلفية (Background Handler)
// -------------------------------------------------------
messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log('📩 Background message:', remoteMessage);

  await setupNotificationChannel();

  await notifee.displayNotification({
    title: remoteMessage.notification?.title || 'رسالة جديدة',
    body: remoteMessage.notification?.body || 'تم استلام إشعار جديد',
    android: {
      channelId: 'default',
      smallIcon: 'ic_launcher',
      sound: 'default',
      pressAction: { id: 'default' },
    },
  });
});

// -------------------------------------------------------
// 📌 3. التعامل مع الضغط على الإشعار في الخلفية
// -------------------------------------------------------
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    console.log('👆 Notification pressed:', detail.notification);
  }
});

// -------------------------------------------------------
// 📌 4. استقبال الإشعارات في وضع foreground
// -------------------------------------------------------
messaging().onMessage(async remoteMessage => {
  console.log('📩 Foreground message:', remoteMessage);

  await setupNotificationChannel();

  await notifee.displayNotification({
    title: remoteMessage.notification?.title || 'رسالة جديدة',
    body: remoteMessage.notification?.body || 'إشعار أثناء استخدام التطبيق',
    android: {
      channelId: 'default',
      smallIcon: 'ic_launcher',
      sound: 'default',
      pressAction: { id: 'default' },
    },
  });
});

// -------------------------------------------------------
// 📌 5. تسجيل التطبيق
// -------------------------------------------------------
AppRegistry.registerComponent(appName, () => App);
