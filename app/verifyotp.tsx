import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FontAwesome } from "@expo/vector-icons";
import server from "@/server";
import Toast from "react-native-toast-message";

const VerifyOTP: React.FC = () => {
  const router = useRouter();
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [fullPhoneNumber, setFullPhoneNumber] = useState("");
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [loader, setLoader] = useState(false);
  const [purpose, setPurpose] = useState<string | null>(null);
  const [mobileno, setMobileno] = useState<string | null>(null);
  const [userType, setUserType] = useState<string>("Farmer");
  const [isOTPVerified, setIsOTPVerified] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (typeof mobileno === "string") {
      setFullPhoneNumber(mobileno);
    }
  }, [mobileno]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const storedPurpose = await AsyncStorage.getItem("purpose");
        const storedMobile = await AsyncStorage.getItem("mobileno");
        const signupData = await AsyncStorage.getItem("signupdata");
        
        setPurpose(storedPurpose);
        setMobileno(storedMobile);
        
        // Get user type from signup data if available
        if (signupData) {
          const parsedData = JSON.parse(signupData);
          setUserType(parsedData.type || "Farmer");
        }
      } catch (error) {
        console.error("Error loading data from AsyncStorage:", error);
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "Failed to load data. Please try again.",
        });
      }
    };

    loadData();
  }, []);

  const validatePassword = (password: string) => {
    const passwordRegex =
      /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;
    return passwordRegex.test(password);
  };

  const handleChange = (text: string, index: number) => {
    if (text.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);
    if (text && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleBackspace = (index: number) => {
    if (index >= 0) {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      if (index > 0) inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTPForSignup = async () => {
    setLoading(true);
    const otpCode = otp.join("");
    if (otpCode.length < 4) {
      Toast.show({
        type: "error",
        text1: "Incomplete OTP",
        text2: "Please enter the 4-digit OTP.",
      });
      setLoading(false);
      return;
    }
    try {
      const token = await AsyncStorage.getItem("otpToken");
      const response = await fetch(`${server}/accounts/verify_signup_otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token || ""
        },
        body: JSON.stringify({ otp: Number(otpCode) }),
      });
      
      if (!response.ok) {
        throw new Error("Invalid OTP");
      }
      
      const data = await response.json();
      setLoading(false);      
        await AsyncStorage.removeItem("signupdata");
        await AsyncStorage.removeItem("otpToken");
        await AsyncStorage.removeItem("purpose");
        router.replace("/initialpage");
    } catch (error) {
      setLoading(false);
      Toast.show({
        type: "error",
        text1: "Verification Failed",
        text2: "Invalid OTP. Please try again.",
      });
      console.error(error);
    }
  };
  const handleVerifyOTPForResetPassword = async () => {
    setLoading(true);
    const otpCode = otp.join("");
    if (otpCode.length < 4) {
      Toast.show({
        type: "error",
        text1: "Incomplete OTP",
        text2: "Please enter the 4-digit OTP.",
      });
      setLoading(false);
      return;
    }
    try {
      const token = await AsyncStorage.getItem("otpToken");
      const response = await fetch(`${server}/accounts/verify_forgot_password_otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token || ""
        },
        body: JSON.stringify({ otp: Number(otpCode) }),
      });
      
      if (!response.ok) {
        throw new Error("Invalid OTP");
      }
      
      const data = await response.json();
      setLoading(false);
      setShowPasswordInput(true);
      setIsOTPVerified(true);
      await AsyncStorage.setItem("otpToken", data.token);
      
      Toast.show({
        type: "success",
        text1: "OTP Verified",
        text2: "Please create your new password.",
      });
    } catch (error) {
      setLoading(false);
      Toast.show({
        type: "error",
        text1: "Verification Failed",
        text2: "Invalid OTP. Please try again.",
      });
      console.error(error);
    }
  };

  const handleVerifyOTP = () => {
    if (purpose === "resetpassword") {
      handleVerifyOTPForResetPassword();
    } else {
      handleVerifyOTPForSignup();
    }
  };

  const handleResendOTPForSignup = async () => {
    if (!fullPhoneNumber) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Phone number not found.",
      });
      return;
    }
    
    setResendLoading(true);
    try {
      const signupData = await AsyncStorage.getItem("signupdata");
      if (!signupData) {
        throw new Error("Signup data not found");
      }

      const formData = JSON.parse(signupData);
      const formattedPhoneNumber = `+91${formData.full_phone_number}`;

      const response = await fetch(`${server}/accounts/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            attributes: {
              ...formData,
              full_phone_number: formattedPhoneNumber,
            },
          },
        }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to resend OTP");
      }
      
      const data = await response.json();
      await AsyncStorage.setItem("otpToken", data.token);
      setResendLoading(false);
      
      Toast.show({
        type: "success",
        text1: "OTP Sent",
        text2: "New OTP has been sent to your phone.",
      });
    } catch (error) {
      setResendLoading(false);
      Toast.show({
        type: "error",
        text1: "Failed to Resend",
        text2: "Failed to send OTP. Please try again.",
      });
      console.error(error);
    }
  };

  const handleResendOTPForResetPassword = async () => {
    if (!fullPhoneNumber) {
      Toast.show({
        type: "error",
        text1: "Phone Number Required",
        text2: "Please enter your phone number.",
      });
      return;
    }
    
    setResendLoading(true);
    try {
      const response = await fetch(`${server}/accounts/send_forgot_password_otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            attributes: {
              type: userType,
              full_phone_number: fullPhoneNumber,
            },
          },
        }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to resend OTP");
      }
      
      const data = await response.json();
      await AsyncStorage.setItem("otpToken", data.token);
      setResendLoading(false);
      
      Toast.show({
        type: "success",
        text1: "OTP Sent",
        text2: "New OTP has been sent to your phone.",
      });
    } catch (error) {
      setResendLoading(false);
      Toast.show({
        type: "error",
        text1: "Failed to Resend",
        text2: "Failed to send OTP. Please try again.",
      });
      console.error(error);
    }
  };

  const handleResendOTP = () => {
    if (purpose === "resetpassword") {
      handleResendOTPForResetPassword();
    } else {
      handleResendOTPForSignup();
    }
  };

  const handlePasswordReset = async () => {
    if (!password || password.length < 6) {
      Toast.show({
        type: "error",
        text1: "Invalid Password",
        text2: "Password must be at least 6 characters.",
      });
      return;
    }
    
    if (!validatePassword(password)) {
      Toast.show({
        type: "error",
        text1: "Weak Password",
        text2: "Use 8+ chars with uppercase, number & special character.",
      });
      return;
    }
    
    setLoader(true);
    try {
      const token = await AsyncStorage.getItem("otpToken");
      const response = await fetch(`${server}/accounts/reset_password`, {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json", 
          token: token || "" 
        },
        body: JSON.stringify({password: password }),
      });

      if (response.ok) {
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Password changed successfully.",
        });
        await AsyncStorage.removeItem("otpToken");
        await AsyncStorage.removeItem("purpose");
        router.replace("/initialpage");
      } else {
        const errorData = await response.json();
        Toast.show({
          type: "error",
          text1: "Reset Failed",
          text2: errorData.message || "Failed to reset password.",
        });
      }
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Something went wrong. Please try again.",
      });
      console.error(error);
    }
    setLoader(false);
  };

  const getScreenTitle = () => {
    if (purpose === "resetpassword") {
      if (isOTPVerified) {
        return "Create New Password";
      }
      return "Reset Password";
    }
    return "Verify Your Account";
  };

  const getScreenSubtitle = () => {
    const phoneSuffix = fullPhoneNumber.slice(-3) || "***";
    
    if (purpose === "resetpassword" && isOTPVerified) {
      return "Enter your new password below to reset your password";
    }
    
    if (purpose === "resetpassword") {
      return `Please enter the 4-digit code sent to your phone number ending in ${phoneSuffix} to reset your password`;
    }
    return `Please enter the 4-digit code sent to your phone number ending in ${phoneSuffix} to complete your registration`;
  };

  const shouldShowOTPInterface = () => {
    if (purpose === "resetpassword") {
      return !isOTPVerified;
    }
    return true;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{getScreenTitle()}</Text>
      <Text style={styles.subtitle}>{getScreenSubtitle()}</Text>
      
      {shouldShowOTPInterface() && (
        <>
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={styles.otpInput}
                keyboardType="numeric"
                maxLength={1}
                value={digit}
                onChangeText={(text) => handleChange(text, index)}
                onKeyPress={({ nativeEvent }) =>
                  nativeEvent.key === "Backspace" && handleBackspace(index)
                }
              />
            ))}
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleVerifyOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffff" />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity onPress={handleResendOTP} disabled={resendLoading}>
            {resendLoading ? (
              <ActivityIndicator size="small" color="#2C5E1A" />
            ) : (
              <Text style={styles.resendText}>Resend OTP</Text>
            )}
          </TouchableOpacity>
        </>
      )}
      
      {purpose === "resetpassword" && isOTPVerified && (
        <>
          <View style={styles.passwordContainer}>
            <FontAwesome
              name="lock"
              size={20}
              color="green"
              style={styles.icon}
            />
            <TextInput
              placeholder="New Password"
              secureTextEntry={!showPassword}
              style={styles.inputPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
            >
              <FontAwesome
                name={showPassword ? "eye" : "eye-slash"}
                size={20}
                color="gray"
              />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.button}
            onPress={handlePasswordReset}
            disabled={loader}
          >
            {loader ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Change Password</Text>
            )}
          </TouchableOpacity>
        </>
      )}
      
      <Toast />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: "#555",
    textAlign: "center",
    marginBottom: 20,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
  },
  otpInput: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderColor: "#2E7D32",
    textAlign: "center",
    fontSize: 22,
    borderRadius: 10,
    marginHorizontal: 6,
    color: "#2E7D32",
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
  passwordContainer: {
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
  inputPassword: {
    flex: 1,
    height: 50,
  },
  eyeIcon: {
    padding: 5,
  },
  button: {
    backgroundColor: "#2E7D32",
    padding: 12,
    borderRadius: 10,
    width: "80%",
    alignItems: "center",
    marginBottom: 10,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  resendText: {
    color: "#2C5E1A",
    marginTop: 10,
    fontSize: 16,
  },
});

export default VerifyOTP;