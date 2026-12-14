import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Dimensions,
  Alert,
  TextInput,
  FlatList,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import server from '@/server';
import { FarmerCrop, FarmerCropsResponse } from '@/types/cropTypes';

const { width } = Dimensions.get('window');

// Color palette
const COLORS = {
  primary: '#16a34a',       // Main green color
  primaryLight: '#bbf7d0',  // Light green
  primaryDark: '#059669',   // Dark green
  primaryBg: '#dcfce7',     // Background green
  primaryBgLight: '#f8fffe', // Very light background
  secondary: '#2563eb',     // Blue for accents
  accent: '#25d366',        // WhatsApp green
  textDark: '#1f2937',      // Dark text
  textMedium: '#4b5563',    // Medium text
  textLight: '#6b7280',     // Light text
  white: '#ffffff',
  black: '#000000',
  grayLight: '#f3f4f6',
  grayBorder: '#d1d5db',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
};

interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

interface TraderEnquiry {
  id: string;
  traderName: string;
  traderPhone: string;
  traderCompany?: string;
  cropName: string;
  cropType: string;
  quantity: string;
  price: string;
  message: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  farmerCropId?: string;
}

// Convert FarmerCrop to Product format for display
const convertFarmerCropToProduct = (crop: FarmerCrop) => ({
  id: crop.id,
  name: `${crop.attributes.name} - ${crop.attributes.type}${crop.attributes.variety ? ` (${crop.attributes.variety})` : ''}`,
  image: crop.attributes.farmer_crop_images?.[0] || '',
  category: crop.attributes.name,
  price: `₹${crop.attributes.price}`,
  location: `${crop.attributes.district || ''}, ${crop.attributes.state || ''}`.trim(),
  description: crop.attributes.description || '',
  farmerName: `${crop.attributes.first_name || ''} ${crop.attributes.last_name || ''}`.trim(),
  farmerPhone: `+91${crop.attributes.contact_number}`,
  quality: crop.attributes.moisture_content || 'N/A',
  harvestDate: crop.attributes.created_at ? new Date(crop.attributes.created_at).toLocaleDateString() : '',
    organicCertified: false,
  availability: `${crop.attributes.quantity || 'N/A'}`,
  listedDate: crop.attributes.created_at || '',
  crop: crop, // Keep original crop data
});

