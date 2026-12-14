import React, { useEffect, useState } from "react";
import { 
  View, Text, Image, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, Alert
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
// Adjust import based on your project structure
import server from "@/server";
// Define Cart Item Type
interface CartProductAttributes {
  product_id: number;
  product_variant_id: number;
  product_category: string;
  product_image: string;
  product_name: string;
  product_code: string;
  product_manufacturer: string;
  product_dosage: string;
  product_features: string;
  product_variant_size: string;
  product_variant_price: string;
  product_variant_quantity: number;
  product_variant_carted_quantity: number;
  product_variant_carted_price: string;
  created_at: string;
  updated_at: string;
}

interface CartProduct {
  id: string;
  type: string;
  attributes: CartProductAttributes;
}

interface CartResponse {
  data: CartProduct[];
  meta: {
    cart_total_price: string;
  };
}
const Cart: React.FC = () => {
  const [cartProducts, setCartProducts] = useState<CartProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingItems, setLoadingItems] = useState<Record<string, boolean>>({});
  const [totalPrice, setTotalPrice] = useState<string>("0");
  const router = useRouter();
  useEffect(() => {
    fetchCartProducts();
  }, []);
  const fetchCartProducts = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("authToken") || "";
      const response = await fetch(`${server}/cart/get_cart_products`, {
        "method":"GET",
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });
      const responseData: CartResponse = await response.json();
      setCartProducts(responseData.data || []);
      setTotalPrice(responseData.meta?.cart_total_price || "0");
     
    } catch (error) {
      console.error("Error fetching cart products:", error);
    } finally {
      setLoading(false);
    }
  };

  // Function to handle product removal from cart
  const handleRemove = async (productVariantId: number) => {
    try {
        const token = await AsyncStorage.getItem("authToken") || "";
         await fetch(`${server}/cart/remove_from_cart?product_variant_id=${productVariantId}&quantity=1`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token,
          },
        });
        fetchCartProducts();
    } catch (error) {
      console.error("Error removing product:", error);
      Alert.alert("Error", "Failed to remove product from cart. Please try again.");
    }
  };

  // Function to navigate to product detail page for buying
  const handleBuyNow = (productId: number) => {
    router.push(`/productdetail?id=${productId}`);
  };

  // Loading indicator for entire screen
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2B6747" />
        <Text style={styles.loadingText}>Loading your cart...</Text>
      </View>
    );
  }

  // Empty cart state
  if (cartProducts.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Your cart is empty</Text>
        <TouchableOpacity 
          style={styles.shopButton}
          onPress={() => router.push("/shop")}
        >
          <Text style={styles.shopButtonText}>Shop Now</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Cart</Text>      
      <FlatList
        data={cartProducts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const product = item.attributes;
          const isItemLoading = loadingItems[product.product_variant_id] || false;
          
          return (
            <View style={styles.card}>
              {/* Product Image */}
              <View style={styles.imageContainer}>
                <Image 
                  source={{ uri: product.product_image}} 
                  style={styles.image}
                  resizeMode="cover"
                />
              </View>
              
              {/* Product Details */}
              <View style={styles.details}>
                <Text style={styles.productName}>{product.product_name}</Text>
                <Text style={styles.variantInfo}>
                  {product.product_variant_size} | {product.product_manufacturer}
                </Text>
                <Text style={styles.quantity}>
                  Quantity: {product.product_variant_carted_quantity}
                </Text>
                <Text style={styles.price}>₹{product.product_variant_carted_price}</Text>
                
                {/* Action Buttons */}
                <View style={styles.buttonRow}>
                  <TouchableOpacity 
                    style={styles.buyNowButton}
                    onPress={() => handleBuyNow(product.product_id)}
                    disabled={isItemLoading}
                  >
                    <Text style={styles.buttonText}>Buy Now</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.removeButton}
                    onPress={() => handleRemove(product.product_variant_id)}
                    disabled={isItemLoading}
                  >
                    {isItemLoading ? (
                      <ActivityIndicator size="small" color="#dc3545" />
                    ) : (
                      <Text style={styles.removeButtonText}>Remove</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
        ListFooterComponent={() => (
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total:</Text>
            <Text style={styles.totalAmount}>₹{totalPrice}</Text>
          </View>
        )}
      />
      
      {/* Checkout Button */}
      <TouchableOpacity 
        style={styles.checkoutButton}
      >
        <Text style={styles.checkoutText}>Proceed to Checkout</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 10,
    color: "#2B6747",
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  emptyText: {
    fontSize: 18,
    color: "#666",
    marginBottom: 20,
  },
  shopButton: {
    backgroundColor: "#2B6747",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  shopButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  header: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 20,
    color: "#2B6747",
    textAlign: "center",
  },
  fallbackNotice: {
    backgroundColor: "rgba(255, 193, 7, 0.15)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#FFC107",
  },
  fallbackText: {
    color: "#856404",
    fontSize: 14,
    textAlign: "center",
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  imageContainer: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "#F2F2F2",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  details: {
    flex: 1,
    marginLeft: 15,
    justifyContent: "space-between",
  },
  productName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginBottom: 4,
  },
  variantInfo: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  quantity: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    marginInlineStart:-50
  },
  buyNowButton: {
    backgroundColor: "rgba(43, 103, 71, 0.15)",
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 6,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#2B6747",
  },
  removeButton: {
    backgroundColor: "rgba(220, 53, 69, 0.15)",
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#dc3545",
    minWidth: 80,
    alignItems: "center",
  },
  buttonText: {
    color: "#2B6747",
    fontWeight: "600",
    fontSize: 14,
  },
  removeButtonText: {
    color: "#dc3545",
    fontWeight: "600",
    fontSize: 14,
  },
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    marginTop: 10,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "700",
    color: "#2B6747",
  },
  checkoutButton: {
    backgroundColor: "#2B6747",
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
    marginBottom: 10,
  },
  checkoutText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});

export default Cart;