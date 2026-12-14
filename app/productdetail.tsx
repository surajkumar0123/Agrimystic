import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Dimensions,
  Alert,
  Modal,
  Animated,
} from "react-native";

import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AntDesign, Feather, Ionicons } from "@expo/vector-icons";
import server from "@/server";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
const { width } = Dimensions.get("window");
import { WebView } from "react-native-webview";
import { Linking } from "react-native";

const placeholderImage = require("../assets/images/product.jpeg");
// 1) Define your navigation params
type RootStackParamList = {
  Home: undefined;
  Cart: undefined;
  ProductDetail: { id: string };
};
const getRazorpayHTML = (options: any) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment</title>
</head>
<body>
  <div id="loading">Preparing payment gateway...</div>
  
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    // Simplified initialization
    document.addEventListener('DOMContentLoaded', () => {
      const options = ${JSON.stringify(options)};
      options.handler = function(response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          success: true,
          response: response
        }));
      };
      
      options.modal = {
        ondismiss: function() {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            success: false,
            error: "Payment cancelled"
          }));
        }
      };
      
      const rzp = new Razorpay(options);
      
      rzp.on('payment.failed', function(response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          success: false,
          error: response.error
        }));
      });
      
      setTimeout(() => rzp.open(), 300);
    });
  </script>
