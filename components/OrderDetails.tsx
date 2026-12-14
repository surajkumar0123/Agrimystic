import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Image } from "react-native";
import { orderData } from "../sampledata/orderdetials"; // Import JSON data
import server from "@/server";
type OrderDetailsProps = {
  orderId: string;
};

const OrderDetails: React.FC<OrderDetailsProps> = ({ orderId }) => {
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        // const response = await fetch(`${server}/orders/${orderId}`);
        // if (!response.ok) throw new Error("API request failed");

        // const data = await response.json();
        // setOrder(data);
        //remove the localorder data from try catch block
        const localOrder = orderData.find((order) => order._id === orderId);
        setOrder(localOrder || null);
      } catch (error) {
        console.error("Failed to fetch order details, using local DB", error);
        const localOrder = orderData.find((order) => order._id === orderId);
        setOrder(localOrder || null);
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId]);

  if (loading) return <ActivityIndicator size="large" color="green" />;
  if (!order) return <Text style={styles.error}>Order not found</Text>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>View Order Details</Text>
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Order Date</Text>
        <Text style={styles.infoText}>{order.orderDate}</Text>
        <Text style={styles.infoTitle}>Order No #</Text>
        <Text style={styles.infoText}>{order.orderNumber}</Text>
        <Text style={styles.infoTitle}>Order Total</Text>
        <Text style={styles.infoText}>{order.orderTotal}</Text>
      </View>
      <Text style={styles.title}>Payment Information</Text>
      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Billing Address</Text>
        <Text style={styles.infoText}>{order.billingAddress.name}</Text>
        <Text style={styles.infoText}>{order.billingAddress.street}</Text>
        <Text style={styles.infoText}>
          {order.billingAddress.city}, {order.billingAddress.state}{" "}
          {order.billingAddress.pincode}
        </Text>
      </View>

      <Text style={styles.title}>Purchase Details</Text>
      {order.items.map((item: any) => (
        <View key={item.productId} style={styles.itemBox}>
        <Image source={{ uri: item.image }} style={styles.image} />
        <View style={{ flex: 1 }}>
          <Text style={styles.productName}>{item.name}</Text>
          <Text style={styles.infoText}>Sold By: {item.seller}</Text>
          <Text style={styles.infoText}>Qty: {item.quantity}</Text>
        </View>
      </View>
      ))}

      <View style={styles.totalBox}>
        <Text style={styles.totalText}>Order Total:</Text>
        <Text style={styles.price}>{order.orderTotal}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginRight: 50,
    marginLeft: -20,
    margin: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  infoBox: {
    backgroundColor: "rgba(0, 150, 136, 0.1)", // Light teal background
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#009688", // Slightly darker border
  },
  infoText: {
    fontSize: 15,
    fontWeight: "500",
    color: "#004d40", // Deep teal color for text
    marginBottom: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#00796B", // Brighter teal
    marginBottom: 5,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  label: {
    fontWeight: "bold",
    fontSize: 14,
  },
  value: {
    fontSize: 14,
    color: "#333",
  },
  itemBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 150, 136, 0.1)", // Light transparent teal
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#009688", // Teal border
  },
  productName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#004d40", // Dark teal
    marginBottom: 3,
  },
  image: {
    width: 50,
    height: 50,
    borderRadius: 5,
    marginRight: 12,
    backgroundColor: "#eee",
  },
  seller: {
    fontSize: 14,
    color: "#666",
  },
  quantity: {
    fontSize: 14,
    color: "#666",
  },
  totalBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#e0f7e9",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#b2dfdb",
  },
  totalText: {
    fontSize: 16,
    fontWeight: "bold",
  },
  price: {
    fontSize: 18,
    fontWeight: "bold",
    color: "green",
  },
  error: {
    color: "red",
    textAlign: "center",
    fontSize: 16,
  },
});
export default OrderDetails;
