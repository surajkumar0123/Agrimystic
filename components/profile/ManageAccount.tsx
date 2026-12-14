import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import server from "@/server";
import CustomDatePicker from "./CustomDatePicker";
import Updatedetail from "./Updatedetail";
// Type definitions
interface AccountDetails {
  first_name: string;
  last_name: string;
  full_name: string;
  country_code: number;
  phone_number: number;
  full_phone_number: string;
  email: string;
  date_of_birth: string;
  address: string;
  state: string;
  district: string;
  village: string;
  pincode: string;
  activated: boolean;
  profile_image: string | null;
  created_at: string;
  updated_at: string;
}

interface AccountResponse {
  data: {
    id: string;
    type: string;
    attributes: AccountDetails;
  };
}

const AccountScreen: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [accountDetails, setAccountDetails] = useState<AccountDetails | null>(
    null
  );
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);

  // Form state
  const [formData, setFormData] = useState<{
    first_name: string;
    last_name: string;
    email: string;
    date_of_birth: string;
    address: string;
    state: string;
    district: string;
    village: string;
    pincode: string;
    profileImage: any;
    profileImageChanged: boolean;
  }>({
    first_name: "",
    last_name: "",
    email: "",
    date_of_birth: "",
    address: "",
    state: "",
    district: "",
    village: "",
    pincode: "",
    profileImage: null,
    profileImageChanged: false,
  });

  useEffect(() => {
    fetchAccountDetails();
  }, []);

  useEffect(() => {
    if (accountDetails) {
      setFormData({
        first_name: accountDetails.first_name,
        last_name: accountDetails.last_name,
        email: accountDetails.email,
        date_of_birth: accountDetails.date_of_birth,
        address: accountDetails.address,
        state: accountDetails.state,
        district: accountDetails.district,
        village: accountDetails.village,
        pincode: accountDetails.pincode,
        profileImage: accountDetails.profile_image,
        profileImageChanged: false,
      });
    }
  }, [accountDetails]);

  const fetchAccountDetails = async () => {
    try {
      setLoading(true);
      const token = (await AsyncStorage.getItem("authToken")) || "";
      const response = await fetch(`${server}/accounts/details`, {
        method: "GET",
        headers: { "Content-Type": "application/json", token },
      });

      if (!response.ok) throw new Error("Failed to fetch account details");

      const responseData: AccountResponse = await response.json();
      setAccountDetails(responseData.data.attributes);
    } catch (err) {
      console.error("Error fetching account details:", err);
      setError("Failed to load account details. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };
  const handleChooseImage = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert(
        "Permission Required",
        "You need to provide permission to access your photos"
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setFormData((prev) => ({
        ...prev,
        profileImage: result.assets[0].uri,
        profileImageChanged: true,
      }));
    }
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      const token = (await AsyncStorage.getItem("authToken")) || "";

      // Create FormData
      const formDataToSend = new FormData();
      formDataToSend.append("account[first_name]", formData.first_name);
      formDataToSend.append("account[last_name]", formData.last_name);
      formDataToSend.append("account[email]", formData.email);
      formDataToSend.append("account[date_of_birth]", formData.date_of_birth);
      formDataToSend.append("account[address]", formData.address);
      formDataToSend.append("account[state]", formData.state);
      formDataToSend.append("account[district]", formData.district);
      formDataToSend.append("account[village]", formData.village);
      formDataToSend.append("account[pincode]", formData.pincode);

      // Add profile image if changed
      if (formData.profileImageChanged && formData.profileImage) {
        const imageName = formData.profileImage.split("/").pop();
        const imageType =
          "image/" + (imageName?.split(".").pop()?.toLowerCase() || "jpeg");

        formDataToSend.append("account[profile_image]", {
          uri: formData.profileImage,
          name: imageName,
          type: imageType,
        } as any);
      }

      const response = await fetch(`${server}/accounts/details_update`, {
        method: "PUT",
        headers: {
          token,
          "Content-Type": "multipart/form-data",
        },
        body: formDataToSend,
      });

      if (!response.ok) throw new Error("Failed to update account details");

      Alert.alert(
        "Success",
        "Your account details have been updated successfully."
      );
      setIsEditing(false);
      fetchAccountDetails();
    } catch (err) {
      console.error("Error updating account details:", err);
      Alert.alert(
        "Error",
        "Failed to update account details. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const renderProfileSection = () => {
    const profileImageSource = formData.profileImage
      ? { uri: formData.profileImage }
      : require("../../assets/images/profile.webp");

    return (
      <View style={styles.profileSection}>
        <View style={styles.profileImageContainer}>
          <Image source={profileImageSource} style={styles.profileImage} />
          {isEditing && (
            <TouchableOpacity
              style={styles.editImageButton}
              onPress={handleChooseImage}
            >
              <Ionicons name="camera" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.nameContainer}>
          <Text style={styles.userName}>
            {accountDetails?.full_name || "User"}
          </Text>
          <Text style={styles.userPhone}>
            +{accountDetails?.country_code} {accountDetails?.phone_number}
          </Text>
          <View style={styles.memberSince}>
            <Ionicons name="calendar-outline" size={14} color="#757575" />
            <Text style={styles.memberSinceText}>
              Member since{" "}
              {accountDetails?.created_at &&
                formatDate(accountDetails.created_at)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderFormField = (
    label: string,
    value: string,
    field: string,
    placeholder: string = "",
    keyboardType: any = "default"
  ) => {
    return (
      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {isEditing ? (
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={(text) => handleInputChange(field, text)}
            placeholder={placeholder}
            keyboardType={keyboardType}
          />
        ) : (
          <Text style={styles.fieldValue}>{value || "Not provided"}</Text>
        )}
      </View>
    );
  };

  const renderDateField = (label: string, value: string, field: string) => {
    return (
      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {isEditing ? (
          <TouchableOpacity
            style={styles.dateInput}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateText}>
              {value ? formatDate(value) : "Select Date"}
            </Text>
            <Ionicons name="calendar-outline" size={20} color="#2E7D32" />
          </TouchableOpacity>
        ) : (
          <Text style={styles.fieldValue}>
            {value ? formatDate(value) : "Not provided"}
          </Text>
        )}

        {showDatePicker && (
          <CustomDatePicker
            visible={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            onSelectDate={(selectedDate) => {
              const formattedDate = selectedDate.toISOString().split("T")[0];
              handleInputChange("date_of_birth", formattedDate);
              setShowDatePicker(false);
            }}
            initialDate={value ? new Date(value) : undefined}
            maxDate={new Date()}
          />
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Loading account details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#D32F2F" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchAccountDetails}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Account Details</Text>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                if (isEditing) {
                  // Cancel editing
                  setIsEditing(false);
                  setFormData({
                    first_name: accountDetails?.first_name || "",
                    last_name: accountDetails?.last_name || "",
                    email: accountDetails?.email || "",
                    date_of_birth: accountDetails?.date_of_birth || "",
                    address: accountDetails?.address || "",
                    state: accountDetails?.state || "",
                    district: accountDetails?.district || "",
                    village: accountDetails?.village || "",
                    pincode: accountDetails?.pincode || "",
                    profileImage: accountDetails?.profile_image || null,
                    profileImageChanged: false,
                  });
                } else {
                  // Start editing
                  setIsEditing(true);
                }
              }}
            >
              <Text style={styles.editButtonText}>
                {isEditing ? "Cancel" : "Edit"}
              </Text>
            </TouchableOpacity>
          </View>

          {renderProfileSection()}

          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Personal Information</Text>
            <View style={styles.formContainer}>
              {renderFormField(
                "First Name",
                formData.first_name,
                "first_name",
                "Enter first name"
              )}
              {renderFormField(
                "Last Name",
                formData.last_name,
                "last_name",
                "Enter last name"
              )}
              {renderFormField(
                "Email",
                formData.email,
                "email",
                "Enter email",
                "email-address"
              )}
              {renderDateField(
                "Date of Birth",
                formData.date_of_birth,
                "date_of_birth"
              )}
            </View>
          </View>

          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Address Information</Text>
            <View style={styles.formContainer}>
              {renderFormField(
                "Address",
                formData.address,
                "address",
                "Enter address"
              )}
              {renderFormField("State", formData.state, "state", "Enter state")}
              {renderFormField(
                "District",
                formData.district,
                "district",
                "Enter district"
              )}
              {renderFormField(
                "Village",
                formData.village,
                "village",
                "Enter village"
              )}
              {renderFormField(
                "Pincode",
                formData.pincode,
                "pincode",
                "Enter pincode",
                "number-pad"
              )}
            </View>
          </View>

          {isEditing && (
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveChanges}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          )}
          <Updatedetail/>
          <View style={styles.footerSpace} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FBF9",
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  editButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "#E8F5E9",
    borderRadius: 8,
  },
  editButtonText: {
    color: "#2E7D32",
    fontWeight: "bold",
  },
  profileSection: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileImageContainer: {
    position: "relative",
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E8F5E9",
  },
  editImageButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#2E7D32",
    borderRadius: 12,
    padding: 6,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  nameContainer: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#212121",
  },
  userPhone: {
    fontSize: 14,
    color: "#424242",
    marginTop: 4,
  },
  memberSince: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  memberSinceText: {
    fontSize: 12,
    color: "#757575",
    marginLeft: 4,
  },
  sectionContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },
  formContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  formField: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    color: "#616161",
    marginBottom: 6,
  },
  fieldValue: {
    fontSize: 16,
    color: "#212121",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  input: {
    fontSize: 16,
    color: "#212121",
    borderWidth: 1,
    borderColor: "#BDBDBD",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FAFAFA",
  },
  dateInput: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#BDBDBD",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FAFAFA",
  },
  dateText: {
    fontSize: 16,
    color: "#212121",
  },
  saveButton: {
    backgroundColor: "#2E7D32",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 16,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  footerSpace: {
    height: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#2E7D32",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    padding: 24,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: "#D32F2F",
    textAlign: "center",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#2E7D32",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
});

export default AccountScreen;
