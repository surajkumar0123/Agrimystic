import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Modal, 
  Alert,
  Image,
  Switch,
  Platform,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

interface Crop {
  id: string;
  name: string;
  image: string; // This can be either a URL or local URI
  category: string;
  price: string;
  location: string;
  description: string;
  farmerName: string;
  farmerPhone: string;
  quality: string;
  harvestDate: string;
  organicCertified: boolean;
  availability: string;
  listedDate: string;
  averageRating: number;
  reviews: Review[];
}

// Demo data with local image placeholders
const initialCrops: Crop[] = [
  {
    id: '1',
    name: 'Organic Rice',
    image: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=300&h=200&fit=crop',
    category: 'Grain',
    price: '₹45/kg',
    location: 'Punjab, India',
    description: 'Premium quality organic basmati rice grown using traditional methods without chemical fertilizers.',
    farmerName: 'Rajesh Kumar',
    farmerPhone: '+919876543210',
    quality: 'Grade A',
    harvestDate: 'March 2024',
    organicCertified: true,
    availability: 'In Stock - 500kg',
    listedDate: '2024-08-10',
    averageRating: 4.5,
    reviews: []
  },
  {
    id: '2',
    name: 'Wheat',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=300&h=200&fit=crop',
    category: 'Millet',
    price: '₹30/kg',
    location: 'Jaipur, Rajasthan',
    description: 'Drought-resistant jowar variety with excellent nutritional profile. Grown in arid conditions with minimal water usage.',
    farmerName: 'Kailash Singh',
    farmerPhone: '+918235492018',
    quality: 'Grade B',
    harvestDate: 'February 2024',
    organicCertified: false,
    availability: 'In Stock - 800kg',
    listedDate: '2024-08-12',
    averageRating: 4.2,
    reviews: [
      {
        id: 'r3',
        userId: 'u3',
        userName: 'Rahul Verma',
        rating: 5,
        comment: 'Great value for money. The wheat is fresh and good quality.',
        date: '2024-08-15'
      }
    ]
  },
  {
    id: '3',
    name: 'Fresh Tomatoes',
    image: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=300&h=200&fit=crop',
    category: 'Vegetable',
    price: '₹25/kg',
    location: 'Nashik, Maharashtra',
    description: 'Farm-fresh tomatoes harvested daily. Perfect for cooking and salads.',
    farmerName: 'Sunita Patil',
    farmerPhone: '+919988776655',
    quality: 'Grade A',
    harvestDate: 'August 2024',
    organicCertified: true,
    availability: 'In Stock - 200kg',
    listedDate: '2024-08-14',
    averageRating: 4.8,
    reviews: []
  }
];

