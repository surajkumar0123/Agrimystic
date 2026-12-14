import { Link, Stack, useRouter } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  SafeAreaView,
  StatusBar,
  Modal,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState, useMemo, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import server from '@/server';
import { FarmerCrop, FarmerCropName, FarmerCropsResponse, FarmerCropNamesResponse } from '@/types/cropTypes';

// Types
interface Product {
  id: string;
  name: string;
  image: string;
  price?: string;
  location?: string;
  category: string;
}



// Dashboard Screen Component
interface DashboardScreenProps {
  onMenuPress?: () => void;
}

export default function DashboardScreen({ onMenuPress }: DashboardScreenProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [priceSort, setPriceSort] = useState<'asc' | 'desc' | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cropNames, setCropNames] = useState<FarmerCropName[]>([]);
  const [selectedCropName, setSelectedCropName] = useState<FarmerCropName | null>(null);

  // Fetch crop names (for categories)
  const fetchCropNames = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = (await AsyncStorage.getItem("authToken")) ?? "";
      
      const res = await fetch(`${server}/farmer_crop_names`, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Server response error:", errorText);
        throw new Error(`HTTP error! status: ${res.status}, ${errorText}`);
      }

      const json: FarmerCropNamesResponse = await res.json();
      console.log("Crop names API Response:", json);

      const cropNamesData = json.farmer_crop_names?.data || [];
      setCropNames(cropNamesData);
    } catch (err: any) {
      console.error("Error fetching crop names:", err);
      setError("Failed to load crop names. Please try again.");
      setCropNames([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch farmer crops for a specific crop name
  const fetchFarmerCropsForCropName = async (cropName: FarmerCropName) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedCropName(cropName);
      const token = (await AsyncStorage.getItem("authToken")) ?? "";
      
      const params = new URLSearchParams({
        page: '1',
        per_page: '100',
        farmer_crop_name_id: cropName.id
      });

      const url = `${server}/farmer_crops?${params.toString()}`;
      console.log("Fetching farmer crops for:", cropName.attributes.name, url);
      
      const res = await fetch(url, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Server response error:", errorText);
        throw new Error(`HTTP error! status: ${res.status}, ${errorText}`);
      }

      const json: FarmerCropsResponse = await res.json();
      const cropsData = json.farmer_crops?.data || json.data || [];
      
      const productList = cropsData.map((crop: FarmerCrop) => ({
        id: crop.id,
        name: `${crop.attributes.name} - ${crop.attributes.type}${crop.attributes.variety ? ` (${crop.attributes.variety})` : ''}`,
        image: crop.attributes.farmer_crop_images?.[0] || '',
        price: `₹${crop.attributes.price}`,
        location: crop.attributes.district || crop.attributes.village || '',
        category: crop.attributes.name,
      }));
      
      setProducts(productList);
      console.log(`Loaded ${productList.length} products for ${cropName.attributes.name}`);
    } catch (err: any) {
      console.error("Error fetching farmer crops:", err);
      setError("Failed to load products. Please try again.");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle crop name selection
  const handleCropNamePress = async (cropName: FarmerCropName) => {
    await fetchFarmerCropsForCropName(cropName);
  };

  // Handle back to crop names
  const handleBackToCropNames = () => {
    setSelectedCropName(null);
    setProducts([]);
    setPriceSort(null);
    setSearchQuery(''); // Clear search when going back
  };

  // Toggle price sort
  const handlePriceSortToggle = () => {
    if (priceSort === null) {
      setPriceSort('asc');
    } else if (priceSort === 'asc') {
      setPriceSort('desc');
    } else {
      setPriceSort(null);
    }
  };

  // Get price sort icon and text
  const getPriceSortButtonContent = () => {
    if (priceSort === 'asc') {
      return { icon: 'arrow-up', text: 'Price: Low to High' };
    } else if (priceSort === 'desc') {
      return { icon: 'arrow-down', text: 'Price: High to Low' };
    }
    return { icon: 'swap-vertical', text: 'Sort by Price' };
  };

  // Fetch farmer crops (products) - used for retry button
  const fetchFarmerCrops = async () => {
    if (selectedCropName) {
      await fetchFarmerCropsForCropName(selectedCropName);
    } else {
      await fetchCropNames();
    }
  };

  useEffect(() => {
    fetchCropNames();
  }, []);

  // Filter crop names based on search query
  const filteredCropNames = useMemo(() => {
    if (!searchQuery.trim()) {
      return cropNames;
    }
    return cropNames.filter(cropName =>
      cropName.attributes.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [cropNames, searchQuery]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let filtered = [...products];

    // Filter by search query
    if (searchQuery.trim()) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.location && product.location.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Sort by price
    if (priceSort) {
      filtered.sort((a, b) => {
        // Extract numeric price from strings like "₹1000"
        const getPrice = (priceStr: string | undefined) => {
          if (!priceStr) return 0;
          const numStr = priceStr.replace(/[₹,]/g, '');
          return parseFloat(numStr) || 0;
        };
        
        const priceA = getPrice(a.price);
        const priceB = getPrice(b.price);
        
        return priceSort === 'asc' ? priceA - priceB : priceB - priceA;
      });
    }

    return filtered;
  }, [products, searchQuery, priceSort]);

  const handleProductPress = (productId: string) => {
    router.push(`/merchant/product/${productId}`);
  };



  const renderProductItem = (product: Product, index: number) => {
    const imageSource = product.image 
      ? { uri: product.image } 
      : require('../../assets/images/product.jpeg');
    
    return (
      <TouchableOpacity
        key={product.id}
        style={styles.productItem}
        onPress={() => handleProductPress(product.id)}
      >
        <Image 
          source={imageSource} 
          style={styles.productImage}
          defaultSource={require('../../assets/images/product.jpeg')}
        />
        <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
        {product.price && <Text style={styles.productPrice}>{product.price}</Text>}
        {product.location && <Text style={styles.productLocation}>{product.location}</Text>}
      </TouchableOpacity>
    );
  };



  const renderCropNameItem = (cropName: FarmerCropName, index: number) => {
    const imageSource = cropName.attributes.crop_image
      ? { uri: cropName.attributes.crop_image }
      : require('../../assets/images/product.jpeg');
    
    return (
      <TouchableOpacity
        key={cropName.id}
        style={styles.productItem}
        onPress={() => handleCropNamePress(cropName)}
      >
        <Image 
          source={imageSource} 
          style={styles.productImage}
          defaultSource={require('../../assets/images/product.jpeg')}
        />
        <Text style={styles.productName} numberOfLines={2}>{cropName.attributes.name}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen 
        options={{ 
          title: 'Dashboard',
          headerShown: false
        }} 
      />
      
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Welcome Section */}
      {!selectedCropName && (
        <View style={styles.welcomeSection}>
          <View style={styles.welcomeContent}>
            <View>
              <Text style={styles.welcomeText}>Hello!</Text>
              <Text style={styles.tradeText}>Trade products here</Text>
            </View>
            {onMenuPress && (
              <TouchableOpacity 
                style={styles.menuButton}
                onPress={onMenuPress}
              >
                <Ionicons name="menu-outline" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}


      {/* Back Button - Show when viewing products */}
      {selectedCropName && (
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBackToCropNames}
        >
          <Ionicons name="arrow-back" size={24} color="#4CAF50" />
          <Text style={styles.backButtonText}>Back to Categories</Text>
        </TouchableOpacity>
      )}

      {/* Search Bar - Show on first page for categories, or on products page */}
      {!selectedCropName ? (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search categories"
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      ) : (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products"
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity 
            style={[styles.priceSortButton, priceSort && styles.priceSortButtonActive]}
            onPress={handlePriceSortToggle}
          >
            <Ionicons 
              name={getPriceSortButtonContent().icon as any} 
              size={20} 
              color={priceSort ? "#FFFFFF" : "#2E7D32"} 
            />
          </TouchableOpacity>
        </View>
      )}


      {/* Question Text */}
      {!selectedCropName ? (
        <Text style={styles.questionText}>
          What are you looking for?
        </Text>
      ) : (
        <Text style={styles.questionText}>
          {selectedCropName.attributes.name} - Available Types
          {!loading && !error && filteredProducts.length > 0 && (
            <Text style={styles.resultsCount}> ({filteredProducts.length} results)</Text>
          )}
        </Text>
      )}

      {/* Content Grid */}
      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>
              {selectedCropName ? 'Loading products...' : 'Loading categories...'}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.noResultsContainer}>
            <Ionicons name="alert-circle" size={48} color="#f44336" />
            <Text style={styles.noResultsText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={() => fetchFarmerCrops()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : !selectedCropName ? (
          // Show crop names initially
          <View style={styles.productsGrid}>
            {filteredCropNames.length > 0 ? (
              filteredCropNames.map((cropName, index) => renderCropNameItem(cropName, index))
            ) : (
              <View style={styles.noResultsContainer}>
                <Ionicons name="cube-outline" size={48} color="#ccc" />
                <Text style={styles.noResultsText}>
                  {searchQuery.trim() ? 'No categories found matching your search' : 'No categories found'}
                </Text>
              </View>
            )}
          </View>
        ) : (
          // Show products when crop name is selected
          <View style={styles.productsGrid}>
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product, index) => renderProductItem(product, index))
            ) : (
              <View style={styles.noResultsContainer}>
                <Ionicons name="search" size={48} color="#ccc" />
                <Text style={styles.noResultsText}>No products found</Text>
                <Text style={styles.noResultsSubtext}>Try adjusting your search or filters</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>


    </SafeAreaView>
  );
}

// Drawer Layout Setup
export function RootLayout() {
  return (
    <Drawer>
      <Drawer.Screen 
        name="index" 
        options={{
          drawerLabel: 'Dashboard',
          title: 'Dashboard',
          drawerIcon: ({ color, size }: any) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="categories" 
        options={{
          drawerLabel: 'Categories',
          title: 'Categories',
          drawerIcon: ({ color, size }: any) => (
            <Ionicons name="grid-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="orders" 
        options={{
          drawerLabel: 'Orders',
          title: 'Orders',
          drawerIcon: ({ color, size }: any) => (
            <Ionicons name="receipt-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen 
        name="profile" 
        options={{
          drawerLabel: 'Profile',
          title: 'Profile',
          drawerIcon: ({ color, size }: any) => (
            <Ionicons name="person-outline" size={size} color={color} />
          ),
        }}
      />
    </Drawer>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerLeft: {
    flex: 1,
  },
  menuButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#2E7D32',
  },
  welcomeSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: '#E8F5E9',
  },
  welcomeContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 4,
  },
  tradeText: {
    fontSize: 16,
    color: '#666',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  searchIcon: {
    marginRight: 8,
    color: '#2E7D32',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  priceSortButton: {
    padding: 8,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
  },
  priceSortButtonActive: {
    backgroundColor: '#2E7D32',
    borderColor: '#2E7D32',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  resultsCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '400',
  },
  scrollContainer: {
    flex: 1,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    paddingBottom: 20,
  },
  productItem: {
    width: '33.33%',
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  productImage: {
    width: '100%',
    height: 100,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  productName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 16,
  },
  productPrice: {
    fontSize: 11,
    color: '#4CAF50',
    textAlign: 'center',
    fontWeight: '700',
    marginTop: 2,
  },
  productLocation: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  noResultsContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  noResultsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginLeft: 8,
  },
});