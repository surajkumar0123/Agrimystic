import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Asset } from "expo-asset";
import server from "@/server";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Type definitions
interface Address {
  name: string;
  address: string;
  district: string;
  state: string;
  pincode: string;
  mobile: string;
}

interface Product {
  product_name: string;
  product_image_url: string;
  variant_size: string;
  quantity: number;
  price: number;
  total_price: number;
}

interface OrderAttributes {
  order_status: string;
  cancelled_at?: string | null;
  placed_at: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  address: Address;
  products: Product[];
}

interface Order {
  id: string;
  attributes: OrderAttributes;
}

const placeholderImg = Asset.fromModule(
  require("../../assets/images/product.jpeg")
).uri;

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH; // Full screen width for snap interval (padding handled by container)

const getSnapOffsets = (orderCount: number): number[] => {
  return Array.from({ length: orderCount }, (_, index) => index * CARD_WIDTH);
};

const OrdersScreen: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const token = (await AsyncStorage.getItem("authToken")) || "";
      const response = await fetch(`${server}/orders`, {
        method: "GET",
        headers: { "Content-Type": "application/json", token },
      });

      if (!response.ok) throw new Error("Failed to fetch orders");

      const responseData: { data: Order[] } = await response.json();
      setOrders(responseData.data);
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Failed to load orders. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = (orderId: string) => {
    Alert.alert("Cancel Order", "Are you sure you want to cancel this order?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes",
        onPress: async () => {
          try {
            const token = (await AsyncStorage.getItem("authToken")) || "";
            const response = await fetch(`${server}/orders/${orderId}/cancel`, {
              method: "PUT",
              headers: { "Content-Type": "application/json", token },
            });

            if (!response.ok) throw new Error("Failed to cancel order");

            Alert.alert(
              "Order Cancelled",
              "Your order has been cancelled successfully."
            );
            fetchOrders();
          } catch (err) {
            Alert.alert(
              "Error",
              "Failed to cancel order. Please try again later."
            );
          }
        },
      },
    ]);
  };

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrderId((prev) => (prev === orderId ? null : orderId));
  };

  const handleScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / CARD_WIDTH);
    const clampedIndex = Math.max(0, Math.min(index, orders.length - 1));
    setCurrentIndex(clampedIndex);
  };

  const handleMomentumScrollEnd = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / CARD_WIDTH);
    const clampedIndex = Math.max(0, Math.min(index, orders.length - 1));
    const targetOffset = clampedIndex * CARD_WIDTH;
    
    // Ensure card is perfectly centered when scrolling finishes
    if (Math.abs(contentOffsetX - targetOffset) > 5) {
      scrollViewRef.current?.scrollTo({
        x: targetOffset,
        animated: true,
      });
      setCurrentIndex(clampedIndex);
    } else {
      setCurrentIndex(clampedIndex);
    }
  };

  const scrollToIndex = (index: number) => {
    if (scrollViewRef.current && index >= 0 && index < orders.length) {
      scrollViewRef.current.scrollTo({
        x: index * CARD_WIDTH,
        animated: true,
      });
      setCurrentIndex(index);
    }
  };

  const canBeCancelled = (order: Order) => {
    return (
      order.attributes.order_status === "placed" &&
      !order.attributes.cancelled_at
    );
  };

  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "placed":
        return "#2E7D32";
      case "cancelled":
        return "#D32F2F";
      default:
        return "#757575";
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "created":
        return "#FFA000";
      case "completed":
        return "#2E7D32";
      case "pending":
        return "#1976D2";
      default:
        return "#757575";
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const isExpanded = expandedOrderId === item.id;
    const firstProduct = item.attributes.products[0];

    return (
      <View style={styles.orderCard}>
        <View style={styles.orderSummary}>
          <Image
            source={{ uri: `${server}${firstProduct.product_image_url}` }}
            style={styles.productImage}
            defaultSource={{ uri: placeholderImg }}
          />
          <View style={styles.orderInfo}>
            <Text style={styles.orderId}>Order #{item.id}</Text>
            <Text style={styles.orderDate}>
              {formatDate(item.attributes.placed_at)}
            </Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: getStatusColor(item.attributes.order_status),
                },
              ]}
            >
              <Text style={styles.statusText}>
                {item.attributes.order_status.toUpperCase()}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.expandButton}
            onPress={() => toggleOrderExpansion(item.id)}
          >
            <Ionicons
              name={isExpanded ? "chevron-up" : "chevron-down"}
              size={24}
              color="#2E7D32"
            />
          </TouchableOpacity>
        </View>

        {isExpanded && (
          <View style={styles.expandedDetails}>
            {/* Payment Details */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Payment Details</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Payment Method</Text>
                <Text style={styles.detailValue}>
                  {item.attributes.payment_method === "cod"
                    ? "Cash on Delivery"
                    : "Online Payment"}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Payment Status</Text>
                <View
                  style={[
                    styles.miniStatusBadge,
                    {
                      backgroundColor: getPaymentStatusColor(
                        item.attributes.payment_status
                      ),
                    },
                  ]}
                >
                  <Text style={styles.miniStatusText}>
                    {item.attributes.payment_status.toUpperCase()}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total Amount</Text>
                <Text style={[styles.detailValue, styles.amountText]}>
                  ₹
                  {parseFloat(item.attributes.total_amount.toString()).toFixed(
                    2
                  )}
                </Text>
              </View>
            </View>

            {/* Shipping Address */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Shipping Address</Text>
              <View style={styles.addressCard}>
                <Text style={styles.addressName}>
                  {item.attributes.address.name}
                </Text>
                <Text style={styles.addressText}>
                  {item.attributes.address.address}
                </Text>
                <Text style={styles.addressText}>
                  {item.attributes.address.district},{" "}
                  {item.attributes.address.state} -{" "}
                  {item.attributes.address.pincode}
                </Text>
                <Text style={styles.addressMobile}>
                  <Ionicons name="call-outline" size={14} color="#2E7D32" />{" "}
                  {item.attributes.address.mobile}
                </Text>
              </View>
            </View>

            {/* Order Items */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Order Items</Text>
              {item.attributes.products.map((product, index) => (
                <View
                  key={`${item.id}-product-${index}`}
                  style={styles.productItem}
                >
                  <Image
                    source={{ uri: `${server}${product.product_image_url}` }}
                    style={styles.productDetailImage}
                    defaultSource={{ uri: placeholderImg }}
                  />
                  <View style={styles.productDetails}>
                    <Text style={styles.productName}>
                      {product.product_name}
                    </Text>
                    <Text style={styles.variantInfo}>
                      Size: {product.variant_size}
                    </Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.quantityText}>
                        Qty: {product.quantity}
                      </Text>
                      <Text style={styles.priceText}>
                        ₹{parseFloat(product.price.toString()).toFixed(2)} x{" "}
                        {product.quantity}
                      </Text>
                    </View>
                    <Text style={styles.totalPrice}>
                      ₹{parseFloat(product.total_price.toString()).toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
              <View style={styles.orderTotal}>
                <Text style={styles.orderTotalLabel}>Order Total</Text>
                <Text style={styles.orderTotalValue}>
                  ₹
                  {parseFloat(item.attributes.total_amount.toString()).toFixed(
                    2
                  )}
                </Text>
              </View>
            </View>

            {/* Order Timeline */}
            <View style={styles.detailsSection}>
              <Text style={styles.sectionTitle}>Order Timeline</Text>
              <View style={styles.timelineContainer}>
                <View style={styles.timelineItem}>
                  <View
                    style={[styles.timelineDot, { backgroundColor: "#2E7D32" }]}
                  />
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>Order Placed</Text>
                    <Text style={styles.timelineDate}>
                      {formatDate(item.attributes.placed_at)}
                    </Text>
                  </View>
                </View>

                {item.attributes.cancelled_at && (
                  <View style={styles.timelineItem}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: "#D32F2F" },
                      ]}
                    />
                    <View style={styles.timelineContent}>
                      <Text style={styles.timelineTitle}>Order Cancelled</Text>
                      <Text style={styles.timelineDate}>
                        {formatDate(item.attributes.cancelled_at)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.cancelButton,
            !canBeCancelled(item) && styles.disabledCancelButton,
          ]}
          disabled={!canBeCancelled(item)}
          onPress={() => handleCancelOrder(item.id)}
        >
          <Text
            style={[
              styles.cancelButtonText,
              !canBeCancelled(item) && styles.disabledCancelButtonText,
            ]}
          >
            Cancel Order
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#D32F2F" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchOrders}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (orders.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={64} color="#2E7D32" />
          <Text style={styles.emptyText}>
            You haven't placed any orders yet
          </Text>
          <TouchableOpacity style={styles.shopButton}>
            <Text style={styles.shopButtonText}>Start Shopping</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>My Orders</Text>
      
      {/* Horizontal ScrollView for Orders */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        scrollEventThrottle={16}
        contentContainerStyle={styles.horizontalScrollContainer}
        snapToOffsets={getSnapOffsets(orders.length)}
        snapToAlignment="center"
        decelerationRate="fast"
      >
        {orders.map((order) => (
          <View key={order.id} style={styles.cardWrapper}>
            {renderOrderItem({ item: order })}
          </View>
        ))}
      </ScrollView>

      {/* Pagination Dots */}
      {orders.length > 1 && (
        <View style={styles.paginationContainer}>
          {orders.map((_, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.paginationDot,
                currentIndex === index && styles.paginationDotActive,
              ]}
              onPress={() => scrollToIndex(index)}
            />
          ))}
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    width: "100%",
  },
  header: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2E7D32",
    marginVertical: 12,
    textAlign: "center",
  },
  horizontalScrollContainer: {
    paddingBottom: 16,
  },
  cardWrapper: {
    width: SCREEN_WIDTH,
    paddingHorizontal: 8,
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 5,
    borderLeftColor: "#2E7D32",
    width: "80%",
    maxWidth: "100%",
    overflow: "hidden",
  },
  orderSummary: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    flexShrink: 1,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#E8F5E9",
  },
  orderInfo: {
    flex: 1,
    marginLeft: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#212121",
  },
  orderDate: {
    fontSize: 14,
    color: "#757575",
    marginTop: 2,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 4,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  expandButton: {
    padding: 4,
  },
  cancelButton: {
    backgroundColor: "#FFEBEE",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignSelf: "flex-end",
    marginTop: 12,
  },
  cancelButtonText: {
    color: "#D32F2F",
    fontWeight: "bold",
    fontSize: 14,
  },
  disabledCancelButton: {
    backgroundColor: "#E0E0E0",
  },
  disabledCancelButtonText: {
    color: "#9E9E9E",
  },
  expandedDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    width: "100%",
  },
  detailsSection: {
    marginBottom: 12,
    width: "100%",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
    paddingHorizontal: 0,
  },
  detailLabel: {
    fontSize: 14,
    color: "#757575",
  },
  detailValue: {
    fontSize: 14,
    color: "#212121",
    fontWeight: "500",
  },
  amountText: {
    color: "#2E7D32",
    fontWeight: "bold",
  },
  addressCard: {
    backgroundColor: "#F5F5F5",
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#2E7D32",
  },
  addressName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#212121",
    marginBottom: 2,
  },
  addressText: {
    fontSize: 14,
    color: "#424242",
    marginBottom: 2,
  },
  addressMobile: {
    fontSize: 14,
    color: "#424242",
    marginTop: 2,
  },
  productItem: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    padding: 8,
    marginBottom: 6,
    backgroundColor: "#FAFAFA",
  },
  productDetailImage: {
    width: 60,
    height: 60,
    borderRadius: 6,
    backgroundColor: "#E8F5E9",
  },
  productDetails: {
    flex: 1,
    marginLeft: 8,
  },
  productName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#212121",
  },
  variantInfo: {
    fontSize: 13,
    color: "#757575",
    marginTop: 2,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  quantityText: {
    fontSize: 13,
    color: "#616161",
  },
  priceText: {
    fontSize: 13,
    color: "#616161",
  },
  totalPrice: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#2E7D32",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  orderTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    paddingHorizontal: 0,
  },
  orderTotalLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#212121",
  },
  orderTotalValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2E7D32",
  },
  miniStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  miniStatusText: {
    color: "#FFFFFF",
    fontSize: 12,
  },
  timelineContainer: {
    marginTop: 6,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 8,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 2,
    marginRight: 8,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#212121",
  },
  timelineDate: {
    fontSize: 12,
    color: "#757575",
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#2E7D32",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    padding: 24,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: "#D32F2F",
    textAlign: "center",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#2E7D32",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    padding: 24,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 18,
    color: "#212121",
    textAlign: "center",
    marginBottom: 24,
  },
  shopButton: {
    backgroundColor: "#2E7D32",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  shopButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 16,
  },
  // Pagination Dots Styles
  paginationContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 4,
  },
  paginationDotActive: {
    width: 24,
    backgroundColor: "#2E7D32",
  },
});

export default OrdersScreen;
