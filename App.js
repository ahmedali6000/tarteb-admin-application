import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  BackHandler,
  View,
  ActivityIndicator,
  Modal,
  Text
} from 'react-native';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Noenternet from './src/screens/EXscreens/Noenternet';
import { useNetInfo } from '@react-native-community/netinfo';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import RNRestart from 'react-native-restart';

const BASE_URL = 'https://admin.tarteb.app';
const LOGIN_URL = `${BASE_URL}/login`;
const HOME_URL = `${BASE_URL}/home`;

const App = () => {
  const webviewRef = useRef(null);
const [logoutLoading, setLogoutLoading] = useState(false);

  const [webviewKey, setWebviewKey] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(LOGIN_URL);
  const [isLoginPage, setIsLoginPage] = useState(true);
  const [loading, setLoading] = useState(false);

  /* ================= INIT APP ================= */
  useEffect(() => {
    const initApp = async () => {
      const token = await AsyncStorage.getItem('auth_token');
      if (!token) {
        setIsLoginPage(true);
        setCurrentUrl(LOGIN_URL);
        return;
      }

      try {
        const res = await fetch(`${BASE_URL}/mobile-login?token=${token}`);
        const json = await res.json();

        if (json?.status && json?.token) {
          await AsyncStorage.setItem('auth_token', json.token);
          setIsLoginPage(false);
          setCurrentUrl(HOME_URL);
        } else {
          await AsyncStorage.removeItem('auth_token');
          setIsLoginPage(true);
          setCurrentUrl(LOGIN_URL);
        }
      } catch {
        setIsLoginPage(true);
        setCurrentUrl(LOGIN_URL);
      }
    };

    initApp();
  }, []);

  /* ================= FCM ================= */
  useEffect(() => {
    let mounted = true;

    const setupFCM = async () => {
      if (!isLoginPage) return;

      try {
        await messaging().requestPermission();
        const fcm = await messaging().getToken();
        if (mounted && fcm) {
          await AsyncStorage.setItem('fcm_token', fcm);
        }

        return messaging().onMessage(async msg => {
          await notifee.displayNotification({
            title: msg.notification?.title,
            body: msg.notification?.body,
            android: {
              channelId: 'default',
              smallIcon: 'ic_launcher',
            },
          });
        });
      } catch {}
    };

    const unsub = setupFCM();

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (webviewRef.current) {
        webviewRef.current.goBack();
        return true;
      }
      return false;
    });

    return () => {
      mounted = false;
      backHandler.remove();
      if (typeof unsub === 'function') unsub();
    };
  }, [isLoginPage]);

  /* ================= WEBVIEW MESSAGES ================= */
  const onMessage = async event => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      if (data.type === 'showLoading') setLoading(true);
      if (data.type === 'hideLoading') setLoading(false);

      if (data.type === 'saveToken' && data.token) {
        await AsyncStorage.setItem('auth_token', data.token);
        setLoading(false);
        setIsLoginPage(false);
        setCurrentUrl(HOME_URL);
        setWebviewKey(k => k + 1);
      }

     if (data.type === 'logout') {
        setLogoutLoading(true);

        setTimeout(async () => {
          await AsyncStorage.clear(); // يمسح كل حاجة
          setLogoutLoading(false);

          RNRestart.Restart(); // إعادة تشغيل التطبيق بالكامل
        }, 3000);
      }
      if (data.type === 'requestFCM') {
        const fcm = await AsyncStorage.getItem('fcm_token');
        webviewRef.current?.injectJavaScript(
          `window.receiveFCM && window.receiveFCM("${fcm || ''}");`
        );
      }
    } catch {}
  };

  /* ================= INJECTED JS ================= */
  const injectedJS = `
    (function () {
      const form = document.querySelector('form');
      if (!form) return;

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'showLoading' }));

        const data = {};
        form.querySelectorAll('input').forEach(i => data[i.name] = i.value);

        let finished = false;
        const fallback = setTimeout(() => {
          if (!finished && window.receiveFCM) window.receiveFCM('');
        }, 1200);

        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'requestFCM' }));

        window.receiveFCM = function (fcm) {
          if (finished) return;
          finished = true;
          clearTimeout(fallback);

          if (fcm) data.fcm_token = fcm;

          fetch(form.action, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Mobile-App': '1'
            },
            body: JSON.stringify(data)
          })
          .then(r => r.json())
          .then(res => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'hideLoading' }));

            const token =
              res?.token ||
              res?.data?.token ||
              res?.access_token ||
              null;

            if (token) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'saveToken',
                token
              }));
            } else {
              alert(res?.message || 'Login failed');
            }
          })
          .catch(() => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'hideLoading' }));
          });
        };
      });
    })();
    true;
  `;

  const netInfo = useNetInfo();
  if (netInfo.isInternetReachable === false) return <Noenternet />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <WebView
        key={webviewKey}
        ref={webviewRef}
        source={{ uri: currentUrl, headers: { 'X-Mobile-App': '1' } }}
        injectedJavaScript={isLoginPage ? injectedJS : ''}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
      />

      <Modal transparent visible={loading}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </Modal>

      <Modal transparent visible={logoutLoading}>
        <View style={styles.loadingContainer}>
          <View style={{  backgroundColor: 'rgba(0,0,0,0.5)', padding:20,borderRadius:20}}>
          <ActivityIndicator size="large" color="#fff" />
          <View style={{ marginTop: 15 , }}>
            <Text style={{ color: '#fff', fontSize: 16 }}>
              جاري تسجيل الخروج...
            </Text>
          </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loadingContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default App;
