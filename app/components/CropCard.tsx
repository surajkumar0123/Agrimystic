import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";
import { FarmerCrop } from "@/types/cropTypes";

interface CropCardProps {
  crop: FarmerCrop;
  onPress: () => void;
  showActions: boolean;
  onEdit?: (crop: FarmerCrop) => void;
  onDelete?: () => void;
}

const CropCard: React.FC<CropCardProps> = ({ 
  crop, 
  onPress, 
  showActions, 
  onEdit,
  onDelete 
}) => {
  const [imageLoading, setImageLoading] = useState<boolean>(true);
  const [deleting, setDeleting] = useState<boolean>(false);

  console.log('CropCard received crop:', JSON.stringify(crop, null, 2));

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

  const validateUrl = (url: string | undefined): boolean => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  // Safe data access with fallbacks
  const getCropName = () => {
    return crop?.attributes?.name || 'Unknown Crop';
  };

  const getCropType = () => {
    return crop?.attributes?.type || 'Unknown Type';
  };

  const getCropVariety = () => {
    return crop?.attributes?.variety || 'Unknown Variety';
  };

  const getCropPrice = () => {
    return crop?.attributes?.price ? `₹${crop.attributes.price}` : 'Price not set';
  };

  const getCropQuantity = () => {
    return crop?.attributes?.quantity || 'Quantity not set';
  };

  const getCropImages = () => {
    return crop?.attributes?.farmer_crop_images || [];
  };

  const deleteCrop = async (cropId: string) => {
    Alert.alert(
      'Delete Crop',
      'Are you sure you want to delete this crop?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            const token = (await AsyncStorage.getItem("authToken")) ?? "";
            try {
              const res = await fetch(`${server}/farmer_crops/${cropId}`, {
                method: 'DELETE',
                headers: {
                  'Content-Type': 'application/json',
                  'token': token,
                },
              });

              if (!res.ok) {
                const errorText = await res.text();
                throw new Error(`HTTP error! status: ${res.status}, ${errorText}`);
              }

              Alert.alert('Success', 'Crop deleted successfully!');
              onDelete?.();
            } catch (e) {
              console.error('Failed to delete crop:', e);
              Alert.alert('Error', 'Failed to delete crop. Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handleEdit = () => {
    onEdit?.(crop);
  };

  // Check if crop data is valid
  if (!crop || !crop.attributes) {
    console.warn('Invalid crop data received:', crop);
    return (
      <View style={[styles.cropCard, styles.errorCard]}>
        <Text style={styles.errorText}>Invalid crop data</Text>
      </View>
    );
  }

  const cropImages = getCropImages();
  const firstImage = cropImages[0];

  return (
    <TouchableOpacity
      style={styles.cropCard}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cropCardHeader}>
        <View style={styles.cropCardImageContainer}>
          {firstImage && validateUrl(fixImageUrl(firstImage)) ? (
            <>
              {imageLoading && (
                <View style={styles.cropImageLoading}>
                  <ActivityIndicator size="small" color="#2B6747" />
                </View>
              )}
              <Image
                source={{ uri: fixImageUrl(firstImage) }}
                style={[
                  styles.cropCardImage,
                  imageLoading && styles.hiddenImage,
                ]}
                onLoadStart={() => setImageLoading(true)}
                onLoad={() => setImageLoading(false)}
                onError={(e) => {
                  console.log('Image load error:', e.nativeEvent.error);
                  setImageLoading(false);
                }}
              />
            </>
          ) : (
            <View style={styles.cropIconContainer}>
              <Icon name="spa" size={hp(4)} color="#2B6747" />
            </View>
          )}
        </View>
        <View style={styles.cropCardInfo}>
          <Text style={styles.cropCardName} numberOfLines={1}>
            {getCropName()} - {getCropType()}
          </Text>
          <Text style={styles.cropCardVariety} numberOfLines={1}>
            {getCropVariety()}
          </Text>
          <Text style={styles.cropCardPrice}>
            {getCropPrice()}
          </Text>
          <Text style={styles.cropCardQuantity}>
            {getCropQuantity()}
          </Text>
        </View>
      </View>
      {showActions && (
        <View style={styles.cropCardActions}>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={handleEdit}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator size="small" color="#2B6747" />
            ) : (
              <>
                <Icon name="edit" size={hp(2)} color="#2B6747" />
                <Text style={styles.editButtonText}>Edit</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => deleteCrop(crop.id)}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator size="small" color="#FF6B6B" />
            ) : (
              <>
                <Icon name="delete" size={hp(2)} color="#FF6B6B" />
                <Text style={styles.deleteButtonText}>Delete</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  // ... keep your existing styles the same
  cropCard: {
    width: wp(44),
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: hp(2),
    padding: wp(3),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  errorCard: {
    backgroundColor: '#FFE6E6',
    justifyContent: 'center',
    alignItems: 'center',
    height: hp(15),
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: hp(1.6),
    fontWeight: '500',
  },
  cropCardHeader: {
    flexDirection: "row",
  },
  cropCardImageContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: 10,
    backgroundColor: "rgba(197, 232, 202, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginRight: wp(2),
  },
  cropImageLoading: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  cropIconContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  cropCardImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  hiddenImage: {
    opacity: 0,
  },
  cropCardInfo: {
    flex: 1,
  },
  cropCardName: {
    fontSize: hp(1.8),
    fontWeight: "700",
    color: "#2B6747",
    marginBottom: hp(0.5),
  },
  cropCardVariety: {
    fontSize: hp(1.5),
    color: "#666",
    marginBottom: hp(0.5),
  },
  cropCardPrice: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(0.5),
  },
  cropCardQuantity: {
    fontSize: hp(1.4),
    color: "#666",
  },
  cropCardActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: wp(1.5),
    backgroundColor: "#E6F4EA",
    borderRadius: 6,
    flex: 1,
    marginRight: wp(1),
    justifyContent: "center",
  },
  editButtonText: {
    fontSize: hp(1.3),
    color: "#2B6747",
    marginLeft: wp(1),
    fontWeight: "500",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: wp(1.5),
    backgroundColor: "#FFE6E6",
    borderRadius: 6,
    flex: 1,
    marginLeft: wp(1),
    justifyContent: "center",
  },
  deleteButtonText: {
    fontSize: hp(1.3),
    color: "#FF6B6B",
    marginLeft: wp(1),
    fontWeight: "500",
  },
});

export default CropCard;