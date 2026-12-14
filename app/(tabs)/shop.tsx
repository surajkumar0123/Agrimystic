import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  TextInput,
  SafeAreaView,
  ScrollView,
  Modal,
  StatusBar
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FontAwesome } from "@expo/vector-icons";
import server from "@/server";
import { useRouter } from "expo-router";

interface Category {
  id: string;
  name: string;
}

interface ProductVariant {
  id: number;
  size: string;
  price: string;
  quantity: number;
  total_price: string;
}

interface Product {
  id: string;
  name: string;
  image: string;
  price: number;
  rating: number;
  variants: ProductVariant[];
  description: string;
  manufacturer: string;
}

interface FilterOptions {
  minPrice: string;
  maxPrice: string;
  minRating: number;
}

const placeholderImage = require("../../assets/images/product.jpeg");

export default function Shop() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [imagesLoading, setImagesLoading] = useState<{[key: string]: boolean}>({});
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    minPrice: "",
    maxPrice: "",
    minRating: 0,
  });
  const [pageIndex, setPageIndex] = useState(0);
  const router = useRouter();

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchProducts(selectedCategory);
    }
  }, [selectedCategory]);

  useEffect(() => {
    applyFilters();
  }, [products, filterOptions]);

  const fetchCategories = async () => {
    setCategoriesLoading(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      console.log("Fetching categories...");
      const res = await fetch(`${server}/categories`, {
        method: "GET",
        headers: { 
          "Content-Type": "application/json", 
          token: token || "" 
        },
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const json = await res.json();
      console.log("Categories API Response:", json);
      
      if (json.data && Array.isArray(json.data)) {
        const list: Category[] = json.data.map((item: any) => ({
          id: item.id,
          name: item.attributes.name,
        }));
        setCategories(list);
        if (list.length > 0 && !selectedCategory) {
          setSelectedCategory(list[0].id);
        }
        console.log("Processed categories:", list);
      } else {
        console.warn("Unexpected categories response structure:", json);
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchProducts = async (categoryId: string | null) => {
    setLoading(true);
    // Reset image loading states when fetching new products
    setImagesLoading({});
    try {
      const token = await AsyncStorage.getItem("authToken");
      let url = `${server}/products`;
      if (categoryId) {
        url += `?category_id=${categoryId}&page=1&per_page=10`;
      }
      
      console.log("Fetching products from:", url);
      
      const res = await fetch(url, {
        method: "GET",
        headers: { 
          "Content-Type": "application/json", 
          token: token || "" 
        },
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const json = await res.json();
      console.log("Products API Response:", json);
      
      let productList: Product[] = [];
      
      // Handle different possible response structures
      if (json.products && json.products.data && Array.isArray(json.products.data)) {
        // Structure from your example: { products: { data: [...] } }
        productList = json.products.data.map((item: any) => ({
          id: item.id,
          name: item.attributes?.name || "Unknown Product",
          image: item.attributes?.product_image || null,
          price: parseFloat(item.attributes?.product_variants?.[0]?.price || "0"),
          rating: 4.0, // Default rating since it's not in API
          variants: item.attributes?.product_variants || [],
          description: item.attributes?.description || "",
          manufacturer: item.attributes?.manufacturer || "",
        }));
      } else if (json.data && Array.isArray(json.data)) {
        // Alternative structure: { data: [...] }
        productList = json.data.map((item: any) => ({
          id: item.id,
          name: item.attributes?.name || "Unknown Product",
          image: item.attributes?.product_image || null,
          price: parseFloat(item.attributes?.product_variants?.[0]?.price || "0"),
          rating: 4.0,
          variants: item.attributes?.product_variants || [],
          description: item.attributes?.description || "",
          manufacturer: item.attributes?.manufacturer || "",
        }));
      } else {
        console.warn("Unexpected products response structure:", json);
      }
      
      console.log("Processed products:", productList);
      setProducts(productList);
      setFilteredProducts(productList);
      
      // Initialize loading states for all images
      const initialImageLoadingStates: {[key: string]: boolean} = {};
      productList.forEach(product => {
        if (product.image) {
          initialImageLoadingStates[product.id] = true;
        }
      });
      setImagesLoading(initialImageLoadingStates);
    } catch (err) {
      console.error("Error fetching products:", err);
      setProducts([]);
      setFilteredProducts([]);
    }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      fetchProducts(selectedCategory);
      return;
    }
    setLoading(true);
    setImagesLoading({});
    try {
      const token = await AsyncStorage.getItem("authToken");
      const url = `${server}/product/search?query=${encodeURIComponent(searchQuery)}`;
      console.log("Searching products:", url);
      
      const res = await fetch(url, {
        method: "GET",
        headers: { 
          "Content-Type": "application/json", 
          token: token || "" 
        },
      });
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      
      const json = await res.json();
      console.log("Search API Response:", json);
      
      let productList: Product[] = [];
      if (json.data && Array.isArray(json.data)) {
        productList = json.data.map((item: any) => ({
          id: item.id,
          name: item.attributes?.name || "Unknown Product",
          image: item.attributes?.product_image || null,
          price: parseFloat(item.attributes?.product_variants?.[0]?.price || "0"),
          rating: 4.0,
          variants: item.attributes?.product_variants || [],
          description: item.attributes?.description || "",
          manufacturer: item.attributes?.manufacturer || "",
        }));
      }
      
      setProducts(productList);
      setFilteredProducts(productList);
      
      // Initialize loading states for search result images
      const searchImageLoadingStates: {[key: string]: boolean} = {};
      productList.forEach(product => {
        if (product.image) {
          searchImageLoadingStates[product.id] = true;
        }
      });
      setImagesLoading(searchImageLoadingStates);
    } catch (err) {
      console.error("Error searching products:", err);
    }
    setLoading(false);
  };

  const handleImageLoad = (productId: string) => {
    setImagesLoading(prev => ({
      ...prev,
      [productId]: false
    }));
  };

  const handleImageError = (productId: string) => {
    setImagesLoading(prev => ({
      ...prev,
      [productId]: false
    }));
  };

  const applyFilters = () => {
    let result = [...products];
    const { minPrice, maxPrice, minRating } = filterOptions;
    
    if (minPrice) {
      result = result.filter((p) => p.price >= parseFloat(minPrice));
    }
    if (maxPrice) {
      result = result.filter((p) => p.price <= parseFloat(maxPrice));
    }
    if (minRating > 0) {
      result = result.filter((p) => p.rating >= minRating);
    }
    
    console.log("Applied filters. Results:", result.length);
    setFilteredProducts(result);
  };

  const handleResetFilters = () => {
    setFilterOptions({ minPrice: "", maxPrice: "", minRating: 0 });
    setFilteredProducts(products);
  };

  const handleProductPress = (product: Product) => {
    console.log("Product pressed:", product.id);
    router.push(`/productdetail?id=${product.id}`);
  };

  const renderProductItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productItem}
      onPress={() => handleProductPress(item)}
    >
      <View style={styles.imageContainer}>
        {imagesLoading[item.id] && (
          <View style={styles.imageLoader}>
            <ActivityIndicator size="small" color="green" />
          </View>
        )}
        <Image 
          source={item.image ? { uri: item.image } : placeholderImage} 
          style={[
            styles.productImage,
            imagesLoading[item.id] && styles.hiddenImage
          ]} 
          defaultSource={placeholderImage}
          onLoad={() => handleImageLoad(item.id)}
          onError={() => handleImageError(item.id)}
        />
      </View>
      <View style={styles.productContent}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        {item.manufacturer ? (
          <Text style={styles.manufacturerText} numberOfLines={1}>
            By {item.manufacturer}
          </Text>
        ) : null}
        <Text style={styles.productPrice}>₹{item.price.toFixed(0)}</Text>
        <Text style={styles.productOptions}>
          {item.variants.length} size option{item.variants.length !== 1 ? 's' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderPageIndicator = () => (
    <View style={styles.paginationContainer}>
      {[0, 1, 2].map((idx) => (
        <TouchableOpacity
          key={idx}
          style={[
            styles.paginationDot,
            pageIndex === idx && styles.activePaginationDot,
          ]}
          onPress={() => setPageIndex(idx)}
        />
      ))}
    </View>
  );

  const renderFilterModal = () => (
    <Modal
      animationType="slide"
      transparent
      visible={filterModalVisible}
      onRequestClose={() => setFilterModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Products</Text>
            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
              <FontAwesome name="times" size={20} color="#444" />
            </TouchableOpacity>
          </View>
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Price Range</Text>
            <View style={styles.priceRangeContainer}>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceLabel}>Min:</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="0"
                  keyboardType="numeric"
                  value={filterOptions.minPrice}
                  onChangeText={(text) =>
                    setFilterOptions({ ...filterOptions, minPrice: text })
                  }
                />
              </View>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceLabel}>Max:</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="10000"
                  keyboardType="numeric"
                  value={filterOptions.maxPrice}
                  onChangeText={(text) =>
                    setFilterOptions({ ...filterOptions, maxPrice: text })
                  }
                />
              </View>
            </View>
          </View>
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Minimum Rating</Text>
            <View style={styles.ratingFilterContainer}>
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[
                    styles.ratingButton,
                    filterOptions.minRating === r &&
                      styles.selectedRatingButton,
                  ]}
                  onPress={() =>
                    setFilterOptions({ ...filterOptions, minRating: r })
                  }
                >
                  <Text style={styles.ratingButtonText}>
                    {r === 0 ? "All" : `${r}+`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.filterActions}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={handleResetFilters}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.applyButton}
              onPress={() => {
                applyFilters();
                setFilterModalVisible(false);
              }}
            >
              <Text style={styles.applyButtonText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
      <View style={{ height: 20 }} />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton}>
          <FontAwesome name="chevron-left" size={20} color="#444" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Shop Online</Text>
        <TouchableOpacity style={styles.cartButton}>
          <FontAwesome name="shopping-cart" size={25} color="green" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <FontAwesome
            name="search"
            size={18}
            color="#666"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={handleSearch}>
            <FontAwesome name="arrow-right" size={18} color="#444" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setFilterModalVisible(true)}
        >
          <FontAwesome name="sliders" size={20} color="#444" />
        </TouchableOpacity>
      </View>
      
      {/* Categories Loading */}
      <View style={styles.categoryContainer}>
        {categoriesLoading ? (
          <View style={styles.categoriesLoader}>
            <ActivityIndicator size="small" color="green" />
            <Text style={styles.categoriesLoadingText}>Loading categories...</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryButton,
                  selectedCategory === cat.id && styles.selectedCategory,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === cat.id && styles.selectedCategoryText,
                  ]}
                >
                  {cat.name}
                </Text>
                {selectedCategory === cat.id && (
                  <View style={styles.categoryDot} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
      
      {/* Main Content Loading */}
      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="green" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      ) : (
        <View style={styles.productListContainer}>
          {(filterOptions.minPrice || filterOptions.maxPrice || filterOptions.minRating > 0) && (
            <View style={styles.activeFiltersContainer}>
              <Text style={styles.activeFiltersText}>
                Active filters:
                {filterOptions.minPrice ? ` Min ₹${filterOptions.minPrice}` : ""}
                {filterOptions.maxPrice ? ` Max ₹${filterOptions.maxPrice}` : ""}
                {filterOptions.minRating > 0 ? ` ${filterOptions.minRating}+ stars` : ""}
              </Text>
              <TouchableOpacity onPress={handleResetFilters}>
                <Text style={styles.clearFiltersText}>Clear</Text>
              </TouchableOpacity>
            </View>
          )}
          
          {filteredProducts.length === 0 ? (
            <View style={styles.noResultsContainer}>
              <FontAwesome name="search" size={50} color="#ccc" />
              <Text style={styles.noResultsText}>
                {products.length === 0 ? "No products found in this category" : "No products match your filters"}
              </Text>
              <TouchableOpacity
                style={styles.resetFiltersButton}
                onPress={handleResetFilters}
              >
                <Text style={styles.resetFiltersButtonText}>
                  {products.length === 0 ? "Refresh" : "Reset Filters"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => item.id}
              renderItem={renderProductItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.productsList}
            />
          )}
        </View>
      )}
      
      {renderPageIndicator()}
      {renderFilterModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#f5f5f5" 
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#E6F4EA",
  },
  backButton: { 
    padding: 8 
  },
  headerTitle: { 
    fontSize: 24, 
    fontWeight: "bold", 
    color: "#1b5e20" 
  },
  cartButton: { 
    padding: 8 
  },
  searchBarContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginTop:10,
    marginBottom: 16,
    alignItems: "center",
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#e8f5e9",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#c8e6c9",
  },
  searchIcon: { 
    marginRight: 8 
  },
  searchInput: { 
    flex: 1, 
    fontSize: 16, 
    color: "#333" 
  },
  filterButton: { 
    marginLeft: 12, 
    padding: 8 
  },
  categoryContainer: { 
    marginBottom: 16 
  },
  categoriesLoader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  categoriesLoadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#666",
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 8,
    alignItems: "center",
    position: "relative",
  },
  selectedCategory: {},
  categoryText: { 
    fontSize: 16, 
    color: "#9e9e9e" 
  },
  selectedCategoryText: { 
    fontWeight: "bold", 
    color: "#1b5e20" 
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1b5e20",
    marginTop: 4,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  productListContainer: { 
    flex: 1, 
    paddingHorizontal: 16 
  },
  productsList: {
    paddingBottom: 16,
  },
  productItem: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  imageContainer: {
    position: "relative",
    width: 80,
    height: 80,
    marginRight: 12,
  },
  productImage: { 
    width: 80, 
    height: 80, 
    borderRadius: 8,
  },
  hiddenImage: {
    opacity: 0,
  },
  imageLoader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
  },
  productContent: { 
    flex: 1, 
    justifyContent: "space-between" 
  },
  productName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  manufacturerText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
    fontStyle: "italic",
  },
  ratingWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  ratingContainer: { 
    flexDirection: "row", 
    marginLeft: 4 
  },
  ratingText: { 
    fontSize: 14, 
    color: "#666" 
  },
  productPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1b5e20",
    marginBottom: 4,
  },
  productOptions: { 
    fontSize: 14, 
    color: "#666" 
  },
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ccc",
    marginHorizontal: 4,
  },
  activePaginationDot: {
    backgroundColor: "#1b5e20",
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { 
    fontSize: 20, 
    fontWeight: "bold", 
    color: "#1b5e20" 
  },
  filterSection: { 
    marginBottom: 20 
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#333",
  },
  priceRangeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  priceInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
  },
  priceLabel: { 
    fontSize: 14, 
    marginRight: 8, 
    color: "#666" 
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
  },
  ratingFilterContainer: { 
    flexDirection: "row", 
    flexWrap: "wrap" 
  },
  ratingButton: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  selectedRatingButton: { 
    backgroundColor: "#e8f5e9", 
    borderColor: "#1b5e20" 
  },
  ratingButtonText: { 
    color: "#666", 
    fontSize: 14 
  },
  filterActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  resetButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    width: "48%",
    alignItems: "center",
  },
  resetButtonText: { 
    color: "#666", 
    fontSize: 16 
  },
  applyButton: {
    backgroundColor: "#1b5e20",
    padding: 12,
    borderRadius: 8,
    width: "48%",
    alignItems: "center",
  },
  applyButtonText: { 
    color: "white", 
    fontSize: 16, 
    fontWeight: "bold" 
  },
  activeFiltersContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#e8f5e9",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#1b5e20",
  },
  activeFiltersText: { 
    fontSize: 14, 
    color: "#1b5e20", 
    flex: 1 
  },
  clearFiltersText: { 
    fontSize: 14, 
    color: "#1b5e20", 
    fontWeight: "bold" 
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  noResultsText: {
    fontSize: 16,
    color: "#666",
    marginTop: 16,
    marginBottom: 16,
    textAlign: "center",
  },
  resetFiltersButton: {
    backgroundColor: "#1b5e20",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 20,
  },
  resetFiltersButtonText: { 
    color: "white", 
    fontSize: 14,
    fontWeight: "bold",
  },
});