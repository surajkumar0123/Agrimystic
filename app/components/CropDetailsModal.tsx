import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Dimensions,
} from "react-native";
import Icon from "@expo/vector-icons/MaterialIcons";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";
import { FarmerCrop } from "@/types/cropTypes";

const { height } = Dimensions.get("window");

interface CropDetailsModalProps {
  visible: boolean;
  crop: FarmerCrop | null;
  onClose: () => void;
}

const CropDetailsModal: React.FC<CropDetailsModalProps> = ({ visible, crop, onClose }) => {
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

  if (!crop || !crop.attributes) return null;

  const { attributes } = crop;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.backButton}>
            <Icon name="arrow-back" size={hp(3)} color="#2B6747" />
          </TouchableOpacity>
          <Text style={styles.modalTitle} numberOfLines={2}>
            {attributes.name} - {attributes.type}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.modalScroll}>
          <View style={styles.modalContent}>
            {/* Images */}
            {attributes.farmer_crop_images && attributes.farmer_crop_images.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesScroll}>
                {attributes.farmer_crop_images.map((img, index) => (
                  <View key={index} style={styles.detailImageContainer}>
                    <Image
                      source={{ uri: fixImageUrl(img) }}
                      style={styles.detailImage}
                      resizeMode="cover"
                    />
                  </View>
                ))}
              </ScrollView>
            )}

            {/* Crop Details */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Crop Information</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Variety:</Text>
                <Text style={styles.detailValue}>{attributes.variety}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Description:</Text>
                <Text style={styles.detailValue}>{attributes.description}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Moisture Content:</Text>
                <Text style={styles.detailValue}>{attributes.moisture_content}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Quantity:</Text>
                <Text style={styles.detailValue}>{attributes.quantity}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Price:</Text>
                <Text style={styles.detailPrice}>₹{attributes.price}</Text>
              </View>
            </View>

            {/* Farmer Details */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Farmer Information</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Name:</Text>
                <Text style={styles.detailValue}>{attributes.first_name} {attributes.last_name}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Contact:</Text>
                <Text style={styles.detailValue}>{attributes.contact_number}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Address:</Text>
                <Text style={styles.detailValue}>{attributes.address}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>District:</Text>
                <Text style={styles.detailValue}>{attributes.district}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Village:</Text>
                <Text style={styles.detailValue}>{attributes.village}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Pincode:</Text>
                <Text style={styles.detailValue}>{attributes.pincode}</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#E6F4EA',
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
  modalContent: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
  },
  imagesScroll: {
    flexDirection: "row",
    marginBottom: hp(2),
  },
  detailImageContainer: {
    width: wp(70),
    height: hp(25),
    borderRadius: 16,
    overflow: "hidden",
    marginRight: wp(2),
    backgroundColor: "#F5F5F5",
  },
  detailImage: {
    width: "100%",
    height: "100%",
  },
  detailSection: {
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
  detailSectionTitle: {
    fontSize: hp(2),
    fontWeight: "700",
    color: "#2B6747",
    marginBottom: hp(1.5),
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: hp(1),
  },
  detailLabel: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#2B6747",
    flex: 1,
  },
  detailValue: {
    fontSize: hp(1.7),
    color: "#333",
    flex: 2,
    textAlign: "right",
  },
  detailPrice: {
    fontSize: hp(1.8),
    fontWeight: "700",
    color: "#2B6747",
    flex: 2,
    textAlign: "right",
  },
});

export default CropDetailsModal;