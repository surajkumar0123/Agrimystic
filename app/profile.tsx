import React, { useState, lazy, Suspense } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  Alert,
} from "react-native";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Lazy-loaded components
const componentsMap = {
  YourOrders: lazy(() => import("@/components/profile/YourOrders")),
  HelpCenter: lazy(() => import("@/components/profile/HelpCenter")),
  ManageAccount: lazy(() => import("@/components/profile/ManageAccount")),
  WishList: lazy(() => import("@/components/profile/WishList")),
  CommunityContent: lazy(() => import("@/components/profile/CommunityContent")),
  Subscription: lazy(() => import("@/components/profile/Subscription")),
  FarmDetails: lazy(() => import("@/components/profile/FarmDetails")),
  WeatherAlert: lazy(() => import("@/components/profile/WeatherAlert")),
  AddyourAddress: lazy(() => import("@/components/profile/AddyourAddress")),
};

// List of menu items
const menuItems = [
  { title: "Your Orders", icon: "shopping-bag", component: "YourOrders" },
  { title: "Wish List", icon: "heart", component: "WishList" },
  {
    title: "Add your Address",
    icon: "address-card",
    component: "AddyourAddress",
  },
  { title: "Manage Account", icon: "cogs", component: "ManageAccount" },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [activeComponent, setActiveComponent] = useState<string | null>(null);

  // Toggle function for opening/closing a component
  const toggleComponent = (component: string) => {
    setActiveComponent((prev) => (prev === component ? null : component));
  };

  // Logout function
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.clear();
            // Navigate to home screen after logout
            router.replace("/");
          } catch (error) {
            console.error("Error clearing AsyncStorage:", error);
            Alert.alert("Error", "Failed to logout. Please try again.");
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
      {/* Search Bar */}
      <View style={styles.backgroundCircle} />
      {/* Decorative Dots */}
      <View style={styles.dot} />
      <View style={[styles.dot, styles.dot2]} />
      <View style={[styles.dot, styles.dot3]} />
      <View style={[styles.dot, styles.dot4]} />
      <View style={[styles.dot, styles.dot5]} />
      <ScrollView style={styles.menuContainer}>
        <View style={styles.containerr}>
      {/* Back Button */}
      <TouchableOpacity onPress={() => router.replace("/")} style={styles.backButton}>
        <Ionicons name="arrow-back" size={24} color="black" />
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Profile Settings</Text>
    </View>
        <View style={styles.settingCard}>
          {menuItems.map((item) => {
            const isActive = activeComponent === item.component;
            const DynamicComponent =
              componentsMap[item.component as keyof typeof componentsMap];

            return (
              <View key={item.title} style={styles.menuItemWrapper}>
                {/* Menu Item */}
                <TouchableOpacity
                  style={styles.settingItem}
                  onPress={() => toggleComponent(item.component)}
                >
                  <FontAwesome
                    name={item.icon as keyof typeof FontAwesome.glyphMap}
                    size={20}
                    color="black"
                  />
                  <Text style={styles.settingText}>{item.title}</Text>
                  <Ionicons name="chevron-forward" size={20} color="gray" />
                </TouchableOpacity>

                {/* Expandable Component */}
                {isActive && (
                  <View style={styles.componentContainer}>
                    <Suspense
                      fallback={
                        <ActivityIndicator size="large" color="black" />
                      }
                    >
                      <DynamicComponent />
                    </Suspense>
                  </View>
                )}
              </View>
            );
          })}

          {/* Logout Item */}
          <View style={styles.menuItemWrapper}>
            <TouchableOpacity
              style={[styles.settingItem, styles.logoutItem]}
              onPress={handleLogout}
            >
              <FontAwesome name="sign-out" size={20} color="#FF3B30" />
              <Text style={[styles.settingText, styles.logoutText]}>
                Logout
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    position: "relative",
    padding: 10,
  },
  containerr: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  backButton: {
    marginRight: 10,
  },
  backgroundCircle: {
    position: "absolute",
    width: 400, // Adjust for better placement
    height: 400,
    borderRadius: 200,
    backgroundColor: "#C5E8CA", // Semi-transparent greenish shade
    bottom: 20,
    right: -200,
  },
  content: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    padding: 10,
  },
  menuContainer: {
    flex: 1,
  },
  settingCard: {
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 15,
  },
  menuItemWrapper: {
    marginBottom: 12,
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  settingText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 10,
    color: "#000",
  },
  componentContainer: {
    padding: 10,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
    borderRadius: 10,
    marginTop: 5,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
  },
  logoutItem: {
    borderBottomWidth: 0, // Remove bottom border for last item
  },
  logoutText: {
    color: "#FF3B30", // Red color for logout text
    fontWeight: "500",
  },
  dot: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#C5E8CA",
    opacity: 0.6,
  },
  dot2: {
    top: "12%",
    left: "55%",
  },
  dot3: {
    top: "22%",
    right: "10%",
  },
  dot4: {
    top: "48%",
    left: "8%",
  },
  dot5: {
    top: "85%",
    left: "17%",
  },
});
