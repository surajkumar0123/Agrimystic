import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import server from "@/server";
// Define types for state
interface Credentials {
  oldPhone: string;
  newPhone: string;
  oldEmail: string;
  newEmail: string;
}

interface OtpData {
  oldPhonePin: string;
  newPhonePin: string;
  oldEmailPin: string;
  newEmailPin: string;
}

interface Tokens {
  oldPhoneToken: string;
  newPhoneToken: string;
  oldEmailToken: string;
  newEmailToken: string;
}

type UpdateType = "phone" | "email" | null;

// Main component
const ProfileUpdateSystem: React.FC = () => {
  // State variables
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [updateType, setUpdateType] = useState<UpdateType>(null);
  const [step, setStep] = useState<number>(0);
  const [credentials, setCredentials] = useState<Credentials>({
    oldPhone: "",
    newPhone: "",
    oldEmail: "",
    newEmail: "",
  });
  const [otpData, setOtpData] = useState<OtpData>({
    oldPhonePin: "",
    newPhonePin: "",
    oldEmailPin: "",
    newEmailPin: "",
  });
  const [tokens, setTokens] = useState<Tokens>({
    oldPhoneToken: "",
    newPhoneToken: "",
    oldEmailToken: "",
    newEmailToken: "",
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [success, setSuccess] = useState<boolean>(false);

  // Function to open modal with specific update type
  const openModal = (type: UpdateType) => {
    setIsOpen(true);
    setUpdateType(type);
    setStep(0);
    setSuccess(false);
    setMessage("");
  };

  // Function to close modal and reset state
  const closeModal = () => {
    setIsOpen(false);
    setUpdateType(null);
    setStep(0);
    setCredentials({
      oldPhone: "",
      newPhone: "",
      oldEmail: "",
      newEmail: "",
    });
    setOtpData({
      oldPhonePin: "",
      newPhonePin: "",
      oldEmailPin: "",
      newEmailPin: "",
    });
    setSuccess(false);
    setMessage("");
  };

  // Handle form input changes
  const handleInputChange = (field: string, value: string) => {
    if (field.includes("Pin")) {
      setOtpData((prev) => ({ ...prev, [field]: value }));
    } else {
      setCredentials((prev) => ({ ...prev, [field]: value }));
    }
  };

  // Send OTP based on update type
  const sendOTP = async () => {
    setIsLoading(true);
    setMessage("");

    try {
      let url: string;

      if (updateType === "phone") {
        url = `${server}/accounts/phone_update_otp_send?full_phone_number=${credentials.newPhone}`;
      } else {
        url = `${server}/accounts/email_update_otp_send?email=${credentials.newEmail}`;
      }
      const token = (await AsyncStorage.getItem("authToken")) || "";
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      const data = await response.json();

      if (data.message) {
        setMessage(data.message);
        if (updateType === "phone") {
          setTokens({
            ...tokens,
            oldPhoneToken: data.old_phone_token,
            newPhoneToken: data.new_phone_token,
          });
        } else {
          setTokens({
            ...tokens,
            oldEmailToken: data.old_email_token,
            newEmailToken: data.new_email_token,
          });
        }

        setStep(1);
      }
    } catch (error) {
      setMessage("Error sending OTP. Please try again.");
      Alert.alert("Error", "Failed to send OTP. Please try again.");
    }

    setIsLoading(false);
  };
  // For verifying OTP based on update type
  const verifyOTP = async () => {
    setIsLoading(true);
    setMessage("");

    try {
      let url: string;
      const token = (await AsyncStorage.getItem("authToken")) || "";

      // Create a record object that satisfies the HeadersInit type
      const headerValues: Record<string, string> = {
        "Content-Type": "application/json",
        token: token,
      };

      // Add type-specific tokens conditionally
      if (updateType === "phone") {
        if (tokens.oldPhoneToken)
          headerValues["old-phone-token"] = tokens.oldPhoneToken;
        if (tokens.newPhoneToken)
          headerValues["new-phone-token"] = tokens.newPhoneToken;
      } else {
        if (tokens.oldEmailToken)
          headerValues["old-email-token"] = tokens.oldEmailToken;
        if (tokens.newEmailToken)
          headerValues["new-email-token"] = tokens.newEmailToken;
      }

      if (updateType === "phone") {
        url = `${server}/accounts/phone_update_otp_verify?old_phone_pin=${otpData.oldPhonePin}&new_phone_pin=${otpData.newPhonePin}`;
      } else {
        url = `${server}/accounts/email_update_otp_verify?old_email_pin=${otpData.oldEmailPin}&new_email_pin=${otpData.newEmailPin}`;
      }

      const response = await fetch(url, {
        method: "PUT",
        headers: headerValues, // This satisfies the HeadersInit type
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setMessage(
          updateType === "phone"
            ? "Phone number updated successfully!"
            : "Email address updated successfully!"
        );
        setStep(2);
      } else {
        setMessage(
          data.message || "Verification failed. Please check OTP and try again."
        );
        Alert.alert(
          "Verification Failed",
          data.message || "Please check OTP and try again."
        );
      }
    } catch (error) {
      setMessage("Error verifying OTP. Please try again.");
      Alert.alert("Error", "Failed to verify OTP. Please try again.");
    }

    setIsLoading(false);
  };
  const StepIndicator = ({ currentStep }: { currentStep: number }) => {
    return (
      <View style={styles.stepIndicator}>
        <View
          style={[styles.stepCircle, currentStep >= 0 ? styles.activeStep : {}]}
        >
          <Text
            style={[
              styles.stepText,
              currentStep >= 0 ? styles.activeStepText : {},
            ]}
          >
            1
          </Text>
        </View>
        <View
          style={[
            styles.stepLine,
            currentStep >= 1 ? styles.activeStepLine : {},
          ]}
        />
        <View
          style={[styles.stepCircle, currentStep >= 1 ? styles.activeStep : {}]}
        >
          <Text
            style={[
              styles.stepText,
              currentStep >= 1 ? styles.activeStepText : {},
            ]}
          >
            2
          </Text>
        </View>
        <View
          style={[
            styles.stepLine,
            currentStep >= 2 ? styles.activeStepLine : {},
          ]}
        />
        <View
          style={[styles.stepCircle, currentStep >= 2 ? styles.activeStep : {}]}
        >
          <Text
            style={[
              styles.stepText,
              currentStep >= 2 ? styles.activeStepText : {},
            ]}
          >
            3
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Buttons to open modals */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          onPress={() => openModal("phone")}
          style={styles.button}
        >
          <Ionicons
            name="call-outline"
            size={22}
            color="#2E7D32"
            style={styles.buttonIcon}
          />
          <Text style={styles.buttonText}>Update Mobile Number</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => openModal("email")}
          style={styles.button}
        >
          <Ionicons
            name="mail-outline"
            size={22}
            color="#2E7D32"
            style={styles.buttonIcon}
          />
          <Text style={styles.buttonText}>Update Email Address</Text>
        </TouchableOpacity>
      </View>

      {/* Modal */}
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {/* Modal header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalHeaderText}>
                {updateType === "phone"
                  ? "Update Mobile Number"
                  : "Update Email Address"}
              </Text>
              <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </View>

            {/* Modal body */}
            <View style={styles.modalBody}>
              {/* Steps indicator */}
              <StepIndicator currentStep={step} />

              {/* Step 0: Enter credentials */}
              {step === 0 && (
                <View style={styles.formContainer}>
                  {updateType === "phone" ? (
                    <>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter New Mobile Number
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={credentials.newPhone}
                          onChangeText={(value) =>
                            handleInputChange("newPhone", value)
                          }
                          placeholder="e.g. 918827675443"
                          keyboardType="phone-pad"
                        />
                        <Text style={styles.inputHint}>
                          Include country code (e.g. 91 for India)
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={sendOTP}
                        disabled={!credentials.newPhone || isLoading}
                        style={[
                          styles.actionButton,
                          (!credentials.newPhone || isLoading) &&
                            styles.disabledButton,
                        ]}
                      >
                        {isLoading ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <Text style={styles.actionButtonText}>Send OTP</Text>
                        )}
                      </TouchableOpacity>
                    </>
                  ) : (
                    <>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter New Email Address
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={credentials.newEmail}
                          onChangeText={(value) =>
                            handleInputChange("newEmail", value)
                          }
                          placeholder="e.g. example@email.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                        />
                      </View>
                      <TouchableOpacity
                        onPress={sendOTP}
                        disabled={!credentials.newEmail || isLoading}
                        style={[
                          styles.actionButton,
                          (!credentials.newEmail || isLoading) &&
                            styles.disabledButton,
                        ]}
                      >
                        {isLoading ? (
                          <ActivityIndicator size="small" color="white" />
                        ) : (
                          <Text style={styles.actionButtonText}>Send OTP</Text>
                        )}
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}

              {/* Step 1: Enter OTP */}
              {step === 1 && (
                <View style={styles.formContainer}>
                  {updateType === "phone" ? (
                    <>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter OTP sent to your current mobile number
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={otpData.oldPhonePin}
                          onChangeText={(value) =>
                            handleInputChange("oldPhonePin", value)
                          }
                          placeholder="Enter OTP"
                          keyboardType="number-pad"
                          maxLength={6}
                        />
                      </View>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter OTP sent to your new mobile number
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={otpData.newPhonePin}
                          onChangeText={(value) =>
                            handleInputChange("newPhonePin", value)
                          }
                          placeholder="Enter OTP"
                          keyboardType="number-pad"
                          maxLength={6}
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter OTP sent to your current email address
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={otpData.oldEmailPin}
                          onChangeText={(value) =>
                            handleInputChange("oldEmailPin", value)
                          }
                          placeholder="Enter OTP"
                          keyboardType="number-pad"
                          maxLength={6}
                        />
                      </View>
                      <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>
                          Enter OTP sent to your new email address
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={otpData.newEmailPin}
                          onChangeText={(value) =>
                            handleInputChange("newEmailPin", value)
                          }
                          placeholder="Enter OTP"
                          keyboardType="number-pad"
                          maxLength={6}
                        />
                      </View>
                    </>
                  )}
                  <TouchableOpacity
                    onPress={verifyOTP}
                    disabled={
                      updateType === "phone"
                        ? !otpData.oldPhonePin ||
                          !otpData.newPhonePin ||
                          isLoading
                        : !otpData.oldEmailPin ||
                          !otpData.newEmailPin ||
                          isLoading
                    }
                    style={[
                      styles.actionButton,
                      (updateType === "phone"
                        ? !otpData.oldPhonePin ||
                          !otpData.newPhonePin ||
                          isLoading
                        : !otpData.oldEmailPin ||
                          !otpData.newEmailPin ||
                          isLoading) && styles.disabledButton,
                    ]}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text style={styles.actionButtonText}>Verify OTP</Text>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Step 2: Success */}
              {step === 2 && success && (
                <View style={styles.successContainer}>
                  <View style={styles.successIconContainer}>
                    <Ionicons
                      name="checkmark-circle"
                      size={60}
                      color="#2e8b57"
                    />
                  </View>
                  <Text style={styles.successTitle}>Update Successful!</Text>
                  <Text style={styles.successMessage}>
                    {updateType === "phone"
                      ? "Your mobile number has been updated successfully."
                      : "Your email address has been updated successfully."}
                  </Text>
                  <TouchableOpacity
                    onPress={closeModal}
                    style={styles.actionButton}
                  >
                    <Text style={styles.actionButtonText}>Close</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Error/success message */}
              {message && step < 2 && (
                <View
                  style={[
                    styles.messageContainer,
                    success
                      ? styles.successMessageContainer
                      : styles.errorMessageContainer,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      success
                        ? styles.successMessageText
                        : styles.errorMessageText,
                    ]}
                  >
                    {message}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 0,
    backgroundColor: "transparent",
  },
  buttonContainer: {
    flexDirection: "column",
    gap: 12,
    marginBottom: 20,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#2E7D32",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonIcon: {
    marginRight: 10,
  },
  buttonText: {
    color: "#2E7D32",
    fontWeight: "600",
    fontSize: 15,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: "90%",
    maxWidth: 400,
    backgroundColor: "white",
    borderRadius: 12,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#2e8b57", // Green theme
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  modalHeaderText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  stepIndicator: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
  },
  activeStep: {
    backgroundColor: "#2e8b57", // Green theme
  },
  stepText: {
    color: "#757575",
    fontWeight: "600",
  },
  activeStepText: {
    color: "white",
  },
  stepLine: {
    height: 2,
    width: 40,
    backgroundColor: "#e0e0e0",
  },
  activeStepLine: {
    backgroundColor: "#2e8b57", // Green theme
  },
  formContainer: {
    marginTop: 10,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#424242",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  inputHint: {
    fontSize: 12,
    color: "#757575",
    marginTop: 4,
  },
  actionButton: {
    backgroundColor: "#2e8b57", // Green theme
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  actionButtonText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },
  disabledButton: {
    backgroundColor: "#a0c4b6", // Lighter green when disabled
    opacity: 0.7,
  },
  successContainer: {
    alignItems: "center",
    paddingVertical: 20,
  },
  successIconContainer: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  messageContainer: {
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  errorMessageContainer: {
    backgroundColor: "#fff3e0",
  },
  successMessageContainer: {
    backgroundColor: "#e8f5e9",
  },
  messageText: {
    fontSize: 14,
  },
  errorMessageText: {
    color: "#e65100",
  },
  successMessageText: {
    color: "#2e7d32",
  },
});

export default ProfileUpdateSystem;
