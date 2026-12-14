export default {
  expo: {
    name: "Agrimystic",
    slug: "Agrimystic",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/images/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff",
    },
    updates: {
      fallbackToCacheTimeout: 0,
      url: "https://u.expo.dev/d9f7a91b-2e2d-403c-b4d2-c535486de386", // ← add this
    },
    runtimeVersion: {
      policy: "appVersion", // ← add this
    },
    assetBundlePatterns: ["**/*"],
    ios: {
      bundleIdentifier: "com.surajkr0123.agrimystic",
      supportsTablet: true,
    },
    android: {
      package: "com.surajkr0123.agrimystic",
      newArchEnabled: true,
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#FFFFFF",
      },
      statusBar: {
        barStyle: "dark-content",
        backgroundColor: "#E8F5E9",
        translucent: false,
      },
    },
    web: {
      favicon: "./assets/images/favicon.png",
    },
    extra: {
      eas: {
        projectId: "d9f7a91b-2e2d-403c-b4d2-c535486de386",
      },
    },
    scheme: "agrimystic",
    plugins: [
      "expo-router",
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Allow $(PRODUCT_NAME) to use your location.",
        },
      ],
    ],
  },
};