const getDaysSinceListing = (listedDate: string) => {
  try {
    const today = new Date();
    const listDate = new Date(listedDate);
    
    if (isNaN(listDate.getTime())) {
      return 'Recently listed';
    }
    
    const diffTime = today.getTime() - listDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Recently listed';
    if (diffDays === 0) return 'Listed today';
    if (diffDays === 1) return 'Listed 1 day ago';
    if (diffDays <= 30) return `Listed ${diffDays} days ago`;
    
    const day = listDate.getDate().toString().padStart(2, '0');
    const month = (listDate.getMonth() + 1).toString().padStart(2, '0');
    const year = listDate.getFullYear().toString().slice(-2);
    return `Listed on ${day}/${month}/${year}`;
  } catch (error) {
    return 'Recently listed';
  }
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function CropProductsApp() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showWhatsAppMessage, setShowWhatsAppMessage] = useState(false);
  const [whatsAppMessage, setWhatsAppMessage] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({
    rating: 0,
    comment: '',
  });
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showEnquiryForm, setShowEnquiryForm] = useState(false);
  const [enquiryData, setEnquiryData] = useState({
    quantity: '',
    price: '',
    message: '',
  });
  const [userData, setUserData] = useState({
    name: '',
    phone: '',
    company: '',
  });
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);

  // Fetch reviews for a product
  const fetchReviews = async (farmerCropId: string) => {
    try {
      setReviewsLoading(true);
      const token = (await AsyncStorage.getItem("authToken")) ?? "";
      
      const reviewsRes = await fetch(`${server}/reviews?farmer_crop_id=${farmerCropId}`, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (reviewsRes.ok) {
        const reviewsJson = await reviewsRes.json();
        // Handle different possible response structures
        let reviewsData = [];
        if (reviewsJson.reviews && Array.isArray(reviewsJson.reviews)) {
          reviewsData = reviewsJson.reviews;
        } else if (reviewsJson.data && Array.isArray(reviewsJson.data)) {
          reviewsData = reviewsJson.data;
        } else if (Array.isArray(reviewsJson)) {
          reviewsData = reviewsJson;
        }

        // Map API response to Review interface
        const mappedReviews: Review[] = reviewsData.map((review: any) => ({
          id: review.id?.toString() || review.attributes?.id?.toString() || `review-${Math.random()}`,
          userId: review.user_id?.toString() || review.attributes?.user_id?.toString() || '',
          userName: review.user_name || review.attributes?.user_name || review.first_name 
            ? `${review.first_name || review.attributes?.first_name || ''} ${review.last_name || review.attributes?.last_name || ''}`.trim() 
            : 'Anonymous',
          rating: review.rating || review.attributes?.rating || 0,
          comment: review.review || review.attributes?.review || review.comment || review.attributes?.comment || '',
          date: review.created_at || review.attributes?.created_at || review.date || review.attributes?.date || new Date().toISOString().split('T')[0],
        }));

        setReviews(mappedReviews);
      } else {
        // If no reviews found or error, set empty array
        setReviews([]);
      }
    } catch (err: any) {
      console.error("Error fetching reviews:", err);
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  // Fetch user data for enquiry
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const name = await AsyncStorage.getItem("name") || '';
        const phone = await AsyncStorage.getItem("phoneno") || '';
        const token = (await AsyncStorage.getItem("authToken")) ?? "";
        
        // Try to fetch full account details for company name
        try {
          const response = await fetch(`${server}/accounts/details`, {
            headers: {
              "Content-Type": "application/json",
              token,
            },
          });
          if (response.ok) {
            const data = await response.json();
            setUserData({
              name: data.data?.attributes?.full_name || name || 'Trader',
              phone: data.data?.attributes?.full_phone_number || phone || '',
              company: data.data?.attributes?.company_name || '',
            });
          } else {
            setUserData({
              name: name || 'Trader',
              phone: phone || '',
              company: '',
            });
          }
        } catch {
          setUserData({
            name: name || 'Trader',
            phone: phone || '',
            company: '',
          });
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
        setUserData({
          name: 'Trader',
          phone: '',
          company: '',
        });
      }
    };
    
    fetchUserData();
  }, []);

  // Fetch product details and all products of same type
  useEffect(() => {
    const fetchProductAndSimilar = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        setError(null);
        const token = (await AsyncStorage.getItem("authToken")) ?? "";
        
        // Fetch the specific product
        const productRes = await fetch(`${server}/farmer_crops/${id}`, {
          headers: {
            "Content-Type": "application/json",
            token,
          },
        });

        if (!productRes.ok) {
          throw new Error(`Failed to fetch product: ${productRes.status}`);
        }

        const productJson = await productRes.json();
        const productData = productJson.data || productJson.farmer_crop?.data || productJson;
        
        if (!productData || !productData.attributes) {
          throw new Error('Product not found');
        }

        const product = convertFarmerCropToProduct(productData);
        setSelectedProduct(product);

        // Fetch reviews for this product
        await fetchReviews(id);

        // Fetch all products of the same name and type
        // We need to find the farmer_crop_name_id from the crop name
        // For now, fetch all products and filter by name and type
        const params = new URLSearchParams({
          page: '1',
          per_page: '100',
        });

        const allProductsRes = await fetch(`${server}/farmer_crops?${params.toString()}`, {
          headers: {
            "Content-Type": "application/json",
            token,
          },
        });

        if (allProductsRes.ok) {
          const allProductsJson: FarmerCropsResponse = await allProductsRes.json();
          const cropsData = allProductsJson.farmer_crops?.data || allProductsJson.data || [];
          
          // Filter by same type
          const sameTypeProducts = cropsData
            .filter((crop: FarmerCrop) => 
              crop.attributes.name === productData.attributes.name &&
              crop.attributes.type === productData.attributes.type
            )
            .map(convertFarmerCropToProduct);
          
          setAllProducts(sameTypeProducts);
        }
      } catch (err: any) {
        console.error("Error fetching product:", err);
        setError(err.message || "Failed to load product");
      } finally {
        setLoading(false);
      }
    };

    fetchProductAndSimilar();
  }, [id]);

  const filteredProducts = allProducts.filter(product => {
    return product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           product.location.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleProductPress = (product: any) => {
    setSelectedProduct(product);
  };

  const handleCall = (phoneNumber: string) => {
    const cleanPhone = phoneNumber.replace(/[^0-9]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert('Error', 'Unable to make phone call. Please check your device settings.');
    });
  };

  const prepareWhatsAppMessage = (product: any) => {
    const organicText = product.organicCertified ? ' (Organic Certified)' : '';
    const message = `Hi ${product.farmerName}, I'm interested in your ${product.name}${organicText} listed at ${product.price} from ${product.location}. 

Product Details:
- Quality: ${product.quality}
- Availability: ${product.availability}
- Harvest Date: ${product.harvestDate}

Please let me know about purchasing options and any additional details.

Thank you!`;
    
    setWhatsAppMessage(message);
    setShowWhatsAppMessage(true);
  };

  const sendWhatsAppMessage = () => {
    if (!selectedProduct) return;
    
    const cleanPhone = selectedProduct.farmerPhone!.replace(/[^0-9]/g, '');
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsAppMessage)}`;
    
    Linking.openURL(whatsappUrl).catch(() => {
      Alert.alert('WhatsApp not available', 'Please install WhatsApp to send messages.');
    });
    setShowWhatsAppMessage(false);
  };

  const handleSubmitEnquiry = async () => {
    if (!selectedProduct || !id) return;
    
    if (!enquiryData.quantity.trim() || !enquiryData.message.trim()) {
      Alert.alert('Error', 'Please fill in quantity and message fields');
      return;
    }

    try {
      setSubmittingEnquiry(true);
      
      // Extract crop name and type from product
      const cropName = selectedProduct.category || selectedProduct.name.split(' - ')[0] || '';
      const cropType = selectedProduct.name.includes(' - ') 
        ? selectedProduct.name.split(' - ')[1]?.split(' (')[0] || '' 
        : '';
      
      // Create enquiry object (locally stored for now, API integration later)
      const enquiry: TraderEnquiry = {
        id: `enquiry-${Date.now()}`,
        traderName: userData.name,
        traderPhone: userData.phone,
        traderCompany: userData.company || undefined,
        cropName: cropName,
        cropType: cropType,
        quantity: enquiryData.quantity.trim(),
        price: enquiryData.price.trim() || 'Negotiable',
        message: enquiryData.message.trim(),
        status: "pending",
        createdAt: new Date().toISOString(),
        farmerCropId: id,
      };
      
      // TODO: Submit to API when available
      // const token = (await AsyncStorage.getItem("authToken")) ?? "";
      // const response = await fetch(`${server}/trader_queries`, {
      //   method: 'POST',
      //   headers: {
      //     "Content-Type": "application/json",
      //     token,
      //   },
      //   body: JSON.stringify({ enquiry }),
      // });
      
      console.log('Enquiry submitted:', enquiry);
      
      // Reset form
      setEnquiryData({ quantity: '', price: '', message: '' });
      setShowEnquiryForm(false);
      
      Alert.alert('Success', 'Your enquiry has been submitted! The farmer will contact you soon.');
    } catch (err: any) {
      console.error("Error submitting enquiry:", err);
      Alert.alert('Error', err.message || 'Failed to submit enquiry. Please try again.');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const handleAddReview = async () => {
    if (!selectedProduct || !id) return;
    
    if (newReview.rating === 0 || !newReview.comment.trim()) {
      Alert.alert('Error', 'Please provide both a rating and a comment');
      return;
    }

    try {
      setSubmittingReview(true);
      const token = (await AsyncStorage.getItem("authToken")) ?? "";
      
      const response = await fetch(`${server}/reviews?farmer_crop_id=${id}`, {
        method: 'POST',
        headers: {
          "Content-Type": "application/json",
          token,
        },
        body: JSON.stringify({
          review: {
            rating: newReview.rating,
            review: newReview.comment,
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Failed to submit review: ${response.status}`);
      }

      // Refresh reviews after successful submission
      await fetchReviews(id);
      
    setShowReviewForm(false);
    setNewReview({ rating: 0, comment: '' });
    
    Alert.alert('Success', 'Your review has been submitted!');
    } catch (err: any) {
      console.error("Error submitting review:", err);
      Alert.alert('Error', err.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const calculateAverageRating = (reviews: Review[]) => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((total, review) => total + review.rating, 0);
    return parseFloat((sum / reviews.length).toFixed(1));
  };

  const renderRatingStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= rating ? 'star' : 'star-outline'}
          size={20}
          color={i <= rating ? COLORS.warning : COLORS.textLight}
        />
      );
    }
    return <View style={{ flexDirection: 'row' }}>{stars}</View>;
  };

  const renderProductRow = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.productRow}
      onPress={() => {
        setSelectedProduct(item);
        // Scroll to top when selecting a new product
      }}
    >
      <Image 
        source={item.image ? { uri: item.image } : require('../../../assets/images/product.jpeg')} 
        style={styles.productRowImage}
        defaultSource={require('../../../assets/images/product.jpeg')}
      />
      <View style={styles.productRowInfo}>
        <View style={styles.productRowHeader}>
          <Text style={styles.productRowName}>{item.name}</Text>
          {item.organicCertified && (
            <View style={styles.organicBadgeSmall}>
              <MaterialIcons name="eco" size={12} color={COLORS.white} />
            </View>
          )}
        </View>
        
        <View style={styles.productRowDetails}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color={COLORS.primary} />
            <Text style={styles.locationText}>{item.location}</Text>
          </View>
          <Text style={styles.availabilityText}>{item.availability}</Text>
          
          {item.listedDate && (
            <View style={styles.listedDateRow}>
              <Ionicons name="time-outline" size={12} color={COLORS.textLight} />
              <Text style={styles.listedDateText}>{getDaysSinceListing(item.listedDate)}</Text>
            </View>
          )}
        </View>
        
        <View style={styles.priceQualityRow}>
          <Text style={styles.productRowPrice}>{item.price}</Text>
          <View style={styles.qualityBadgeSmall}>
            <Text style={styles.qualityBadgeText}>{item.quality}</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.arrowContainer}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>Product Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={{ marginTop: 16, color: COLORS.textMedium }}>Loading product...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !selectedProduct) {
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>Product Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <Ionicons name="alert-circle" size={48} color={COLORS.error} />
          <Text style={{ marginTop: 16, fontSize: 16, color: COLORS.textDark, textAlign: 'center' }}>
            {error || 'Product not found'}
          </Text>
          <TouchableOpacity
            style={[styles.messageButton, { backgroundColor: COLORS.primary, marginTop: 16 }]}
            onPress={() => router.back()}
          >
            <Text style={styles.sendMessageText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (showWhatsAppMessage && selectedProduct) {
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
          <TouchableOpacity onPress={() => setShowWhatsAppMessage(false)}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>WhatsApp Message</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.messageContainer}>
          <View style={styles.messageHeader}>
            <View style={styles.farmerInfo}>
              <View style={styles.farmerIconSmall}>
                <Ionicons name="person" size={20} color={COLORS.white} />
              </View>
              <View>
                <Text style={styles.farmerNameSmall}>{selectedProduct.farmerName}</Text>
                <Text style={styles.farmerPhoneSmall}>{selectedProduct.farmerPhone}</Text>
              </View>
            </View>
          </View>

          <View style={styles.messageInputContainer}>
            <Text style={styles.messageLabel}>Your message:</Text>
            <TextInput
              style={styles.messageTextArea}
              multiline
              numberOfLines={12}
              value={whatsAppMessage}
              onChangeText={setWhatsAppMessage}
              placeholder="Type your message here..."
              textAlignVertical="top"
            />
          </View>
        </ScrollView>

        <View style={styles.messageActions}>
          <TouchableOpacity
            style={[styles.messageButton, styles.cancelMessageButton]}
            onPress={() => setShowWhatsAppMessage(false)}
          >
            <Text style={styles.cancelMessageText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.messageButton, styles.sendMessageButton]}
            onPress={sendWhatsAppMessage}
          >
            <Ionicons name="logo-whatsapp" size={20} color={COLORS.white} />
            <Text style={styles.sendMessageText}>Send on WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (showEnquiryForm && selectedProduct) {
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
          <TouchableOpacity onPress={() => setShowEnquiryForm(false)}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>Enquiry Farmer</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.reviewFormContainer}>
          <View style={styles.reviewFormHeader}>
            <Text style={styles.reviewFormTitle}>Send Enquiry</Text>
            <Text style={styles.reviewFormSubtitle}>Contact the farmer about {selectedProduct.name}</Text>
          </View>

          <View style={styles.reviewInputContainer}>
            <Text style={styles.reviewInputLabel}>Quantity Required:</Text>
            <TextInput
              style={styles.reviewTextArea}
              value={enquiryData.quantity}
              onChangeText={(text) => setEnquiryData({ ...enquiryData, quantity: text })}
              placeholder="e.g., 500 kg, 1000 kg"
              keyboardType="default"
            />
          </View>

          <View style={styles.reviewInputContainer}>
            <Text style={styles.reviewInputLabel}>Expected Price (Optional):</Text>
            <TextInput
              style={styles.reviewTextArea}
              value={enquiryData.price}
              onChangeText={(text) => setEnquiryData({ ...enquiryData, price: text })}
              placeholder="e.g., ₹2,500/quintal or Negotiable"
              keyboardType="default"
            />
          </View>

          <View style={styles.reviewInputContainer}>
            <Text style={styles.reviewInputLabel}>Your Message:</Text>
            <TextInput
              style={styles.reviewTextArea}
              multiline
              numberOfLines={6}
              value={enquiryData.message}
              onChangeText={(text) => setEnquiryData({ ...enquiryData, message: text })}
              placeholder="Share your requirements and any questions..."
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.submitReviewButton, (submittingEnquiry || !enquiryData.quantity.trim() || !enquiryData.message.trim()) && styles.submitReviewButtonDisabled]}
            onPress={handleSubmitEnquiry}
            disabled={submittingEnquiry || !enquiryData.quantity.trim() || !enquiryData.message.trim()}
          >
            {submittingEnquiry ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Text style={styles.submitReviewButtonText}>Submit Enquiry</Text>
            )}
          </TouchableOpacity>
          <View style={{ height: 75 }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (showReviewForm && selectedProduct) {
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
          <TouchableOpacity onPress={() => setShowReviewForm(false)}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>Add Review</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.reviewFormContainer}>
          <View style={styles.reviewFormHeader}>
            <Text style={styles.reviewFormTitle}>Rate this product</Text>
            <Text style={styles.reviewFormSubtitle}>Share your experience with {selectedProduct.name}</Text>
          </View>

          <View style={styles.ratingContainer}>
            <Text style={styles.ratingLabel}>Your Rating:</Text>
            <View style={styles.starRatingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setNewReview({ ...newReview, rating: star })}
                >
                  <Ionicons
                    name={star <= newReview.rating ? 'star' : 'star-outline'}
                    size={32}
                    color={star <= newReview.rating ? COLORS.warning : COLORS.textLight}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.reviewInputContainer}>
            <Text style={styles.reviewInputLabel}>Your Review:</Text>
            <TextInput
              style={styles.reviewTextArea}
              multiline
              numberOfLines={6}
              value={newReview.comment}
              onChangeText={(text) => setNewReview({ ...newReview, comment: text })}
              placeholder="Share details about your experience with this product..."
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
              style={[styles.submitReviewButton, (submittingReview || newReview.rating === 0 || newReview.comment.trim() === '') && styles.submitReviewButtonDisabled]}
            onPress={handleAddReview}
              disabled={submittingReview || newReview.rating === 0 || newReview.comment.trim() === ''}
          >
              {submittingReview ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
            <Text style={styles.submitReviewButtonText}>Submit Review</Text>
              )}
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Show product detail view
    return (
      <SafeAreaView style={styles.containerGreen}>
        <View style={styles.headerGreen}>
        <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitleGreen}>Product Details</Text>
        <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.detailContainer}>
          <View style={styles.imageContainer}>
            <Image 
              source={selectedProduct.image ? { uri: selectedProduct.image } : require('../../../assets/images/product.jpeg')} 
              style={styles.detailImage}
              defaultSource={require('../../../assets/images/product.jpeg')}
            />
            <View style={styles.imageOverlay}>
              {selectedProduct.organicCertified && (
                <View style={styles.organicBadgeImage}>
                  <MaterialIcons name="eco" size={16} color={COLORS.white} />
                  <Text style={styles.organicTextImage}>Organic Certified</Text>
                </View>
              )}
            </View>
          </View>
          
          <View style={styles.detailInfoGreen}>
            <View style={styles.titleSection}>
              <Text style={styles.detailTitleGreen}>{selectedProduct.name}</Text>
              <Text style={styles.detailPriceGreen}>{selectedProduct.price}</Text>
            </View>

            <View style={styles.qualityLocationRow}>
              <View style={styles.qualityBadgeGreen}>
                <Ionicons name="star" size={16} color={COLORS.primary} />
                <Text style={styles.qualityTextGreen}>{selectedProduct.quality}</Text>
              </View>
              <View style={styles.locationContainerGreen}>
                <Ionicons name="location" size={16} color={COLORS.primary} />
                <Text style={styles.detailLocationGreen}>{selectedProduct.location}</Text>
              </View>
            </View>

            <View style={styles.availabilityContainerGreen}>
              <Ionicons name="cube-outline" size={18} color={COLORS.primary} />
              <Text style={styles.detailAvailabilityGreen}>{selectedProduct.availability}</Text>
            </View>

            {selectedProduct.listedDate && (
              <View style={styles.listedDateContainerGreen}>
                <Ionicons name="calendar-outline" size={16} color={COLORS.primaryDark} />
                <Text style={styles.detailListedDateGreen}>
                  {getDaysSinceListing(selectedProduct.listedDate)}
                </Text>
              </View>
            )}

            <View style={styles.sectionGreen}>
              <Text style={styles.sectionTitleGreen}>About This Product</Text>
              <Text style={styles.descriptionGreen}>{selectedProduct.description}</Text>
            </View>

            <View style={styles.detailsGridGreen}>
              <Text style={styles.sectionTitleGreen}>Product Specifications</Text>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Category</Text>
                <Text style={styles.specValue}>{selectedProduct.category}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Harvest Date</Text>
                <Text style={styles.specValue}>{selectedProduct.harvestDate}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Quality Grade</Text>
                <Text style={styles.specValue}>{selectedProduct.quality}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>Organic Status</Text>
                <Text style={styles.specValue}>
                  {selectedProduct.organicCertified ? 'Certified Organic' : 'Conventional'}
                </Text>
              </View>
            </View>

            {/* Reviews Section */}
            <View style={styles.reviewsSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitleGreen}>Customer Reviews</Text>
                {reviews.length > 0 && (
                  <View style={styles.averageRatingContainer}>
                    <Text style={styles.averageRatingText}>{calculateAverageRating(reviews).toFixed(1)}</Text>
                    <Ionicons name="star" size={16} color={COLORS.warning} />
                  </View>
                )}
              </View>

              {reviewsLoading ? (
                <View style={styles.noReviewsContainer}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.noReviewsText}>Loading reviews...</Text>
                </View>
              ) : reviews && reviews.length > 0 ? (
                <>
                  {reviews.map((review: Review) => (
                    <View key={review.id} style={styles.reviewCard}>
                      <View style={styles.reviewHeader}>
                        <View style={styles.userAvatar}>
                          <Ionicons name="person" size={20} color={COLORS.white} />
                        </View>
                        <View style={styles.reviewUserInfo}>
                          <Text style={styles.reviewUserName}>{review.userName}</Text>
                          <View style={styles.reviewMeta}>
                            {renderRatingStars(review.rating)}
                            <Text style={styles.reviewDate}>{formatDate(review.date)}</Text>
                          </View>
                        </View>
                      </View>
                      <Text style={styles.reviewComment}>{review.comment}</Text>
                    </View>
                  ))}
                </>
              ) : (
                <View style={styles.noReviewsContainer}>
                  <Ionicons name="chatbox-outline" size={40} color={COLORS.textLight} />
                  <Text style={styles.noReviewsText}>No reviews yet</Text>
                  <Text style={styles.noReviewsSubtext}>Be the first to review this product</Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.addReviewButton}
                onPress={() => setShowReviewForm(true)}
              >
                <Ionicons name="pencil" size={18} color={COLORS.primary} />
                <Text style={styles.addReviewButtonText}>Write a Review</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.farmerSectionGreen}>
              <Text style={styles.sectionTitleGreen}>Farmer Details</Text>
              <View style={styles.farmerCardGreen}>
                <View style={styles.farmerIconGreen}>
                  <Ionicons name="person" size={24} color={COLORS.white} />
                </View>
                <View style={styles.farmerInfoGreen}>
                  <Text style={styles.farmerNameGreen}>{selectedProduct.farmerName}</Text>
                  <Text style={styles.farmerPhoneGreen}>{selectedProduct.farmerPhone}</Text>
                  <Text style={styles.farmerLocationGreen}>From {selectedProduct.location}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Similar Products Section */}
          {allProducts.length > 1 && (
            <View style={styles.sectionGreen}>
              <Text style={styles.sectionTitleGreen}>All Products of This Type</Text>
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color={COLORS.primary} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search products..."
                  placeholderTextColor={COLORS.textLight}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
              </View>
              <FlatList
                data={filteredProducts.filter(p => p.id !== selectedProduct.id)}
                renderItem={renderProductRow}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
              />
            </View>
          )}
        </ScrollView>

        <View style={styles.actionButtonsGreen}>
          <TouchableOpacity
            style={styles.callButtonGreen}
            onPress={() => handleCall(selectedProduct.farmerPhone!)}
          >
            <View style={styles.buttonIconContainer}>
              <Ionicons name="call" size={18} color={COLORS.white} />
            </View>
            <Text style={styles.actionButtonTextGreen}>Call</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.whatsappButtonGreen}
            onPress={() => prepareWhatsAppMessage(selectedProduct)}
          >
            <View style={styles.buttonIconContainer}>
              <Ionicons name="logo-whatsapp" size={18} color={COLORS.white} />
            </View>
            <Text style={styles.actionButtonTextGreen}>WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.enquiryButtonGreen}
            onPress={() => setShowEnquiryForm(true)}
          >
            <View style={styles.buttonIconContainer}>
              <Ionicons name="mail-outline" size={18} color={COLORS.white} />
            </View>
            <Text style={styles.actionButtonTextGreen}>Enquiry</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryBgLight,
  },
  containerGreen: {
    flex: 1,
    backgroundColor: COLORS.primaryBg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryLight,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerGreen: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.primary,
    elevation: 3,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  headerTitleGreen: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    margin: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: COLORS.textDark,
  },
  resultsCount: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  resultsText: {
    fontSize: 14,
    color: COLORS.primaryDark,
    fontWeight: '500',
  },
  productsList: {
    padding: 16,
    paddingTop: 0,
  },
  productRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#ecfdf5',
  },
  productRowImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 16,
  },
  productRowInfo: {
    flex: 1,
  },
  productRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  productRowName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textDark,
    flex: 1,
  },
  organicBadgeSmall: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productRowDetails: {
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  locationText: {
    fontSize: 14,
    color: COLORS.primary,
    marginLeft: 4,
    fontWeight: '500',
  },
  availabilityText: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
    marginBottom: 2,
  },
  listedDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listedDateText: {
    fontSize: 11,
    color: COLORS.textLight,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  priceQualityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productRowPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qualityBadgeSmall: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  qualityBadgeText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  arrowContainer: {
    marginLeft: 12,
  },
  separator: {
    height: 12,
  },
  
  // Detail Screen Styles
  detailContainer: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
  },
  detailImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  organicBadgeImage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  organicTextImage: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  detailInfoGreen: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
  },
  titleSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  detailTitleGreen: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDark,
    flex: 1,
    marginRight: 12,
  },
  detailPriceGreen: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  qualityLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  qualityBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  qualityTextGreen: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  locationContainerGreen: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLocationGreen: {
    fontSize: 14,
    color: COLORS.primary,
    marginLeft: 4,
    fontWeight: '500',
  },
  availabilityContainerGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: '#f0fdf4',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  detailAvailabilityGreen: {
    fontSize: 14,
    color: COLORS.primary,
    marginLeft: 8,
    fontWeight: '600',
  },
  listedDateContainerGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailListedDateGreen: {
    fontSize: 13,
    color: COLORS.primaryDark,
    marginLeft: 6,
    fontWeight: '500',
  },
  sectionGreen: {
    marginBottom: 16,
  },
  sectionTitleGreen: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 10,
  },
  descriptionGreen: {
    fontSize: 14,
    color: COLORS.textMedium,
    lineHeight: 20,
  },
  detailsGridGreen: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#d1fae5',
  },
  specLabel: {
    fontSize: 15,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  specValue: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '600',
  },
  
  // Reviews Section Styles
  reviewsSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  averageRatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  averageRatingText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textDark,
    marginRight: 4,
  },
  reviewCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  reviewUserInfo: {
    flex: 1,
  },
  reviewUserName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  reviewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewDate: {
    fontSize: 12,
    color: COLORS.textLight,
    marginLeft: 8,
  },
  reviewComment: {
    fontSize: 14,
    color: COLORS.textMedium,
    lineHeight: 20,
  },
  noReviewsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  noReviewsText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginTop: 8,
  },
  noReviewsSubtext: {
    fontSize: 14,
    color: COLORS.textLight,
    marginTop: 4,
  },
  addReviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    marginTop: 8,
  },
  addReviewButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 8,
  },
  
  // Review Form Styles
  reviewFormContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: 20,
  },
  reviewFormHeader: {
    marginBottom: 24,
  },
  reviewFormTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  reviewFormSubtitle: {
    fontSize: 16,
    color: COLORS.textMedium,
  },
  ratingContainer: {
    marginBottom: 24,
  },
  ratingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 12,
  },
  starRatingContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    alignSelf: 'center',
  },
  reviewInputContainer: {
    marginBottom: 24,
  },
  reviewInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 12,
  },
  reviewTextArea: {
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.textDark,
    backgroundColor: '#fafafa',
    minHeight: 150,
    textAlignVertical: 'top',
  },
  submitReviewButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    // paddingBottom: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  submitReviewButtonDisabled: {
    backgroundColor: COLORS.grayBorder,
    opacity: 0.6,
  },
  submitReviewButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  
  farmerSectionGreen: {
    marginBottom: 32,
  },
  farmerCardGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0fdf4',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  farmerIconGreen: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  farmerInfoGreen: {
    flex: 1,
  },
  farmerNameGreen: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 4,
  },
  farmerPhoneGreen: {
    fontSize: 14,
    color: COLORS.textLight,
    marginBottom: 2,
  },
  farmerLocationGreen: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  
  // Action Buttons
  actionButtonsGreen: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: COLORS.white,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  callButtonGreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  whatsappButtonGreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORS.accent,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  enquiryButtonGreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  buttonIconContainer: {
    marginBottom: 2,
  },
  actionButtonTextGreen: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },

  // WhatsApp Message Screen Styles
  messageContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  messageHeader: {
    backgroundColor: '#f0fdf4',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryLight,
  },
  farmerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  farmerIconSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  farmerNameSmall: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textDark,
    marginBottom: 2,
  },
  farmerPhoneSmall: {
    fontSize: 14,
    color: COLORS.textLight,
  },
  messageInputContainer: {
    padding: 16,
  },
  messageLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 8,
  },
  messageTextArea: {
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: COLORS.textDark,
    backgroundColor: '#fafafa',
    minHeight: 300,
    maxHeight: 400,
  },
  messageActions: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderTopWidth: 1,
    borderTopColor: COLORS.primaryLight,
    gap: 12,
  },
  messageButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cancelMessageButton: {
    backgroundColor: COLORS.grayLight,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  sendMessageButton: {
    backgroundColor: COLORS.accent,
  },
  cancelMessageText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  sendMessageText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
    marginLeft: 8,
  },
});