</body>
</html>
`;

// 2) Extract route & nav prop types
type ProductDetailRouteProp = RouteProp<RootStackParamList, "ProductDetail">;
type ProductDetailNavProp = NativeStackNavigationProp<
  RootStackParamList,
  "ProductDetail"
>;

// 3) Model your API response
interface Variant {
  id: number;
  size: string;
  price: string; // comes back as a string
  quantity: number;
  total_price: string;
}

interface Attributes {
  name: string;
  product_image: string;
  images?: string[];
  product_variants?: Variant[];
  manufacturer: string;
  category: string;
  code: string;
  description?: string;
  features?: string;
  dosage?: string;
  total_price?: string;
  options?: number;
}

interface Product {
  id: string;
  attributes: Attributes;
}

// Address interface
interface AddressAttributes {
  name: string;
  mobile: number;
  address: string;
  pincode: string;
  state: string;
  district: string;
  address_type: string;
  default_address: boolean;
}

interface Address {
  id: string;
  type: string;
  attributes: AddressAttributes;
}

export default function ProductDetailScreen() {
  const route = useRoute<ProductDetailRouteProp>();
  const navigation = useNavigation<ProductDetailNavProp>();
  const { id } = route.params;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [variantIndex, setVariantIndex] = useState<number>(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showAddress, setShowAddress] = useState(false);
  const [paymentmethod, setpaymentmethod] = useState("online");
  const [showpaymentmethod, setshowpaymentmethod] = useState(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showWebView, setShowWebView] = useState(false);
  const [webviewHTML, setWebviewHTML] = useState("");
  const [currentOrderId, setCurrentOrderId] = useState("");

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState<boolean>(false);
  const router = useRouter();

  useEffect(() => {
    async function fetchProduct() {
      try {
        setLoading(true);
        const token = await AsyncStorage.getItem("authToken");
        const res = await fetch(`${server}/products/${id}`, {
          method: "GET",
          headers: { "Content-Type": "application/json", token: token || "" },
        });
        if (!res.ok) throw new Error("Network response was not ok");
        const json = await res.json();
        setProduct(json.data as Product);
      } catch (e) {
        console.error(e);
        setError("Could not load product");
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [id]);
  // Animation for success checkmark
  const checkmarkScale = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (showSuccessModal) {
      Animated.spring(checkmarkScale, {
        toValue: 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }).start();
    } else {
      checkmarkScale.setValue(0);
    }
  }, [showSuccessModal]);
  const fetchAddresses = async () => {
    try {
      setLoadingAddresses(true);
      const token = await AsyncStorage.getItem("authToken");
      const res = await fetch(`${server}/addresses`, {
        method: "GET",
        headers: { "Content-Type": "application/json", token: token || "" },
      });
      if (!res.ok) throw new Error("Failed to fetch addresses");
      const json = await res.json();
      setAddresses(json.data);

      // Set default address as selected
      const defaultAddress = json.data.find(
        (addr: Address) => addr.attributes.default_address
      );
      if (defaultAddress) {
        setSelectedAddressId(defaultAddress.id);
      } else if (json.data.length > 0) {
        setSelectedAddressId(json.data[0].id);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Could not load addresses");
    } finally {
      setLoadingAddresses(false);
    }
  };
  const handleBuyNow = () => {
    setShowAddress(true);
    fetchAddresses();
  };
  const handleWebViewMessage = async (event: any) => {
    try {
      const parsedData = JSON.parse(event.nativeEvent.data);
      console.log("Received from WebView:", parsedData);

      // Handle debug messages without closing WebView
      if (parsedData.type === "debug") {
        if (parsedData.isError) {
          console.error("RAZORPAY DEBUG ERROR:", parsedData.message);
        } else {
          console.log("RAZORPAY DEBUG:", parsedData.message);
        }
        return; // Don't close WebView for debug messages
      }

      // For non-debug messages, close the WebView and handle payment result
      setShowWebView(false);

      if (!parsedData.success) {
        console.warn("🛑 Payment failed or cancelled:", parsedData.error);
        Alert.alert(
          "Payment Not Completed",
          typeof parsedData.error === "object"
            ? JSON.stringify(parsedData.error)
            : parsedData.error || "Payment was not completed"
        );
        return;
      }

      // Continue with your existing payment verification code...
      const response = parsedData.response;
      if (
        !response ||
        !response.razorpay_payment_id ||
        !response.razorpay_order_id ||
        !response.razorpay_signature
      ) {
        console.error("❌ Invalid payment response:", response);
        Alert.alert("Error", "Received invalid payment data from gateway.");
        return;
      }

      try {
        const token = await AsyncStorage.getItem("authToken");
        console.log("payment details are ",response,"currentorder id is",currentOrderId);
        const verifyRes = await fetch(
          `${server}/orders/${currentOrderId}/payment_verification`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              token: token || "",
            },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            }),
          }
        );

        const verifyData = await verifyRes.json();
        console.log("✅ Verification response:", verifyData);
        
        if (verifyData.success) {
          setShowSuccessModal(true);
        } else {
          // Handle errors array format
          if (verifyData.errors && Array.isArray(verifyData.errors)) {
            const errorMessages: string[] = [];
            verifyData.errors.forEach((errorObj: any) => {
              if (errorObj.message) {
                errorMessages.push(errorObj.message);
              }
            });
            Alert.alert(
              "Payment Failed",
              errorMessages[0] || "Your payment could not be verified."
            );
          } else {
            Alert.alert(
              "Payment Failed",
              verifyData.message || "Your payment could not be verified."
            );
          }
        }
      } catch (err) {
        console.error("❌ Verification error:", err);
        Alert.alert("Verification Error", "Payment verification failed.");
      }
    } catch (e) {
      console.error("❌ Error processing WebView message:", e);
      Alert.alert(
        "Error",
        "There was an error processing the payment response."
      );
      setShowWebView(false);
    }
  };

  const handlePayMethod = async () => {
    if (!selectedAddressId) {
      Alert.alert("Error", "Please select an address");
      return;
    }
    setShowAddress(false);
    setshowpaymentmethod(true);
  };
  const handlepayment = async (order_id: string) => {
    console.log("🔰 handlepayment started for order_id:", order_id);

    if (!product) {
      console.error("❌ Product not available");
      Alert.alert("Error", "Product information not available");
      return;
    }

    try {
      const token = await AsyncStorage.getItem("authToken");
      const phoneno = await AsyncStorage.getItem("phoneno");
      const name = await AsyncStorage.getItem("name");

      console.log("🔐 Retrieved token:", token);
      console.log("📞 Phone:", phoneno, "👤 Name:", name);

      // Step 1: Get Razorpay API key
      const keyResponse = await fetch(`${server}/order/razorpay_api_key`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          token: token || "",
        },
      });

      if (!keyResponse.ok) {
        const errorData = await keyResponse.json();
        // Handle errors array format
        if (errorData.errors && Array.isArray(errorData.errors)) {
          const errorMessages: string[] = [];
          errorData.errors.forEach((errorObj: any) => {
            if (errorObj.message) {
              errorMessages.push(errorObj.message);
            }
          });
          Alert.alert("Error", errorMessages[0] || "Failed to fetch Razorpay API key");
          return;
        }
        throw new Error(errorData.message || "Failed to fetch Razorpay API key");
      }

      const keyData = await keyResponse.json();
      let rkey = keyData.key;

      if (!rkey) {
        console.warn(
          "⚠️ No Razorpay key received from backend. Using test key."
        );
        rkey = "rzp_test_6MReVnFYeQVBTW";
      }

      console.log("Using Razorpay key:", rkey);

      // Step 2: Process payment for this order
      const processResponse = await fetch(
        `${server}/orders/${order_id}/process_payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: token || "",
          },
        }
      );

      if (!processResponse.ok) {
        const errorData = await processResponse.json();
        // Handle errors array format
        if (errorData.errors && Array.isArray(errorData.errors)) {
          const errorMessages: string[] = [];
          errorData.errors.forEach((errorObj: any) => {
            if (errorObj.message) {
              errorMessages.push(errorObj.message);
            }
          });
          Alert.alert("Error", errorMessages[0] || "Failed to process payment");
          return;
        }
        Alert.alert("Error", errorData.message || "Failed to process payment");
        return;
      }

      const paymentData = await processResponse.json();
      const order = paymentData.order;

      console.log("Razorpay order details:", order);

      if (!order || !order.id) {
        throw new Error("Invalid order information received from server");
      }

      // Step 3: Set up Razorpay options with complete details
      const options = {
        key: rkey,
        amount: order.amount.toString(),
        currency: order.currency || "INR",
        name: "Agrimystic",
        description: `Payment for order #${order_id}`,
        order_id: order.id,
        prefill: {
          name: name || "Customer",
          email: "customer@example.com",
          contact: phoneno || "",
        },
        notes: {
          order_id: order_id,
          product_id: product.id,
        },
        theme: { color: "#2F855A" },
      };

      console.log("Final Razorpay options:", options);

      // Step 4: Generate the HTML for WebView
      const html = getRazorpayHTML(options);
      setWebviewHTML(html);
      setCurrentOrderId(order_id);
      setShowWebView(true);
    } catch (error: any) {
      console.error("❌ Payment initialization error:", error);
      Alert.alert(
        "Payment Error",
        error.message || "Could not initialize payment. Please try again."
      );
    }
  };

  const placeorder = async () => {
    if (!product) {
      Alert.alert("Error", "Product information not available");
      return;
    }

    try {
      const token = await AsyncStorage.getItem("authToken");
      const res = await fetch(`${server}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token || "",
        },
        // Note: body should not be inside headers
        body: JSON.stringify({
          product_variant_id: product.id,
          quantity: qty,
          address_id: selectedAddressId,
          payment_method: paymentmethod,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Handle errors array format: {"errors": [{"message": "Address not found."}]}
        if (data.errors && Array.isArray(data.errors)) {
          const errorMessages: string[] = [];
          data.errors.forEach((errorObj: any) => {
            if (errorObj.message) {
              errorMessages.push(errorObj.message);
            } else {
              // Handle other error formats if needed
              Object.entries(errorObj).forEach(([field, message]) => {
                if (Array.isArray(message)) {
                  message.forEach((msg: string) => {
                    errorMessages.push(msg);
                  });
                } else {
                  errorMessages.push(message as string);
                }
              });
            }
          });
          Alert.alert(
            "Error",
            errorMessages[0] || "Failed to place order"
          );
        } else {
          Alert.alert(
            "Error",
            data.message || "Failed to place order"
          );
        }
        return;
      }

      if (data.order_id) {
        if (paymentmethod === "cod") {
          setshowpaymentmethod(false);
          setShowSuccessModal(true);
          return;
        }
        setshowpaymentmethod(false);
        handlepayment(data.order_id);
      } else {
        Alert.alert("Error", "Order ID not received");
      }
    } catch (error: any) {
      console.error("Order placement failed:", error);
      Alert.alert(
        "Error",
        error.message || "Failed to place your order. Please try again."
      );
    }
  };
  const addtocart = async () => {
    if (!product) {
      Alert.alert("Error", "Product information not available");
      return;
    }

    try {
      const token = await AsyncStorage.getItem("authToken");
      
      if (!token) {
        Alert.alert("Error", "Authentication required. Please login again.");
        return;
      }

      // Get the variant ID - use the selected variant's ID
      const variantId = product.attributes.product_variants?.[variantIndex]?.id;
      if (!variantId) {
        Alert.alert("Error", "Product variant not available");
        return;
      }
       console.log(token,'token adding to cart');
      console.log("Adding to cart - Token:", token ? "Present" : "Missing");
      console.log("Adding to cart - Variant ID:", variantId);
      console.log("Adding to cart - Quantity:", qty);

      const res = await fetch(
        `${server}/cart/add_to_cart?product_variant_id=${variantId}&quantity=${qty}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            token: token,
          },
        }
      );
      
      console.log("Response status:", res.status);
      console.log("Response ok:", res.ok);
      
      // Check content type before parsing
      const contentType = res.headers.get("content-type");
      console.log("Content-Type:", contentType);
      
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        console.log("Response data:", data);
        
        if (res.ok) {
          Alert.alert("Success", "Product added to cart");
        } else {
          Alert.alert("Error", data.message || "Failed to add product to cart");
        }
      } else {
        // Handle non-JSON response (like HTML error pages)
        const text = await res.text();
        console.log("Non-JSON response:", text.substring(0, 200));
        Alert.alert("Error", `Server error (${res.status}). Please try again.`);
      }
    } catch (error: any) {
      console.log("Error adding to cart:", error);
      Alert.alert("Error", error.message || "Error adding to cart. Please try again.");
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2F855A" />
        <Text style={styles.loadingText}>Loading product…</Text>
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || "Product not found"}</Text>
        <TouchableOpacity
          style={styles.backHome}
          onPress={() => router.replace("/")}
        >
          <Text style={{ color: "white" }}>Go Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { attributes } = product;
  const images = attributes.images?.length
    ? attributes.images
    : [attributes.product_image];

  // parse string price to number for display
  const displayPrice = attributes.product_variants
    ? parseFloat(attributes.product_variants[variantIndex].price)
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <AntDesign name="left" size={24} color="#2F855A" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.replace("/profile")}>
          <Feather name="shopping-cart" size={24} color="#2F855A" />
        </TouchableOpacity>
      </View>

      {/* Image Carousel */}
      <View style={styles.imageWrapper}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / width);
            setActiveImage(idx);
          }}
        >
          {images.map((uri, i) => (
            <Image 
              key={i} 
              source={uri ? { uri } : placeholderImage} 
              style={styles.productImage}
              defaultSource={placeholderImage}
              onError={(e) => {
                console.log("Image load error:", e.nativeEvent.error);
              }}
            />
          ))}
        </ScrollView>
        <TouchableOpacity
          style={styles.favoriteBtn}
          onPress={() => {
            setIsFavorited(!isFavorited);
            addtocart();
          }}
        >
          <Ionicons
            name={isFavorited ? "heart" : "heart-outline"}
            size={22}
            color={isFavorited ? "#2F855A" : "#2F855A"}
          />
        </TouchableOpacity>
        <View style={styles.dots}>
          {images.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                activeImage === i && { backgroundColor: "#2F855A" },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Details */}
      <ScrollView style={styles.details}>
        <Text style={styles.title}>{attributes.name}</Text>

        {/* Price & Qty */}
        <View style={styles.row}>
          <View>
            <Text style={styles.price}>₹{displayPrice}</Text>
            <Text style={styles.subtitle}>Inclusive of all taxes</Text>
          </View>
          <View style={styles.qtyBox}>
            <TouchableOpacity onPress={() => qty > 1 && setQty(qty - 1)}>
              <AntDesign name="minus" size={16} color="white" />
            </TouchableOpacity>
            <Text style={styles.qty}>{qty}</Text>
            <TouchableOpacity onPress={() => setQty(qty + 1)}>
              <AntDesign name="plus" size={16} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Variants */}
        {attributes.product_variants?.length ? (
          <>
            <Text style={styles.subtitle}>Sizes</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {attributes.product_variants.map((v, idx) => (
                <TouchableOpacity
                  key={v.id}
                  style={[
                    styles.variantBtn,
                    variantIndex === idx && styles.variantBtnActive,
                  ]}
                  onPress={() => setVariantIndex(idx)}
                >
                  <Text style={styles.variantText}>{v.size}</Text>
                  <Text style={styles.variantPrice}>
                    ₹{parseFloat(v.price)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : null}

        {/* Info Grid */}
        <View style={styles.infoGrid}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Brand:</Text>
            <Text>{attributes.manufacturer}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Category:</Text>
            <Text>{attributes.category}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Code:</Text>
            <Text>{attributes.code}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Shelf Life:</Text>
            <Text>180 Days</Text>
          </View>
        </View>

        {/* Descriptions */}
        {attributes.description && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.sectionText}>{attributes.description}</Text>
          </View>
        )}
        {attributes.features && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Features</Text>
            <Text style={styles.sectionText}>{attributes.features}</Text>
          </View>
        )}
        {attributes.dosage && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.sectionTitle}>Dosage</Text>
            <Text style={styles.sectionText}>{attributes.dosage}</Text>
          </View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
      <TouchableOpacity style={styles.buyBtn} onPress={handleBuyNow}>
        <Text style={styles.buyText}>Buy Now</Text>
      </TouchableOpacity>

      {/* Address Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showAddress}
        onRequestClose={() => setShowAddress(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.addressModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Delivery Address</Text>
              <TouchableOpacity onPress={() => setShowAddress(false)}>
                <AntDesign name="close" size={22} color="#2F855A" />
              </TouchableOpacity>
            </View>

            {loadingAddresses ? (
              <View style={styles.addressLoading}>
                <ActivityIndicator size="large" color="#2F855A" />
                <Text style={styles.loadingText}>Loading addresses...</Text>
              </View>
            ) : addresses.length === 0 ? (
              <View style={styles.noAddressContainer}>
                <Text style={styles.noAddressText}>No addresses found</Text>
                <TouchableOpacity
                  style={styles.profileBtn}
                  onPress={() => {
                    setShowAddress(false);
                    router.replace("/profile");
                  }}
                >
                  <Text style={styles.profileBtnText}>
                    Go to Profile to Add Address
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={styles.addressList}>
                {addresses.map((address) => (
                  <TouchableOpacity
                    key={address.id}
                    style={[
                      styles.addressCard,
                      selectedAddressId === address.id && styles.selectedCard,
                    ]}
                    onPress={() => setSelectedAddressId(address.id)}
                  >
                    <View style={styles.radioContainer}>
                      <View
                        style={[
                          styles.radioOuter,
                          selectedAddressId === address.id &&
                            styles.radioOuterSelected,
                        ]}
                      >
                        {selectedAddressId === address.id && (
                          <View style={styles.radioInner} />
                        )}
                      </View>
                    </View>

                    <View style={styles.addressDetails}>
                      <View style={styles.addressHeader}>
                        <Text style={styles.addressName}>
                          {address.attributes.name}
                        </Text>
                        <View style={styles.addressTypeBadge}>
                          <Text style={styles.addressTypeText}>
                            {address.attributes.address_type}
                          </Text>
                        </View>
                        {address.attributes.default_address && (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultText}>Default</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.addressText}>
                        {address.attributes.address}
                      </Text>
                      <Text style={styles.addressText}>
                        {address.attributes.district},{" "}
                        {address.attributes.state} -{" "}
                        {address.attributes.pincode}
                      </Text>
                      <Text style={styles.mobile}>
                        Mobile: {address.attributes.mobile}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={[
                styles.payNowBtn,
                !selectedAddressId && styles.disabledButton,
              ]}
              disabled={!selectedAddressId || addresses.length === 0}
              onPress={handlePayMethod}
            >
              <Text style={styles.payNowText}>Choose Payment Method</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        animationType="slide"
        transparent={true}
        visible={showpaymentmethod}
        onRequestClose={() => setshowpaymentmethod(false)}
        // Remove the inline style here, it doesn't work on Modal component
      >
        {/* Add this container view */}
        <View style={styles.modalOverlay}>
          {/* Add this inner container for the modal content */}
          <View style={styles.addressModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Payment Method</Text>
              <TouchableOpacity onPress={() => setshowpaymentmethod(false)}>
                <AntDesign name="close" size={22} color="#2F855A" />
              </TouchableOpacity>
            </View>
            <View style={styles.paymentMethodContainer}>
              <TouchableOpacity
                style={[
                  styles.radioOption,
                  paymentmethod === "online" && styles.selectedOption,
                ]}
                onPress={() => setpaymentmethod("online")}
              >
                <View style={styles.radioCircle}>
                  {paymentmethod === "online" && (
                    <View style={styles.selectedRb} />
                  )}
                </View>
                <Text style={styles.radioText}>Online Payment</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.radioOption,
                  paymentmethod === "cod" && styles.selectedOption,
                ]}
                onPress={() => setpaymentmethod("cod")}
              >
                <View style={styles.radioCircle}>
                  {paymentmethod === "cod" && (
                    <View style={styles.selectedRb} />
                  )}
                </View>
                <Text style={styles.radioText}>Cash on Delivery</Text>
              </TouchableOpacity>
            </View>

            {/* Add a confirmation button */}
            <TouchableOpacity style={styles.payNowBtn} onPress={placeorder}>
              <Text style={styles.payNowText}>Place Order</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* Success Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showSuccessModal}
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <View style={styles.successIconContainer}>
              <Animated.View
                style={[
                  styles.checkmarkCircle,
                  { transform: [{ scale: checkmarkScale }] },
                ]}
              >
                <Ionicons name="checkmark-circle" size={60} color="white" />
              </Animated.View>
            </View>

            <Text style={styles.successTitle}>Order Placed!</Text>
            <Text style={styles.successMessage}>
              Your order has been successfully placed.
            </Text>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => {
                setShowSuccessModal(false);
                // Navigate back to home or order history
                router.replace("/");
              }}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={showWebView}
        animationType="slide"
        transparent={false}
        onRequestClose={() => {
          setShowWebView(false);
          Alert.alert("Payment Cancelled", "You closed the payment window");
        }}
      >
        <SafeAreaView style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            <WebView
              originWhitelist={["*"]}
              source={{ html: webviewHTML }}
              onMessage={handleWebViewMessage}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              javaScriptEnabledAndroid={true}
              scalesPageToFit={true}
              mixedContentMode="always"
              allowFileAccess={true}
              allowUniversalAccessFromFileURLs={true}
              startInLoadingState={true}
              renderLoading={() => (
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <ActivityIndicator size="large" color="#2F855A" />
                  <Text style={{ marginTop: 10 }}>
                    Loading payment gateway...
                  </Text>
                </View>
              )}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error("WebView error: ", nativeEvent);
                Alert.alert(
                  "WebView Error",
                  `Error loading: ${nativeEvent.description || "Unknown error"}`
                );
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.error("WebView HTTP error: ", nativeEvent);
              }}
              onLoadEnd={() => {
                console.log("WebView loaded completely");
              }}
              onLoadStart={() => {
                console.log("WebView loading started");
              }}
              onShouldStartLoadWithRequest={(request) => {
                console.log("Loading URL: ", request.url);
                // Allow navigating to payment gateway URLs
                const url = request.url;
                if (
                  url.startsWith("http://") ||
                  url.startsWith("https://") ||
                  url.startsWith("about:blank")
                ) {
                  return true;
                }
                // For other schemes (e.g., tel:, mailto:), open in external app
                try {
                  Linking.openURL(url);
                } catch (error) {
                  console.error("Failed to open URL: ", error);
                }
                return false;
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7FAFC" },
  topBar: {
    marginTop: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    backgroundColor: "white",
    borderBottomColor: "#E2E8F0",
    borderBottomWidth: 1,
  },
  paymentMethodContainer: {
    padding: 16,
  },
  imageWrapper: { backgroundColor: "white" },
  productImage: { width, height: width * 0.85, resizeMode: "contain" },
  favoriteBtn: {
    position: "absolute",
    bottom: 12,
    left: 12,
    backgroundColor: "white",
    padding: 8,
    borderRadius: 24,
    elevation: 3,
  },
  dots: {
    position: "absolute",
    bottom: 12,
    right: width / 2 - 30,
    flexDirection: "row",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#CBD5E0",
    marginHorizontal: 3,
  },
  details: { flex: 1, padding: 12 },
  title: { fontSize: 20, fontWeight: "600", color: "#2F855A" },
  rating: { flexDirection: "row", marginTop: 4 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  price: { fontSize: 24, fontWeight: "700", color: "#2F855A" },
  subtitle: { fontSize: 12, color: "#718096" },
  qtyBox: {
    flexDirection: "row",
    backgroundColor: "#2F855A",
    borderRadius: 4,
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  qty: { color: "white", marginHorizontal: 12 },
  variantBtn: {
    padding: 8,
    borderWidth: 1,
    borderColor: "#CBD5E0",
    borderRadius: 6,
    marginRight: 8,
    backgroundColor: "#EDF2F7",
  },
  variantBtnActive: {
    borderColor: "#D69E2E",
    backgroundColor: "white",
  },
  variantText: { textAlign: "center", fontSize: 12 },
  variantPrice: { textAlign: "center", fontSize: 12, color: "#2F855A" },
  infoGrid: {
    marginTop: 16,
    backgroundColor: "white",
    borderRadius: 6,
    padding: 12,
    elevation: 1,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4,
  },
  label: { color: "#4A5568", fontWeight: "500" },
  sectionTitle: { fontWeight: "600", marginBottom: 4 },
  sectionText: { fontSize: 14, color: "#4A5568" },
  buyBtn: {
    backgroundColor: "#2F855A",
    paddingVertical: 16,
    alignItems: "center",
  },
  buyText: { color: "white", fontSize: 16, fontWeight: "600" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 8, color: "#4A5568" },
  errorText: { color: "#E53E3E", fontSize: 16 },
  backHome: {
    marginTop: 12,
    backgroundColor: "#2F855A",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  addressModal: {
    backgroundColor: "white",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#2F855A",
  },
  addressList: {
    padding: 16,
    maxHeight: 400,
  },
  addressCard: {
    flexDirection: "row",
    backgroundColor: "#F7FAFC",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#CBD5E0",
  },
  selectedCard: {
    borderColor: "#2F855A",
    borderWidth: 2,
    backgroundColor: "#f0fff4",
  },
  radioContainer: {
    justifyContent: "center",
    marginRight: 12,
  },
  radioOuter: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#CBD5E0",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: "#2F855A",
  },
  radioInner: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: "#2F855A",
  },
  addressDetails: {
    flex: 1,
  },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    flexWrap: "wrap",
  },
  addressName: {
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 8,
  },
  addressTypeBadge: {
    backgroundColor: "#e6fffa",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginRight: 8,
  },
  addressTypeText: {
    color: "#2F855A",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  defaultBadge: {
    backgroundColor: "#2F855A",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  defaultText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  addressText: {
    fontSize: 14,
    color: "#4a5568",
    marginBottom: 4,
  },
  mobile: {
    fontSize: 14,
    color: "#4a5568",
    marginTop: 4,
  },
  payNowBtn: {
    backgroundColor: "#2F855A",
    padding: 16,
    margin: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  payNowText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  disabledButton: {
    backgroundColor: "#CBD5E0",
  },
  addressLoading: {
    padding: 40,
    alignItems: "center",
  },
  noAddressContainer: {
    padding: 40,
    alignItems: "center",
  },
  noAddressText: {
    color: "#718096",
    fontSize: 16,
    marginBottom: 16,
  },
  profileBtn: {
    backgroundColor: "#2F855A",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  profileBtnText: {
    color: "white",
    fontWeight: "600",
  },
  radioOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 8,
  },
  selectedOption: {
    backgroundColor: "#E2E8F0",
  },
  radioCircle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#2F855A", // Green border
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  selectedRb: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#2F855A", // Green fill
  },
  radioText: {
    fontSize: 16,
  },
  selectedText: {
    marginTop: 20,
    fontSize: 16,
  },
  successModal: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  successIconContainer: {
    backgroundColor: "#2F855A",
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  checkmarkCircle: {
    justifyContent: "center",
    alignItems: "center",
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2F855A",
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 16,
    color: "#4A5568",
    textAlign: "center",
    marginBottom: 20,
  },
  closeButton: {
    backgroundColor: "#2F855A",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    width: "100%",
  },
  closeButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
    textAlign: "center",
  },
});
