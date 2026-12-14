import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableWithoutFeedback,
  Keyboard,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";
import { FarmerCrop, FarmerCropName, UpdateCropForm } from "@/types/cropTypes";

interface EditCropModalProps {
  visible: boolean;
  crop: FarmerCrop | null;
  cropNames: FarmerCropName[];
  onClose: () => void;
  onCropUpdated: () => void;
}

// Type for image assets from ImagePicker
type ImageAsset = ImagePicker.ImagePickerAsset;

// Extended form data type that includes images
interface EditCropFormData extends Omit<UpdateCropForm, 'farmer_crop_images'> {
  farmer_crop_images: ImageAsset[];
}

const EditCropModal: React.FC<EditCropModalProps> = ({
  visible,
  crop,
  cropNames,
  onClose,
  onCropUpdated,
}) => {
  const [formData, setFormData] = useState<EditCropFormData>({
    variety: "",
    description: "",
    moisture_content: "",
    quantity: "",
    price: "",
    contact_number: "",
    farmer_crop_images: [],
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedCropName, setSelectedCropName] = useState<FarmerCropName | null>(null);
  const [selectedType, setSelectedType] = useState<string>("");

  useEffect(() => {
    if (crop && cropNames.length > 0) {
      // Find the crop name and type with proper null checking
      const cropName = cropNames.find(
        (cn) => cn.attributes.name === crop.attributes.name
      );
      
      setSelectedCropName(cropName || null);
      setSelectedType(crop.attributes.type || "");

      // Populate form with existing data
      setFormData({
        variety: crop.attributes.variety || "",
        description: crop.attributes.description || "",
        moisture_content: crop.attributes.moisture_content || "",
        quantity: crop.attributes.quantity || "",
        price: crop.attributes.price || "",
        contact_number: crop.attributes.contact_number?.toString() || "",
        farmer_crop_images: [],
      });
    }
  }, [crop, cropNames]);

  const handleInputChange = (field: keyof EditCropFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const pickImage = async (): Promise<void> => {
    setUploading(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        // Replace existing image instead of appending (only one image allowed)
        setFormData(prev => ({
          ...prev,
          farmer_crop_images: [result.assets[0]],
        }));
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number): void => {
    setFormData(prev => ({
      ...prev,
      farmer_crop_images: prev.farmer_crop_images.filter((_, i) => i !== index),
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.variety?.trim()) {
      Alert.alert("Error", "Please enter variety");
      return false;
    }

    if (!formData.quantity?.trim()) {
      Alert.alert("Error", "Please enter quantity");
      return false;
    }

    if (!formData.price?.trim()) {
      Alert.alert("Error", "Please enter price");
      return false;
    }

    return true;
  };

  const handleSubmit = async (): Promise<void> => {
    if (!crop) return;

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    const token = (await AsyncStorage.getItem("authToken")) ?? "";

    try {
      const submitData = new FormData();

      // Add text fields with null checks
      if (formData.variety) submitData.append("farmer_crop[variety]", formData.variety);
      if (formData.description) submitData.append("farmer_crop[description]", formData.description);
      if (formData.moisture_content) submitData.append("farmer_crop[moisture_content]", formData.moisture_content);
      if (formData.quantity) submitData.append("farmer_crop[quantity]", formData.quantity);
      if (formData.price) submitData.append("farmer_crop[price]", formData.price);
      if (formData.contact_number) submitData.append("farmer_crop[contact_number]", formData.contact_number);

      // Add images with proper typing
      formData.farmer_crop_images.forEach((image, index) => {
        // Create FormData compatible object
        const imageFormData = {
          uri: image.uri,
          type: image.mimeType || "image/jpeg",
          name: `crop_image_${index}.${image.type === 'image' ? 'jpg' : image.type}`,
        };

        submitData.append(`farmer_crop[farmer_crop_images][]`, imageFormData as any);
      });

      const response = await fetch(`${server}/farmer_crops/${crop.id}`, {
        method: "PUT",
        headers: {
          "token": token,
          "Content-Type": "multipart/form-data",
        },
        body: submitData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, ${errorText}`);
      }

      Alert.alert("Success", "Crop updated successfully!");
      onCropUpdated();
      onClose();
    } catch (error) {
      console.error("Failed to update crop:", error);
      Alert.alert("Error", "Failed to update crop. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = (): void => {
    setFormData({
      variety: "",
      description: "",
      moisture_content: "",
      quantity: "",
      price: "",
      contact_number: "",
      farmer_crop_images: [],
    });
    setSelectedCropName(null);
    setSelectedType("");
  };

  const handleClose = (): void => {
    resetForm();
    onClose();
  };

  // Don't render if no crop is selected
  if (!crop) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={handleClose} style={styles.backButton}>
              <Icon name="arrow-back" size={hp(3)} color="#2B6747" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Crop</Text>
            <View style={styles.headerSpacer} />
          </View>

          <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.formContainer}>
              {/* Current Crop Info */}
              <View style={styles.currentInfoSection}>
                <Text style={styles.sectionTitle}>Current Crop</Text>
                <Text style={styles.currentInfoText}>
                  {crop.attributes.name} - {crop.attributes.type}
                </Text>
                <Text style={styles.currentInfoSubText}>
                  Variety: {crop.attributes.variety}
                </Text>
              </View>

              {/* Variety */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Variety *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.variety}
                  onChangeText={(value) => handleInputChange("variety", value)}
                  placeholder="Enter crop variety"
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={formData.description}
                  onChangeText={(value) => handleInputChange("description", value)}
                  placeholder="Enter crop description"
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* Moisture Content */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Moisture Content</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.moisture_content}
                  onChangeText={(value) => handleInputChange("moisture_content", value)}
                  placeholder="e.g., 12%"
                  keyboardType="numeric"
                />
              </View>

              {/* Quantity */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Quantity *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.quantity}
                  onChangeText={(value) => handleInputChange("quantity", value)}
                  placeholder="e.g., 100 kg"
                />
              </View>

              {/* Price */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Price *</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.price}
                  onChangeText={(value) => handleInputChange("price", value)}
                  placeholder="e.g., 4500"
                  keyboardType="numeric"
                />
              </View>

              {/* Contact Number */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Contact Number</Text>
                <TextInput
                  style={styles.textInput}
                  value={formData.contact_number}
                  onChangeText={(value) => handleInputChange("contact_number", value)}
                  placeholder="Enter contact number"
                  keyboardType="phone-pad"
                />
              </View>

              {/* Images */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Update Image</Text>
                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={pickImage}
                  disabled={uploading}
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color="#2B6747" />
                  ) : (
                    <>
                      <Icon name="add-photo-alternate" size={hp(2.5)} color="#2B6747" />
                      <Text style={styles.imagePickerText}>
                        {formData.farmer_crop_images.length > 0 ? "Change Image" : "Add Image"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Selected Images Preview */}
                {formData.farmer_crop_images.length > 0 && (
                  <ScrollView horizontal style={styles.imagesPreview}>
                    {formData.farmer_crop_images.map((image, index) => (
                      <View key={`new-${index}`} style={styles.imagePreviewContainer}>
                        <Image source={{ uri: image.uri }} style={styles.imagePreview} />
                        <TouchableOpacity
                          style={styles.removeImageButton}
                          onPress={() => removeImage(index)}
                        >
                          <Icon name="close" size={hp(1.5)} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                )}

                {/* Current Images */}
                {crop.attributes.farmer_crop_images && crop.attributes.farmer_crop_images.length > 0 && (
                  <View style={styles.currentImagesSection}>
                    <Text style={styles.currentImagesLabel}>Current Images:</Text>
                    <ScrollView horizontal style={styles.imagesPreview}>
                      {crop.attributes.farmer_crop_images.map((img, index) => (
                        <View key={`current-${index}`} style={styles.imagePreviewContainer}>
                          <Image 
                            source={{ uri: img.includes('http') ? img : `${server}${img}` }} 
                            style={styles.imagePreview} 
                          />
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Icon name="check" size={hp(2)} color="#FFFFFF" />
                    <Text style={styles.submitButtonText}>Update Crop</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// Styles remain the same as they are already properly typed
const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "#E6F4EA",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
    paddingBottom: hp(2),
  },
  backButton: {
    padding: wp(1),
  },
  modalTitle: {
    fontSize: hp(2.3),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
  },
  headerSpacer: {
    width: wp(6),
  },
  modalScroll: {
    flex: 1,
  },
  formContainer: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(4),
  },
  currentInfoSection: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(0.5),
  },
  currentInfoText: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#333",
    marginBottom: hp(0.5),
  },
  currentInfoSubText: {
    fontSize: hp(1.5),
    color: "#666",
  },
  inputGroup: {
    marginBottom: hp(2),
  },
  label: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(1),
  },
  textInput: {
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    fontSize: hp(1.7),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  textArea: {
    height: hp(10),
    textAlignVertical: "top",
  },
  imagePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(4),
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  imagePickerText: {
    fontSize: hp(1.7),
    color: "#2B6747",
    marginLeft: wp(2),
    fontWeight: "500",
  },
  imagesPreview: {
    flexDirection: "row",
    marginTop: hp(1),
  },
  imagePreviewContainer: {
    position: "relative",
    marginRight: wp(2),
  },
  imagePreview: {
    width: wp(20),
    height: wp(20),
    borderRadius: 8,
  },
  removeImageButton: {
    position: "absolute",
    top: -hp(0.5),
    right: -hp(0.5),
    backgroundColor: "#FF6B6B",
    borderRadius: 10,
    width: hp(2.5),
    height: hp(2.5),
    justifyContent: "center",
    alignItems: "center",
  },
  currentImagesSection: {
    marginTop: hp(2),
  },
  currentImagesLabel: {
    fontSize: hp(1.6),
    color: "#666",
    marginBottom: hp(1),
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2B6747",
    borderRadius: 12,
    paddingVertical: hp(1.8),
    marginTop: hp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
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

export default EditCropModal;