const CropInventoryApp: React.FC = () => {
  const [crops, setCrops] = useState<Crop[]>(initialCrops);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [formData, setFormData] = useState<Partial<Crop>>({});
  const [imageLoading, setImageLoading] = useState(false);
  const [permissionInfo, setPermissionInfo] = useState<{
    camera: boolean;
    mediaLibrary: boolean;
  }>({ camera: false, mediaLibrary: false });

  // Request permissions on component mount
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
        const mediaLibraryStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
        setPermissionInfo({
          camera: cameraStatus.status === 'granted',
          mediaLibrary: mediaLibraryStatus.status === 'granted'
        });
      }
    })();
  }, []);

  // Initialize form data
  const initializeForm = (crop?: Crop) => {
    if (crop) {
      setFormData(crop);
      setEditingCrop(crop);
    } else {
      setFormData({
        name: '',
        image: '',
        category: '',
        price: '',
        location: '',
        description: '',
        farmerName: '',
        farmerPhone: '',
        quality: 'Grade A',
        harvestDate: '',
        organicCertified: false,
        availability: '',
        averageRating: 0,
        reviews: []
      });
      setEditingCrop(null);
    }
  };

  const pickImage = async (source: 'camera' | 'library') => {
    setImageLoading(true);
    try {
      let result;
      
      if (source === 'camera') {
        if (!permissionInfo.camera) {
          Alert.alert('Permission required', 'Camera access is needed to take photos');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.7,
        });
      } else {
        if (!permissionInfo.mediaLibrary) {
          Alert.alert('Permission required', 'Photo library access is needed to select images');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.7,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        // Compress and resize the image
        const manipResult = await manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 800 } }],
          { compress: 0.7, format: SaveFormat.JPEG }
        );
        
        setFormData({
          ...formData,
          image: manipResult.uri
        });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image. Please try again.');
    } finally {
      setImageLoading(false);
    }
  };

  const handleSave = () => {
    if (!formData.name || !formData.price || !formData.location) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const cropData: Crop = {
      ...formData,
      id: editingCrop ? editingCrop.id : Date.now().toString(),
      listedDate: editingCrop ? editingCrop.listedDate : new Date().toISOString().split('T')[0],
      reviews: editingCrop ? editingCrop.reviews : [],
      averageRating: editingCrop ? editingCrop.averageRating : 0
    } as Crop;

    if (editingCrop) {
      setCrops(crops.map(crop => crop.id === editingCrop.id ? cropData : crop));
    } else {
      setCrops([...crops, cropData]);
    }

    setModalVisible(false);
    setFormData({});
    setEditingCrop(null);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this crop?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => setCrops(crops.filter(crop => crop.id !== id)) }
      ]
    );
  };

  const openModal = (crop?: Crop) => {
    initializeForm(crop);
    setModalVisible(true);
  };

  const CropCard: React.FC<{ crop: Crop }> = ({ crop }) => (
    <View style={styles.cropCard}>
      <Image 
        source={{ uri: crop.image }} 
        style={styles.cropImage} 
        onError={() => console.log('Error loading image')}
      />
      <View style={styles.cropInfo}>
        <View style={styles.cropHeader}>
          <Text style={styles.cropName}>{crop.name}</Text>
          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={() => openModal(crop)} style={styles.editButton}>
              <Ionicons name="pencil" size={18} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(crop.id)} style={styles.deleteButton}>
              <Ionicons name="trash" size={18} color="#f44336" />
            </TouchableOpacity>
          </View>
        </View>
        
        <Text style={styles.cropCategory}>{crop.category}</Text>
        <Text style={styles.cropPrice}>{crop.price}</Text>
        <Text style={styles.cropLocation}>📍 {crop.location}</Text>
        <Text style={styles.farmerName}>👨‍🌾 {crop.farmerName}</Text>
        
        <View style={styles.cropTags}>
          <View style={[styles.tag, { backgroundColor: crop.organicCertified ? '#4CAF50' : '#FFC107' }]}>
            <Text style={styles.tagText}>{crop.quality}</Text>
          </View>
          {crop.organicCertified && (
            <View style={[styles.tag, { backgroundColor: '#8BC34A' }]}>
              <Text style={styles.tagText}>Organic</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.availability}>{crop.availability}</Text>
        <Text style={styles.description} numberOfLines={2}>{crop.description}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🌱 Crop Inventory</Text>
        <TouchableOpacity onPress={() => openModal()} style={styles.addButton}>
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Crop List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {crops.map(crop => (
          <CropCard key={crop.id} crop={crop} />
        ))}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingCrop ? 'Edit Crop' : 'Add New Crop'}
            </Text>
            <TouchableOpacity onPress={handleSave}>
              <Text style={styles.saveButton}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Image Upload Section */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Crop Image</Text>
              
              {formData.image ? (
                <View style={styles.imagePreviewContainer}>
                  <Image 
                    source={{ uri: formData.image }} 
                    style={styles.imagePreview}
                    resizeMode="cover"
                  />
                  <View style={styles.imageActions}>
                    <TouchableOpacity 
                      style={styles.imageActionButton}
                      onPress={() => pickImage('library')}
                    >
                      <Ionicons name="image" size={20} color="#4CAF50" />
                      <Text style={styles.imageActionText}>Change</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.imageActionButton}
                      onPress={() => pickImage('camera')}
                    >
                      <Ionicons name="camera" size={20} color="#4CAF50" />
                      <Text style={styles.imageActionText}>Camera</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.imageActionButton}
                      onPress={() => setFormData({...formData, image: ''})}
                    >
                      <Ionicons name="trash" size={20} color="#f44336" />
                      <Text style={styles.imageActionText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.imageUploadContainer}>
                  {imageLoading ? (
                    <ActivityIndicator size="large" color="#4CAF50" />
                  ) : (
                    <>
                      <TouchableOpacity 
                        style={styles.imageUploadButton}
                        onPress={() => pickImage('library')}
                      >
                        <Ionicons name="image" size={32} color="#4CAF50" />
                        <Text style={styles.imageUploadText}>Choose from Gallery</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.imageUploadButton}
                        onPress={() => pickImage('camera')}
                      >
                        <Ionicons name="camera" size={32} color="#4CAF50" />
                        <Text style={styles.imageUploadText}>Take Photo</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Crop Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.name || ''}
                onChangeText={(text) => setFormData({...formData, name: text})}
                placeholder="Enter crop name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Category</Text>
              <TextInput
                style={styles.input}
                value={formData.category || ''}
                onChangeText={(text) => setFormData({...formData, category: text})}
                placeholder="e.g., Grain, Vegetable, Fruit"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Price *</Text>
              <TextInput
                style={styles.input}
                value={formData.price || ''}
                onChangeText={(text) => setFormData({...formData, price: text})}
                placeholder="e.g., ₹30/kg"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Location *</Text>
              <TextInput
                style={styles.input}
                value={formData.location || ''}
                onChangeText={(text) => setFormData({...formData, location: text})}
                placeholder="e.g., Jaipur, Rajasthan"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Farmer Name</Text>
              <TextInput
                style={styles.input}
                value={formData.farmerName || ''}
                onChangeText={(text) => setFormData({...formData, farmerName: text})}
                placeholder="Enter farmer name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Farmer Phone</Text>
              <TextInput
                style={styles.input}
                value={formData.farmerPhone || ''}
                onChangeText={(text) => setFormData({...formData, farmerPhone: text})}
                placeholder="+91XXXXXXXXXX"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Quality</Text>
              <TextInput
                style={styles.input}
                value={formData.quality || ''}
                onChangeText={(text) => setFormData({...formData, quality: text})}
                placeholder="e.g., Grade A, Grade B"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Harvest Date</Text>
              <TextInput
                style={styles.input}
                value={formData.harvestDate || ''}
                onChangeText={(text) => setFormData({...formData, harvestDate: text})}
                placeholder="e.g., March 2024"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Availability</Text>
              <TextInput
                style={styles.input}
                value={formData.availability || ''}
                onChangeText={(text) => setFormData({...formData, availability: text})}
                placeholder="e.g., In Stock - 500kg"
              />
            </View>

            <View style={styles.formGroup}>
              <View style={styles.switchContainer}>
                <Text style={styles.label}>Organic Certified</Text>
                <Switch
                  value={formData.organicCertified || false}
                  onValueChange={(value) => setFormData({...formData, organicCertified: value})}
                  trackColor={{ false: '#ccc', true: '#4CAF50' }}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description || ''}
                onChangeText={(text) => setFormData({...formData, description: text})}
                placeholder="Enter crop description"
                multiline
                numberOfLines={4}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fdf8',
  },
  header: {
    backgroundColor: '#4CAF50',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  addButton: {
    backgroundColor: '#388E3C',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  cropCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  cropImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  cropInfo: {
    padding: 16,
  },
  cropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cropName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    padding: 8,
    backgroundColor: '#E8F5E8',
    borderRadius: 6,
  },
  deleteButton: {
    padding: 8,
    backgroundColor: '#FFEBEE',
    borderRadius: 6,
  },
  cropCategory: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  cropPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 8,
  },
  cropLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  farmerName: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  cropTags: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  availability: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fdf8',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  saveButton: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Image upload styles
  imagePreviewContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  imageActionButton: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0f9f0',
    width: '30%',
  },
  imageActionText: {
    marginTop: 4,
    color: '#4CAF50',
    fontSize: 12,
  },
  imageUploadContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  imageUploadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#4CAF50',
    borderRadius: 8,
    padding: 16,
    width: '48%',
    backgroundColor: '#f0f9f0',
  },
  imageUploadText: {
    marginTop: 8,
    color: '#4CAF50',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default CropInventoryApp;