import React, { useState } from "react";
import {
  View,
  Text,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FontAwesome, MaterialIcons, Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import server from "@/server";
const signin: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userType = (params.type as string) || "Farmer";
  const [fullPhoneNumber, setFullPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [forgotPasswordPhone, setForgotPasswordPhone] = useState("");
  // API Endpoints
  const API_LOGIN = `${server}/accounts/login`;
  const API_FORGOT_PASSWORD = `${server}/accounts/send_forgot_password_otp`;

  const handleLogin = async () => {
    setLoading(true);
    if (!fullPhoneNumber || !password) {
      Toast.show({
          type: "error",
          text1: "Please Enter mobile number and password",
        });
        setLoading(false);
      return;
    }
    let formattedPhoneNumber = fullPhoneNumber;
    if (!formattedPhoneNumber.startsWith("+91")) {
      formattedPhoneNumber = `+91${formattedPhoneNumber}`;
    }
    try {
      const response = await fetch(API_LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            attributes: {
              type: userType,
              full_phone_number: formattedPhoneNumber,
              password: password,
            },
          },
        }),
      });

      const data = await response.json();
      if (response.ok) {
        await AsyncStorage.setItem("authToken", data.meta.token);
        await AsyncStorage.setItem("refreshToken", data.meta.refresh_token);
        await AsyncStorage.setItem("userId", data.meta.id.toString());
        await AsyncStorage.setItem("userType", userType); // Store user type for future redirects
        // Route based on user type
        if (userType === "Trader") {
          router.replace("/trader");
        } else {
          router.replace("/");
        }
      } else {
        setLoading(false);
        Toast.show({
          type: "error",
          text1: "Invalid Credentials",
        });
      }
    } catch (error) {
      setLoading(false);
      Toast.show({
        type: "error",
        text1: "Something went wrong !",
        text2: "Sign up first !",
      });
    }
  };

  const handleGetOTP = async () => {
    if (!forgotPasswordPhone.trim()) {
      Toast.show({
        type: "error",
        text1: "Please Enter your mobile number.",
      });
      return;
    }
    setForgot(true);
    let formattedPhoneNumber = forgotPasswordPhone.trim();
    if (!formattedPhoneNumber.startsWith("+91")) {
      formattedPhoneNumber = `+91${formattedPhoneNumber}`;
    }
    try {
      const response = await fetch(API_FORGOT_PASSWORD, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            attributes: {
              type: userType,
              full_phone_number: formattedPhoneNumber,
            },
          },
        }),
      });

      const data = await response.json();
      console.log(data,'data for forgot password');
      if (data.token) {
        //await AsyncStorage.setItem("otpToken", data.token);(to do for production);
        //below authtoken needs to be set over here only when twillio is not set
        //until twillio part is not clear
        await AsyncStorage.setItem("otpToken", data.token);
        await AsyncStorage.setItem("mobileno", formattedPhoneNumber);
        await AsyncStorage.setItem("purpose", "resetpassword");
        setForgot(false);
        setShowForgotPasswordModal(false);
        setForgotPasswordPhone("");
        router.replace("/verifyotp");
      } else {
        setForgot(false);
        // Handle errors array format: {"errors": [{"field_name": "error message"}, ...]}
        if (data.errors && Array.isArray(data.errors)) {
          const errorMessages: string[] = [];
          data.errors.forEach((errorObj: any) => {
            Object.entries(errorObj).forEach(([field, message]) => {
              if (Array.isArray(message)) {
                message.forEach((msg: string) => {
                  errorMessages.push(msg);
                });
              } else {
                errorMessages.push(message as string);
              }
            });
          });
          Toast.show({
            type: "error",
            text1: errorMessages[0] || "Error resetting password",
            text2: errorMessages.length > 1 ? errorMessages.slice(1).join("\n") : undefined,
            visibilityTime: 4000,
          });
        } else {
          Toast.show({
            type: "error",
            text1: data.message || "Error resetting password",
          });
        }
      }
    } catch (error) {
      setForgot(false);
      Toast.show({
        type: "error",
        text1: "Something went wrong !",
      });
    }
  };

  return (
    <ImageBackground
      source={require("../assets/images/firstpage.png")}
      style={styles.background}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidingView}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.container}>
            <View style={styles.headerRow}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.replace("/initialpage")}
              >
                <Ionicons name="arrow-back" size={24} color="#2C5E1A" />
              </TouchableOpacity>
              <Image
                source={require("../assets/images/logo.png")}
                style={styles.logo}
              />
              <View style={styles.userTypeBadge}>
                <Ionicons
                  name={userType === "Farmer" ? "leaf" : "storefront"}
                  size={16}
                  color="#2C5E1A"
                />
                <Text style={styles.userTypeText}>{userType}</Text>
              </View>
            </View>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Login to get started</Text>

            <View style={styles.inputContainer}>
              <FontAwesome
                name="user"
                size={20}
                color="green"
                style={styles.icon}
              />
              <TextInput
                placeholder="Mobile Number"
                keyboardType="phone-pad"
                style={styles.input}
                value={fullPhoneNumber}
                onChangeText={setFullPhoneNumber}
              />
            </View>

            <View style={styles.inputContainer}>
              <MaterialIcons
                name="lock"
                size={22}
                color="green"
                style={styles.icon}
              />
              <TextInput
                placeholder="********"
                secureTextEntry={secureText}
                style={styles.input}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setSecureText(!secureText)}>
                <MaterialIcons
                  name={secureText ? "visibility-off" : "visibility"}
                  size={22}
                  color="gray"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => setShowForgotPasswordModal(true)}>
              <Text style={styles.forgotPassword}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.loginText}>Login</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.signupText}>
              Create an account?{" "}
              <Text
                style={styles.signupLink}
                onPress={() => router.push({
                  pathname: "/signup",
                  params: { type: userType },
                })}
              >
                Sign Up
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Modal */}
      <Modal
        visible={showForgotPasswordModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setShowForgotPasswordModal(false);
          setForgotPasswordPhone("");
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.forgotPasswordModalContainer}>
            <Text style={styles.modalTitle}>Forgot Password</Text>
            <Text style={styles.modalSubtitle}>
              Enter your mobile number to receive OTP
            </Text>

            <View style={styles.modalInputContainer}>
              <FontAwesome
                name="user"
                size={20}
                color="green"
                style={styles.icon}
              />
              <TextInput
                placeholder="Mobile Number"
                keyboardType="phone-pad"
                style={styles.modalInput}
                value={forgotPasswordPhone}
                onChangeText={setForgotPasswordPhone}
                maxLength={10}
              />
            </View>

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setShowForgotPasswordModal(false);
                  setForgotPasswordPhone("");
                }}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalGetOTPButton, forgot && styles.modalButtonDisabled]}
                onPress={handleGetOTP}
                disabled={forgot}
              >
                {forgot ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalGetOTPButtonText}>Get OTP</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ImageBackground>
  );
};

