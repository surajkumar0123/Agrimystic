import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import server from "@/server";

const initialpage: React.FC = () => {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await AsyncStorage.getItem("authToken");
        if (token) {
          // Validate token by making a quick API call
          try {
            const response = await fetch(`${server}/accounts/details`, {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                token: token || "",
              },
            });
            
            // If token is valid, redirect based on user type
            if (response.ok) {
              const userType = await AsyncStorage.getItem("userType");
              if (userType === "Trader") {
                router.replace("/trader");
              } else {
                router.replace("/");
              }
              return;
            } else {
              // Token is invalid, clear it
              console.log("Invalid token detected, clearing auth data");
              await AsyncStorage.removeItem("authToken");
              await AsyncStorage.removeItem("refreshToken");
              await AsyncStorage.removeItem("userId");
              await AsyncStorage.removeItem("userType");
            }
          } catch (apiError) {
            // Network error or API failure, clear token to prevent loop
            console.log("Error validating token:", apiError);
            await AsyncStorage.removeItem("authToken");
            await AsyncStorage.removeItem("refreshToken");
            await AsyncStorage.removeItem("userId");
            await AsyncStorage.removeItem("userType");
          }
        }
      } catch (error) {
        console.log("Error checking auth:", error);
      } finally {
        setIsChecking(false);
      }
    };
    checkAuth();
  }, []);

  const handlepress = (path: string, type: string) => {
    // Navigate to signin page with type as route parameter
    router.push({
      pathname: `/${path}`,
      params: { type },
    });
  };

  // Show loading indicator while checking auth
  if (isChecking) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
        <ImageBackground
          source={require("../assets/images/firstpage.png")}
          style={styles.background}
        >
          <View style={[styles.container, styles.loadingContainer]}>
            <ActivityIndicator size="large" color="#2C5E1A" />
          </View>
        </ImageBackground>
      </>
    );
  }
  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
      <ImageBackground
        source={require("../assets/images/firstpage.png")}
        style={styles.background}
      >
        <View style={styles.container}>
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
          />
          <Text style={styles.title}>Agrimystic</Text>
          <Text style={styles.subtitle}>Your Farming Journey Starts Here</Text>

          <TouchableOpacity
            style={styles.optionButton}
            onPress={() => handlepress("signin", "Farmer")}
          >
            <View style={styles.iconContainer}>
              <Ionicons name="leaf-outline" size={30} color="white" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.optionTitle}>I am a Farmer</Text>
              <Text style={styles.optionSubtitle}>
                Grow, manage, and sell your crops
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.optionButton}
            onPress={() => handlepress("signin", "Trader")}
          >
            <View style={styles.iconContainer}>
              <Ionicons name="storefront-outline" size={30} color="white" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.optionTitle}>I am a Trader</Text>
              <Text style={styles.optionSubtitle}>
                Buy Agricultural products from Farmers
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </>
  );
};

export default initialpage;

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  container: {
    backgroundColor: "white",
    width: "100%",
    padding: 20,
    borderTopLeftRadius: 40, // Only top-left corner is rounded (matching login page)
    position: "absolute",
    bottom: 0,
    alignItems: "center",
    elevation: 5,
    paddingBottom: 30,
  },
  logo: {
    width: 80,
    height: 80,
    resizeMode: "contain",
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2C5E1A",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#555",
    marginBottom: 30,
    textAlign: "center",
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    width: "100%",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  iconContainer: {
    backgroundColor: "#2C5E1A",
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  textContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 18,
    color: "#2C5E1A",
    fontWeight: "bold",
    marginBottom: 3,
  },
  optionSubtitle: {
    fontSize: 14,
    color: "#555",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
});
