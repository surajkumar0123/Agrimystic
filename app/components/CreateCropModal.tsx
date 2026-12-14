import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";
import { FarmerCropName, CreateCropForm } from "@/types/cropTypes";
import Toast from "react-native-toast-message";

interface CreateCropModalProps {
  visible: boolean;
  cropNames: FarmerCropName[];
  onClose: () => void;
  onCropCreated: () => void;
}

const CreateCropModal: React.FC<CreateCropModalProps> = ({
  visible,
  cropNames,
  onClose,
  onCropCreated,
}) => {
  const [createForm, setCreateForm] = useState<CreateCropForm>({
    farmer_crop_name_id: "",
    farmer_crop_type_name_id: "",
    variety: "",
    description: "",
    moisture_content: "",
    quantity: "",
    price: "",
    contact_number: "",
    farmer_crop_images: [],
  });
  const [creatingCrop, setCreatingCrop] = useState(false);
  const [showCropTypeModal, setShowCropTypeModal] = useState(false);
  const [showVarietyModal, setShowVarietyModal] = useState(false);
  const [cropTypeSearch, setCropTypeSearch] = useState("");
  const [varietySearch, setVarietySearch] = useState("");

  const fixImageUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;
    if (url.includes("http://localhost:3000")) {
      return url.replace("http://localhost:3000", server);
    }
    if (url.startsWith("/")) {
      return `${server}${url}`;
    }
    if (url.startsWith("http")) {
      return url;
    }
    return undefined;
  };

  const selectedCropNameData = cropNames.find(
    (crop) => crop.id === createForm.farmer_crop_name_id
  );
  const availableTypes =
    selectedCropNameData?.attributes.farmer_crop_type_names || [];

  // Filtered crop names based on search
  const filteredCropNames = cropNames.filter((crop) =>
    crop.attributes.name.toLowerCase().includes(cropTypeSearch.toLowerCase())
  );

  // Filtered varieties based on search
  const filteredVarieties = availableTypes.filter((type) =>
    type.name.toLowerCase().includes(varietySearch.toLowerCase())
  );

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Toast.show({
        type: "error",
        text1: "Permission required",
        text2: "Sorry, we need camera roll permissions to make this work!",
      });
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: false,
      allowsMultipleSelection: false,
    });

    if (!result.canceled && result.assets[0]) {
      const image = result.assets[0];
      console.log("Selected image:", {
        uri: image.uri,
        width: image.width,
        height: image.height,
        type: image.type,
      });

      // Replace existing image instead of appending (only one image allowed)
      setCreateForm((prev) => ({
        ...prev,
        farmer_crop_images: [image],
      }));
    }
  };

  const createCrop = async () => {
    console.log("Starting crop creation with form:", createForm);

    // Enhanced validation
    const requiredFields = {
      "Crop Type": createForm.farmer_crop_name_id,
      "Crop Variety": createForm.farmer_crop_type_name_id,
      "Variety Name": createForm.variety,
      Quantity: createForm.quantity,
      Price: createForm.price,
      "Contact Number": createForm.contact_number,
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value)
      .map(([key]) => key);

    if (missingFields.length > 0) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: `Please fill all required fields: ${missingFields.join(", ")}`,
      });
      return;
    }

    // Validate description (minimum 5 characters if provided)
    if (createForm.description && createForm.description.length < 5) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Description must be at least 5 characters long",
      });
      return;
    }

    // Validate contact number
    const cleanedContact = createForm.contact_number.replace(/\D/g, "");
    if (cleanedContact.length !== 10) {
      Toast.show({
        type: "error",
        text1: "Validation Error",
        text2: "Please enter a valid 10-digit contact number",
      });
      return;
    }

    setCreatingCrop(true);
    const token = await AsyncStorage.getItem("authToken");

    console.log("Auth token present:", !!token);
    if (!token) {
      Toast.show({
        type: "error",
        text1: "Authentication Error",
        text2: "Authentication required. Please log in again.",
      });
      setCreatingCrop(false);
      return;
    }

    try {
      const formData = new FormData();

      // Append form data - ensure IDs are strings
      formData.append(
        "farmer_crop[farmer_crop_name_id]",
        createForm.farmer_crop_name_id.toString()
      );
      formData.append(
        "farmer_crop[farmer_crop_type_name_id]",
        createForm.farmer_crop_type_name_id.toString()
      );
      formData.append("farmer_crop[variety]", createForm.variety);
      formData.append("farmer_crop[description]", createForm.description);
      formData.append(
        "farmer_crop[moisture_content]",
        createForm.moisture_content
      );
      formData.append("farmer_crop[quantity]", createForm.quantity);
      formData.append("farmer_crop[price]", createForm.price);
      formData.append("farmer_crop[contact_number]", createForm.contact_number);

      // Append images with proper file objects
      createForm.farmer_crop_images.forEach((image, index) => {
        // @ts-ignore - React Native specific FormData append
        formData.append("farmer_crop[farmer_crop_images][]", {
          uri: image.uri,
          type: "image/jpeg",
          name: `crop_image_${index}.jpg`,
        });
      });

      console.log("Sending FormData with:", {
        farmer_crop_name_id: createForm.farmer_crop_name_id,
        farmer_crop_type_name_id: createForm.farmer_crop_type_name_id,
        image_count: createForm.farmer_crop_images.length,
      });

      const res = await fetch(`${server}/farmer_crops`, {
        method: "POST",
        headers: {
          //"Content-Type": "application/json",
          token,
        },
        body: formData,
      });

      const responseText = await res.text();
      console.log("Raw response:", responseText);

      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        console.error("Failed to parse JSON response:", e);
        Toast.show({
          type: "error",
          text1: "Server Error",
          text2: "Invalid server response. Please try again.",
        });
        return;
      }
      type ServerErrorResponse = {
        error?: string;
        errors?: Record<string, string[] | string>;
      };

      if (!res.ok) {
        const json: ServerErrorResponse = await res.json().catch(() => ({}));

        console.error("Server error response:", json);

        if (json.errors && typeof json.errors === "object") {
          const errorMessages = Object.entries(json.errors)
            .flatMap(([field, messages]) =>
              Array.isArray(messages) ? messages.join(", ") : messages
            )
            .join("\n");

          Toast.show({
            type: "error",
            text1: "Validation Error",
            text2: errorMessages,
          });
        } else {
          Toast.show({
            type: "error",
            text1: "Server Error",
            text2: json.error || `HTTP error! status: ${res.status}`,
          });
        }
        return;
      }
      console.log("Create crop success:", json);
      Toast.show({
        type: "success",
        text1: "Success",
        text2: "Crop created successfully!",
      });
      resetForm();
      onCropCreated();
    } catch (e: any) {
      console.error("Failed to create crop:", e);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: e.message || "Failed to create crop. Please try again.",
      });
    } finally {
      setCreatingCrop(false);
    }
  };

  const resetForm = () => {
    setCreateForm({
      farmer_crop_name_id: "",
      farmer_crop_type_name_id: "",
      variety: "",
      description: "",
      moisture_content: "",
      quantity: "",
      price: "",
      contact_number: "",
      farmer_crop_images: [],
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={handleClose} style={styles.backButton}>
            <Icon name="arrow-back" size={hp(3)} color="#2B6747" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Your Crop</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.modalScroll}>
          <View style={styles.formContent}>
            {/* Crop Selection */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Crop Type *</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => {
                  setCropTypeSearch("");
                  setShowCropTypeModal(true);
                }}
              >
                <View style={styles.selectButtonContent}>
                  {selectedCropNameData ? (
                    <>
                      {selectedCropNameData.attributes.crop_image && (
                        <Image
                          source={{ uri: fixImageUrl(selectedCropNameData.attributes.crop_image) }}
                          style={styles.selectButtonImage}
                        />
                      )}
                      <Text style={styles.selectButtonText}>
                        {selectedCropNameData.attributes.name}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.selectButtonPlaceholder}>
                      Select Crop Type
                    </Text>
                  )}
                </View>
                <Icon name="arrow-drop-down" size={hp(3)} color="#2B6747" />
              </TouchableOpacity>
            </View>

            {/* Crop Sub-type */}
            {availableTypes.length > 0 && (
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Crop Variety *</Text>
                <TouchableOpacity
                  style={styles.selectButton}
                  onPress={() => {
                    setVarietySearch("");
                    setShowVarietyModal(true);
                  }}
                >
                  <View style={styles.selectButtonContent}>
                    {selectedCropNameData && createForm.farmer_crop_type_name_id ? (
                      <Text style={styles.selectButtonText}>
                        {availableTypes.find(
                          (t) => t.id.toString() === createForm.farmer_crop_type_name_id
                        )?.name || "Select Variety"}
                      </Text>
                    ) : (
                      <Text style={styles.selectButtonPlaceholder}>
                        Select Crop Variety
                      </Text>
                    )}
                  </View>
                  <Icon name="arrow-drop-down" size={hp(3)} color="#2B6747" />
                </TouchableOpacity>
              </View>
            )}

            {/* Form Inputs */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Variety Name *</Text>
              <TextInput
                style={styles.textInput}
                value={createForm.variety}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, variety: text }))
                }
                placeholder="e.g., Wheat 101"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Description</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={createForm.description}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, description: text }))
                }
                placeholder="Describe your crop (minimum 5 characters)..."
                multiline
                numberOfLines={3}
              />
              {createForm.description && createForm.description.length < 5 && (
                <Text style={styles.errorText}>
                  Description must be at least 5 characters long
                </Text>
              )}
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Moisture Content</Text>
              <TextInput
                style={styles.textInput}
                value={createForm.moisture_content}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, moisture_content: text }))
                }
                placeholder="e.g., 11%"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Quantity *</Text>
              <TextInput
                style={styles.textInput}
                value={createForm.quantity}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, quantity: text }))
                }
                placeholder="e.g., 120 kg"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Price *</Text>
              <TextInput
                style={styles.textInput}
                value={createForm.price}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, price: text }))
                }
                placeholder="e.g., 50/kg"
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Contact Number *</Text>
              <TextInput
                style={styles.textInput}
                value={createForm.contact_number}
                onChangeText={(text) =>
                  setCreateForm((prev) => ({ ...prev, contact_number: text }))
                }
                placeholder="e.g., 9876500001"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            {/* Image Upload */}
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Crop Image</Text>
              <TouchableOpacity
                style={styles.imageUploadButton}
                onPress={pickImage}
              >
                <Icon name="add-photo-alternate" size={hp(3)} color="#2B6747" />
                <Text style={styles.imageUploadText}>
                  {createForm.farmer_crop_images.length > 0 ? "Change Photo" : "Add Photo"}
                </Text>
              </TouchableOpacity>

              {createForm.farmer_crop_images.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.uploadedImagesScroll}
                >
                  {createForm.farmer_crop_images.map((image, index) => (
                    <View key={index} style={styles.uploadedImageContainer}>
                      <Image
                        source={{ uri: image.uri }}
                        style={styles.uploadedImage}
                      />
                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => {
                          const newImages = [...createForm.farmer_crop_images];
                          newImages.splice(index, 1);
                          setCreateForm((prev) => ({
                            ...prev,
                            farmer_crop_images: newImages,
                          }));
                        }}
                      >
                        <Icon name="close" size={hp(1.5)} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitButton,
                creatingCrop && styles.submitButtonDisabled,
              ]}
              onPress={createCrop}
              disabled={creatingCrop}
            >
              {creatingCrop ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Icon name="add" size={hp(2.5)} color="#FFF" />
                  <Text style={styles.submitButtonText}>Add Crop</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>

      {/* Crop Type Selection Modal */}
      <Modal
        visible={showCropTypeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCropTypeModal(false)}
      >
        <View style={styles.selectionModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionModalHeader}>
              <Text style={styles.selectionModalTitle}>Select Crop Type</Text>
              <TouchableOpacity
                onPress={() => setShowCropTypeModal(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={hp(3)} color="#2B6747" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchContainer}>
              <Icon name="search" size={hp(2.5)} color="#666666" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search crop type..."
                value={cropTypeSearch}
                onChangeText={setCropTypeSearch}
                placeholderTextColor="#999999"
              />
              {cropTypeSearch.length > 0 && (
                <TouchableOpacity onPress={() => setCropTypeSearch("")}>
                  <Icon name="close" size={hp(2)} color="#666666" />
                </TouchableOpacity>
              )}
            </View>

            {/* Crop List */}
            <ScrollView style={styles.selectionList} showsVerticalScrollIndicator={false}>
              {filteredCropNames.length === 0 ? (
                <View style={styles.emptySelection}>
                  <Icon name="inbox" size={hp(6)} color="#90CBA4" />
                  <Text style={styles.emptySelectionText}>
                    No crop types found
                  </Text>
                </View>
              ) : (
                filteredCropNames.map((crop) => (
                  <TouchableOpacity
                    key={crop.id}
                    style={[
                      styles.selectionItem,
                      createForm.farmer_crop_name_id === crop.id &&
                        styles.selectedSelectionItem,
                    ]}
                    onPress={() => {
                      setCreateForm((prev) => ({
                        ...prev,
                        farmer_crop_name_id: crop.id,
                        farmer_crop_type_name_id: "",
                      }));
                      setShowCropTypeModal(false);
                      setCropTypeSearch("");
                    }}
                  >
                    {crop.attributes.crop_image && (
                      <Image
                        source={{ uri: fixImageUrl(crop.attributes.crop_image) }}
                        style={styles.selectionItemImage}
                      />
                    )}
                    <Text
                      style={[
                        styles.selectionItemText,
                        createForm.farmer_crop_name_id === crop.id &&
                          styles.selectedSelectionItemText,
                      ]}
                    >
                      {crop.attributes.name}
                    </Text>
                    {createForm.farmer_crop_name_id === crop.id && (
                      <Icon name="check" size={hp(2.5)} color="#2B6747" />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Crop Variety Selection Modal */}
      <Modal
        visible={showVarietyModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowVarietyModal(false)}
      >
        <View style={styles.selectionModalOverlay}>
          <View style={styles.selectionModalContent}>
            <View style={styles.selectionModalHeader}>
              <Text style={styles.selectionModalTitle}>Select Crop Variety</Text>
              <TouchableOpacity
                onPress={() => setShowVarietyModal(false)}
                style={styles.closeButton}
              >
                <Icon name="close" size={hp(3)} color="#2B6747" />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchContainer}>
              <Icon name="search" size={hp(2.5)} color="#666666" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search variety..."
                value={varietySearch}
                onChangeText={setVarietySearch}
                placeholderTextColor="#999999"
              />
              {varietySearch.length > 0 && (
                <TouchableOpacity onPress={() => setVarietySearch("")}>
                  <Icon name="close" size={hp(2)} color="#666666" />
                </TouchableOpacity>
              )}
            </View>

            {/* Variety List */}
            <ScrollView style={styles.selectionList} showsVerticalScrollIndicator={false}>
              {filteredVarieties.length === 0 ? (
                <View style={styles.emptySelection}>
                  <Icon name="inbox" size={hp(6)} color="#90CBA4" />
                  <Text style={styles.emptySelectionText}>
                    No varieties found
                  </Text>
                </View>
              ) : (
                filteredVarieties.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.selectionItem,
                      createForm.farmer_crop_type_name_id === type.id.toString() &&
                        styles.selectedSelectionItem,
                    ]}
                    onPress={() => {
                      setCreateForm((prev) => ({
                        ...prev,
                        farmer_crop_type_name_id: type.id.toString(),
                      }));
                      setShowVarietyModal(false);
                      setVarietySearch("");
                    }}
                  >
                    <Text
                      style={[
                        styles.selectionItemText,
                        createForm.farmer_crop_type_name_id === type.id.toString() &&
                          styles.selectedSelectionItemText,
                      ]}
                    >
                      {type.name}
                    </Text>
                    {createForm.farmer_crop_type_name_id === type.id.toString() && (
                      <Icon name="check" size={hp(2.5)} color="#2B6747" />
                    )}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "#E6F4EA",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: hp(2),
    paddingTop: hp(1),
    paddingHorizontal: wp(4),
  },
  backButton: {
    padding: wp(1),
  },
  modalTitle: {
    flex: 1,
    fontSize: hp(2.3),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
    marginHorizontal: wp(2),
  },
  headerSpacer: {
    width: wp(6),
  },
  modalScroll: {
    flex: 1,
  },
  formContent: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
  },
  formSection: {
    marginBottom: hp(2),
  },
  formLabel: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(1),
  },
  // Selection Button Styles
  selectButton: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: wp(3),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    minHeight: hp(6),
  },
  selectButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  selectButtonImage: {
    width: wp(8),
    height: wp(8),
    borderRadius: 6,
    marginRight: wp(2),
  },
  selectButtonText: {
    fontSize: hp(1.7),
    fontWeight: "500",
    color: "#2B6747",
    flex: 1,
  },
  selectButtonPlaceholder: {
    fontSize: hp(1.7),
    color: "#999999",
    flex: 1,
  },
  // Selection Modal Styles
  selectionModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  selectionModalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: hp(80),
    paddingBottom: hp(2),
  },
  selectionModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  selectionModalTitle: {
    fontSize: hp(2.2),
    fontWeight: "700",
    color: "#2B6747",
  },
  closeButton: {
    padding: wp(1),
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    marginHorizontal: wp(4),
    marginTop: hp(2),
    marginBottom: hp(1),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
  },
  searchInput: {
    flex: 1,
    fontSize: hp(1.7),
    color: "#333333",
    marginLeft: wp(2),
    paddingVertical: 0,
  },
  selectionList: {
    maxHeight: hp(60),
    paddingHorizontal: wp(4),
  },
  selectionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(3),
    borderRadius: 8,
    marginBottom: hp(0.5),
    backgroundColor: "#F8F9FA",
  },
  selectedSelectionItem: {
    backgroundColor: "#E6F4EA",
    borderWidth: 1,
    borderColor: "#2B6747",
  },
  selectionItemImage: {
    width: wp(10),
    height: wp(10),
    borderRadius: 6,
    marginRight: wp(3),
  },
  selectionItemText: {
    flex: 1,
    fontSize: hp(1.7),
    fontWeight: "500",
    color: "#333333",
  },
  selectedSelectionItemText: {
    color: "#2B6747",
    fontWeight: "600",
  },
  emptySelection: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: hp(10),
  },
  emptySelectionText: {
    fontSize: hp(1.7),
    color: "#666666",
    marginTop: hp(2),
  },
  textInput: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: wp(3),
    fontSize: hp(1.7),
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  textArea: {
    height: hp(10),
    textAlignVertical: "top",
  },
  errorText: {
    color: "#FF6B6B",
    fontSize: hp(1.5),
    marginTop: hp(0.5),
    fontWeight: "500",
  },
  imageUploadButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "white",
    borderRadius: 8,
    padding: wp(3),
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderStyle: "dashed",
  },
  imageUploadText: {
    fontSize: hp(1.7),
    color: "#2B6747",
    marginLeft: wp(2),
    fontWeight: "500",
  },
  uploadedImagesScroll: {
    flexDirection: "row",
    marginTop: hp(1),
  },
  uploadedImageContainer: {
    position: "relative",
    marginRight: wp(2),
  },
  uploadedImage: {
    width: wp(20),
    height: wp(20),
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: -wp(1),
    right: -wp(1),
    backgroundColor: "#FF6B6B",
    borderRadius: 10,
    width: wp(4),
    height: wp(4),
    justifyContent: "center",
    alignItems: "center",
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2B6747",
    borderRadius: 12,
    padding: wp(4),
    marginVertical: hp(2),
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#FFFFFF",
    marginLeft: wp(2),
  },
});

export default CreateCropModal;