export default signin;

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingBottom: 0,
  },
  container: {
    backgroundColor: "white",
    width: "100%",
    padding: 20,
    borderTopLeftRadius: 40, // Only top-left corner is rounded
    alignItems: "center",
    elevation: 5,
    minHeight: 400,
  },
  logo: {
    width: 100,
    height: 100,
    resizeMode: "contain",
    position: "absolute",
    left: "50%",
    marginLeft: -50,
    zIndex: 0,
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
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    width: "100%",
    paddingHorizontal: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
  },
  forgotPassword: {
    color: "green",
    alignSelf: "flex-end",
    marginBottom: 15,
    fontSize: 14,
  },
  loginButton: {
    backgroundColor: "#2C5E1A",
    paddingVertical: 12,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 15,
  },
  loginText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  signupText: {
    fontSize: 16,
    color: "#555",
    // paddingBottom: 25,
  },
  signupLink: {
    fontWeight: "bold",
    color: "#2C5E1A",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 20,
    paddingHorizontal: 10,
    position: "relative",
    minHeight: 100,
  },
  backButton: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    padding: 8,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  userTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#2C5E1A",
    zIndex: 1,
  },
  userTypeText: {
    marginLeft: 5,
    fontSize: 11,
    fontWeight: "600",
    color: "#2C5E1A",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  forgotPasswordModalContainer: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
    width: "100%",
    maxWidth: 400,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2C5E1A",
    textAlign: "center",
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
  },
  modalInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 20,
    height: 50,
  },
  modalInput: {
    flex: 1,
    fontSize: 16,
  },
  modalButtonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: "#f0f0f0",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  modalCancelButtonText: {
    color: "#555",
    fontWeight: "bold",
    fontSize: 16,
  },
  modalGetOTPButton: {
    flex: 1,
    backgroundColor: "#2C5E1A",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  modalGetOTPButtonText: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 16,
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },
});
