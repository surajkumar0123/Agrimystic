import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  Platform,
  TouchableOpacity,
  StatusBar,
  SafeAreaView,
  Image,
} from "react-native";
import { LogBox } from 'react-native';
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import { useRouter } from "expo-router";
import server from "@/server";
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested',
]);
export default function HomeScreen() {
  const [userName, setUserName] = useState("There");
  const [image, setImage] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const isLoggedIn = async () => {
      //await AsyncStorage.clear();//logout thing
      const token = await AsyncStorage.getItem("authToken");
        if (!token) {
          router.replace("/initialpage");
          return;
        }
      try {
        const response = await fetch(`${server}/accounts/details`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            token: token || "",
          },
        });
        
        // If API call fails (401, 403, etc.), token is invalid - clear it and redirect
        if (!response.ok) {
          console.log("Invalid token, clearing auth data");
          await AsyncStorage.removeItem("authToken");
          await AsyncStorage.removeItem("refreshToken");
          await AsyncStorage.removeItem("userId");
          await AsyncStorage.removeItem("userType");
          router.replace("/initialpage");
          return;
        }
        
        const data = await response.json();
        console.log(data,'data for home screen');
        await AsyncStorage.setItem("phoneno",data.data.attributes.full_phone_number);
        await AsyncStorage.setItem("name",data.data.attributes.full_name);
        setUserName(data.data.attributes.first_name || "User");
        setImage(data.data.attributes.profile_image || null); // Default to null if no image
      } catch (error) {
        console.log("Error retrieving user name:", error);
        // On network error, clear token to prevent loop
        await AsyncStorage.removeItem("authToken");
        await AsyncStorage.removeItem("refreshToken");
        await AsyncStorage.removeItem("userId");
        await AsyncStorage.removeItem("userType");
        router.replace("/initialpage");
      }
    };
    isLoggedIn();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
     <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
      {/* Semi-Circle Background */}
      <View style={styles.semiCircle} />

      {/* Header Section */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>👋 Hello!</Text>
          <Text style={styles.userName}>{userName}</Text>
        </View>

        {/* Profile Icon (Redirects to Profile Page) */}
      
          <TouchableOpacity style={{ alignItems: "center" }} onPress={() => router.replace("/profile")}>
            {image ? (
              <Image
                source={{ uri: image }}
                style={{
                  width: wp(12),
                  height: wp(12),
                  borderRadius: wp(6),
                }}
              />
            ) : (
              <>
                <Icon name="account-circle" size={wp(12)} color="#4A4A4A" />
                <Text style={styles.profile}>My Profile</Text>
              </>
            )}
          </TouchableOpacity>
       
      </View>

      {/* Card Grid */}
      <View style={styles.cardContainer}>
        <TouchableOpacity style={[styles.card, styles.lightGreen]}onPress={() => router.replace("/crop")}>
          <Icon name="spa" size={40} color="#000" />
          <Text style={styles.cardText}>Choose your crop</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.card, styles.darkGreen]} onPress={() => router.replace("/shop")}>
          <Icon name="shopping-cart" size={40} color="#000" />
          <Text style={styles.cardText}>Shop Online</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.card, styles.darkGreen]} onPress={() => router.replace("/community")}>
          <Icon name="groups" size={40} color="#000" />
          <Text style={styles.cardText}>Community</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.card, styles.lightGreen]}onPress={() => router.replace("/help")}>
          <Icon name="help-outline" size={40} color="#000" />
          <Text style={styles.cardText}>Help</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E6F4EA",
    padding: wp(6),
    paddingTop: Platform.OS === "android" ? 25 : 0,
  },
  profile: {
    fontWeight: "600",
    color: "#4A4A4A",
  },
  semiCircle: {
    position: "absolute",
    top: hp(10),
    left: -wp(76),
    width: wp(150),
    height: wp(155),
    borderRadius: wp(75),
    backgroundColor: "#C5E8CA",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: hp(3),
  },
  greeting: {
    fontSize: hp(2),
    fontWeight: "600",
    color: "#4A4A4A",
  },
  userName: {
    fontSize: hp(4),
    fontWeight: "700",
    color: "#4A4A4A",
    marginLeft: 15,
  },
  cardContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: hp(4),
  },
  card: {
    width: wp(40),
    height: hp(20),
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: hp(2),
  },
  lightGreen: {
    backgroundColor: "rgba(43, 103, 71, 0.5)",
  },
  darkGreen: {
    backgroundColor: "#90CBA4",
  },
  cardText: {
    marginTop: hp(1),
    fontSize: hp(2),
    fontWeight: "600",
    color: "#000",
  },
});
