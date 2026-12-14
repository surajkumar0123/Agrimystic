import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useRef } from "react";
import "react-native-reanimated";
import { useColorScheme } from "@/hooks/useColorScheme";
import Toast from "react-native-toast-message";
import { SafeAreaView } from "react-native-safe-area-context";
import { StyleSheet, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const hasCheckedAuth = useRef(false);
  const [loaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  useEffect(() => {
    // Set status bar background color for Android
    if (Platform.OS === "android") {
      SystemUI.setBackgroundColorAsync("#E8F5E9");
    }
  }, []);

  useEffect(() => {
    const checkAuthAndRedirect = async () => {
      if (!loaded || hasCheckedAuth.current) return;
      hasCheckedAuth.current = true;

      try {
        const token = await AsyncStorage.getItem("authToken");
        if (token) {
          // User is logged in, redirect based on user type
          const userType = await AsyncStorage.getItem("userType");
          if (userType === "Trader") {
            router.replace("/trader");
          } else {
            router.replace("/");
          }
        }
      } catch (error) {
        console.log("Error checking auth during splash:", error);
      } finally {
        // Hide splash screen after auth check
        SplashScreen.hideAsync();
      }
    };

    checkAuthAndRedirect();
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <SafeAreaView style={styles.container}>
        <Stack>
          <Stack.Screen name="initialpage" options={{ headerShown: false }} />
          <Stack.Screen name="signin" options={{ headerShown: false }} />
          <Stack.Screen name="profile" options={{ headerShown: false }} />
          <Stack.Screen name="trader" options={{ headerShown: false }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="verifyotp" options={{ headerShown: false }} />
          <Stack.Screen name="productdetail" options={{ headerShown: false }} />
          <Stack.Screen name="merchant/product" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="dark" />
        <Toast />
      </SafeAreaView>
    </ThemeProvider>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
