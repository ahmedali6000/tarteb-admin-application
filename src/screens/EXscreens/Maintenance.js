import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  BackHandler,
  View,
  ActivityIndicator,
  Text,
  Modal,
} from 'react-native';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Noenternet from './src/screens/EXscreens/Noenternet';
import { useNetInfo } from '@react-native-community/netinfo';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';

const BASE_URL = "https://sell.sauqly.com";
const LOGIN_URL = `${BASE_URL}/login`;
const HOME_URL = `${BASE_URL}/home`;

const App = () => {
  const [webviewKey, setWebviewKey] = useState(0);
  const webviewRef = useRef(null);
  const [currentUrl, setCurrentUrl] = useState(LOGIN_URL);
  const [isLoginPage, setIsLoginPage] = useState(true);
  const [loading, setLoading] = useState(false); // ← loading state

  // تحميل auth token عند بداية التشغيل
  useEffect(() => {
    const initApp = async () => {
      const token = await AsyncStorage.getItem("auth_token");
      if (token) {
        try {
          const res = await fetch(`${BASE_URL}/mobile-login?token=${token}`);
          const json = await res.json();
          if (json.status) {
            await AsyncStorage.setItem("auth_token", json.token);
            setCurrentUrl(HOME_URL);
            setIsLoginPage(false);
          } else {
            setCurrentUrl(LOGIN_URL);
            setIsLoginPage(true);
            await AsyncStorage.removeItem("auth_token");
          }
        } catch (err) {
          console.error("❌ Error checking token:", err);
          setCurrentUrl(LOGIN_URL);
          setIsLoginPage(true);
        }
      } else {
        setCurrentUrl(LOGIN_URL);
        setIsLoginPage(true);
      }
    };
    initApp();
  }, []);

  const onMessage = async (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      // عند الضغط على زر تسجيل الدخول في WebView
      if (data.type === "showLoading") {
        setLoading(true);
      }

      if (data.type === "hideLoading") {
        setLoading(false);
      }

      if (data.type === "saveToken") {
        setLoading(false); // إزالة loading عند نجاح login
        await AsyncStorage.setItem("auth_token", data.token);
        setCurrentUrl(HOME_URL);
        setIsLoginPage(false);
      }

      if (data.type === "logout") {
        await AsyncStorage.removeItem("auth_token");
        await AsyncStorage.removeItem("fcm_token");
        setIsLoginPage(true);
        setCurrentUrl(LOGIN_URL);
        setWebviewKey(prev => prev + 1);
      }

      if (data.type === "requestFCM") {
        const fcmToken = await AsyncStorage.getItem("fcm_token");
        if (fcmToken) {
          const js = `if (window.receiveFCM) { window.receiveFCM("${fcmToken}"); }`;
          webviewRef.current.injectJavaScript(js);
        }
      }

    } catch (err) {
      console.log("parse error:", err);
    }
  };

  // Injected JS للـ WebView مع إرسال show/hide loading
  const injectedJS = `
  (function () {
    function setupLogin() {
      const form = document.querySelector("form");
      if (!form) return;

      form.addEventListener("submit", function (e) {
        e.preventDefault();

        window.ReactNativeWebView.postMessage(JSON.stringify({ type: "showLoading" }));

        const inputs = form.querySelectorAll("input");
        const data = {};
        inputs.forEach(input => { data[input.name] = input.value; });

        // اطلب FCM
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: "requestFCM" }));

        // دايماً جهّز receiveFCM حتى لو اتأخر
        window.receiveFCM = function (fcmToken) {
          data["fcm_token"] = fcmToken;

          fetch(form.action, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Mobile-App": "1" },
            body: JSON.stringify(data)
          })
          .then(res => res.json())
          .then(result => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: "hideLoading" }));

            if (result.status && result.token) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: "saveToken", token: result.token }));
            } else {
              window.showErrorPopup(result.message || "بيانات تسجيل الدخول غير صحيحة");
            }
          })
          .catch(() => {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: "hideLoading" }));
            window.showErrorPopup("تعذر الاتصال بالسيرفر");
          });
        };
      });
    }

    // ننتظر تحميل الصفحة بالكامل
    document.addEventListener("DOMContentLoaded", setupLogin);

    // Popup Error Style
    const style = document.createElement("style");
    style.innerHTML = \`
      #errorPopup {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #ff4d4d;
        padding: 20px;
        color: white;
        font-size: 18px;
        border-radius: 10px;
        width: 80%;
        text-align: center;
        display: none;
        z-index: 999999;
      }
    \`;
    document.head.appendChild(style);

    // Popup Structure
    const popup = document.createElement("div");
    popup.id = "errorPopup";
    popup.innerHTML = "<span id='errorText'></span>";
    document.body.appendChild(popup);

    window.showErrorPopup = function(msg) {
      document.getElementById("errorText").innerText = msg;
      popup.style.display = "block";
      setTimeout(() => {
        popup.style.display = "none";
      }, 2500);
    };

  })();
  true;
`;


  const netInfo = useNetInfo();
  if (netInfo.isInternetReachable === false) return <Noenternet />;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* WebView */}
      <WebView
        key={webviewKey}
        ref={webviewRef}
        source={{ uri: currentUrl, headers: { "X-Mobile-App": "1" } }}
        injectedJavaScript={injectedJS}
        javaScriptEnabled
        domStorageEnabled
        onMessage={onMessage}
        startInLoadingState
      />

      {/* Loading Overlay */}
      <Modal transparent visible={loading} animationType="fade">
        <View style={styles.loadingContainer}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.loadingText}>جاري تسجيل الدخول...</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  loadingContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    padding: 20,
    backgroundColor: '#333',
    borderRadius: 10,
    alignItems: 'center',
  },
  loadingText: { color: '#fff', marginTop: 10, fontSize: 16 },
});

export default App;
