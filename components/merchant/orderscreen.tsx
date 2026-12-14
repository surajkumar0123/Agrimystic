import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
  FlatList,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

interface OrderItem {
  id: string;
  productName: string;
  productImage: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
  totalPrice: number;
  category: string;
}

interface ShippingAddress {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}

interface PaymentDetails {
  method: 'Cash on Delivery' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking';
  status: 'Pending' | 'Completed' | 'Failed' | 'Refunded';
  transactionId?: string;
  paidAmount: number;
}

interface Order {
  id: string;
  orderNumber: string;
  farmerName: string;
  farmerPhone: string;
  farmerImage: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharges: number;
  tax: number;
  totalAmount: number;
  orderDate: string;
  expectedDelivery: string;
  status: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  shippingAddress: ShippingAddress;
  paymentDetails: PaymentDetails;
  specialInstructions?: string;
}

// Sample orders data
const sampleOrders: Order[] = [
  {
    id: '1',
    orderNumber: 'ORD-2024-001',
    farmerName: 'Rajesh Kumar',
    farmerPhone: '+919876543210',
    farmerImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
    items: [
      {
        id: 'item1',
        productName: 'Organic Rice Seeds',
        productImage: 'https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=100&h=100&fit=crop',
        quantity: 50,
        unit: 'kg',
        pricePerUnit: 85,
        totalPrice: 4250,
        category: 'Seeds'
      },
      {
        id: 'item2',
        productName: 'Bio Fertilizer',
        productImage: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=100&h=100&fit=crop',
        quantity: 20,
        unit: 'bags',
        pricePerUnit: 350,
        totalPrice: 7000,
        category: 'Fertilizer'
      },
      {
        id: 'item3',
        productName: 'Drip Irrigation Kit',
        productImage: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=100&h=100&fit=crop',
        quantity: 1,
        unit: 'set',
        pricePerUnit: 15000,
        totalPrice: 15000,
        category: 'Equipment'
      }
    ],
    subtotal: 26250,
    deliveryCharges: 500,
    tax: 1312.5,
    totalAmount: 28062.5,
    orderDate: '2024-08-15',
    expectedDelivery: '2024-08-22',
    status: 'Processing',
    shippingAddress: {
      name: 'Rajesh Kumar',
      phone: '+919876543210',
      addressLine1: 'Plot No. 45, Village Rampur',
      addressLine2: 'Near Government School',
      city: 'Ludhiana',
      state: 'Punjab',
      pincode: '141008',
      landmark: 'Opposite Gurudwara'
    },
    paymentDetails: {
      method: 'UPI',
      status: 'Completed',
      transactionId: 'UPI2024081512345',
      paidAmount: 28062.5
    },
    specialInstructions: 'Please deliver between 9 AM to 6 PM. Call before delivery.'
  },
  {
    id: '2',
    orderNumber: 'ORD-2024-002',
    farmerName: 'Sunita Patil',
    farmerPhone: '+919988776655',
    farmerImage: 'https://images.unsplash.com/photo-1494790108755-2616b612b647?w=100&h=100&fit=crop&crop=face',
    items: [
      {
        id: 'item4',
        productName: 'Tomato Seeds (Hybrid)',
        productImage: 'https://images.unsplash.com/photo-1592841200221-a6898f307baa?w=100&h=100&fit=crop',
        quantity: 5,
        unit: 'packets',
        pricePerUnit: 120,
        totalPrice: 600,
        category: 'Seeds'
      },
      {
        id: 'item5',
        productName: 'Pesticide Spray',
        productImage: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=100&h=100&fit=crop',
        quantity: 3,
        unit: 'bottles',
        pricePerUnit: 450,
        totalPrice: 1350,
        category: 'Pesticides'
      }
    ],
    subtotal: 1950,
    deliveryCharges: 150,
    tax: 97.5,
    totalAmount: 2197.5,
    orderDate: '2024-08-16',
    expectedDelivery: '2024-08-20',
    status: 'Confirmed',
    shippingAddress: {
      name: 'Sunita Patil',
      phone: '+919988776655',
      addressLine1: 'Farm House, Shivaji Nagar',
      city: 'Nashik',
      state: 'Maharashtra',
      pincode: '422009'
    },
    paymentDetails: {
      method: 'Cash on Delivery',
      status: 'Pending',
      paidAmount: 0
    }
  },
  {
    id: '3',
    orderNumber: 'ORD-2024-003',
    farmerName: 'Kailash Singh',
    farmerPhone: '+918235492018',
    farmerImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    items: [
      {
        id: 'item6',
        productName: 'Wheat Seeds (Premium)',
        productImage: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=100&h=100&fit=crop',
        quantity: 100,
        unit: 'kg',
        pricePerUnit: 45,
        totalPrice: 4500,
        category: 'Seeds'
      },
      {
        id: 'item7',
        productName: 'Organic Manure',
        productImage: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=100&h=100&fit=crop',
        quantity: 50,
        unit: 'bags',
        pricePerUnit: 180,
        totalPrice: 9000,
        category: 'Manure'
      }
    ],
    subtotal: 13500,
    deliveryCharges: 300,
    tax: 675,
    totalAmount: 14475,
    orderDate: '2024-08-14',
    expectedDelivery: '2024-08-19',
    status: 'Shipped',
    shippingAddress: {
      name: 'Kailash Singh',
      phone: '+918235492018',
      addressLine1: 'Village Khejra, Tehsil Chomu',
      city: 'Jaipur',
      state: 'Rajasthan',
      pincode: '303704',
      landmark: 'Near Water Tank'
    },
    paymentDetails: {
      method: 'Net Banking',
      status: 'Completed',
      transactionId: 'NB2024081498765',
      paidAmount: 14475
    },
    specialInstructions: 'Handle with care. Fragile items included.'
  }
];

const FarmerOrdersScreen: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>(sampleOrders);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');

  const getStatusColor = (status: Order['status']) => {
    const colors = {
      'Pending': '#FFC107',
      'Confirmed': '#2196F3',
      'Processing': '#FF9800',
      'Shipped': '#9C27B0',
      'Delivered': '#4CAF50',
      'Cancelled': '#F44336'
    };
    return colors[status];
  };

  const getPaymentStatusColor = (status: PaymentDetails['status']) => {
    const colors = {
      'Pending': '#FFC107',
      'Completed': '#4CAF50',
      'Failed': '#F44336',
      'Refunded': '#757575'
    };
    return colors[status];
  };

  const filteredOrders = statusFilter === 'All' 
    ? orders 
    : orders.filter(order => order.status === statusFilter);

  const updateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    setOrders(orders.map(order => 
      order.id === orderId ? { ...order, status: newStatus } : order
    ));
    Alert.alert('Success', 'Order status updated successfully');
  };

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString()}`;
  };

  const OrderCard = ({ order }: { order: Order }) => (
    <View style={styles.orderCard}>
      {/* Header */}
      <View style={styles.orderHeader}>
        <View style={styles.farmerInfo}>
          <Image source={{ uri: order.farmerImage }} style={styles.farmerImage} />
          <View style={styles.farmerDetails}>
            <Text style={styles.farmerName}>{order.farmerName}</Text>
            <Text style={styles.orderNumber}>{order.orderNumber}</Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
          <Text style={styles.statusText}>{order.status}</Text>
        </View>
      </View>

      {/* Date Info */}
      <View style={styles.dateInfo}>
        <View style={styles.dateItem}>
          <Text style={styles.dateLabel}>Order Date</Text>
          <Text style={styles.dateValue}>{new Date(order.orderDate).toLocaleDateString()}</Text>
        </View>
        <View style={styles.dateItem}>
          <Text style={styles.dateLabel}>Expected Delivery</Text>
          <Text style={styles.dateValue}>{new Date(order.expectedDelivery).toLocaleDateString()}</Text>
        </View>
      </View>

      {/* Items Preview */}
      <View style={styles.itemsSection}>
        <Text style={styles.itemsHeader}>Items ({order.items.length})</Text>
        {order.items.slice(0, 2).map(item => (
          <View key={item.id} style={styles.itemRow}>
            <Image source={{ uri: item.productImage }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <Text style={styles.itemName}>{item.productName}</Text>
              <Text style={styles.itemQuantity}>{item.quantity} {item.unit} × {formatCurrency(item.pricePerUnit)}</Text>
            </View>
            <Text style={styles.itemPrice}>{formatCurrency(item.totalPrice)}</Text>
          </View>
        ))}
        {order.items.length > 2 && (
          <Text style={styles.moreItems}>+{order.items.length - 2} more items</Text>
        )}
      </View>

      {/* Footer */}
      <View style={styles.orderFooter}>
        <View style={styles.totalSection}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalAmount}>{formatCurrency(order.totalAmount)}</Text>
        </View>
        <View style={styles.footerActions}>
          <View style={[styles.paymentBadge, { backgroundColor: getPaymentStatusColor(order.paymentDetails.status) }]}>
            <Text style={styles.paymentText}>{order.paymentDetails.status}</Text>
          </View>
          <TouchableOpacity 
            style={styles.detailsButton}
            onPress={() => {
              setSelectedOrder(order);
              setIsDetailModalOpen(true);
            }}
          >
            <Text style={styles.detailsButtonText}>View Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const StatusFilterButton = ({ status }: { status: string }) => {
    const isActive = statusFilter === status;
    const count = status === 'All' ? orders.length : orders.filter(o => o.status === status).length;
    
    return (
      <TouchableOpacity
        style={[styles.filterButton, isActive && styles.activeFilterButton]}
        onPress={() => setStatusFilter(status)}
      >
        <Text style={[styles.filterButtonText, isActive && styles.activeFilterButtonText]}>
          {status} ({count})
        </Text>
      </TouchableOpacity>
    );
  };

  const renderOrderItem = ({ item }: { item: OrderItem }) => (
    <View style={styles.modalItemRow}>
      <Image source={{ uri: item.productImage }} style={styles.modalItemImage} />
      <View style={styles.modalItemDetails}>
        <Text style={styles.modalItemName}>{item.productName}</Text>
        <Text style={styles.modalItemCategory}>{item.category}</Text>
        <Text style={styles.modalItemQuantity}>
          {item.quantity} {item.unit} × {formatCurrency(item.pricePerUnit)} = {formatCurrency(item.totalPrice)}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📦 Farmer Orders</Text>
        <Text style={styles.headerSubtitle}>Manage and track farmer orders</Text>
      </View>

      {/* Orders List */}
      <View style={styles.ordersContainer}>
        <Text style={styles.ordersCount}>
          Showing {filteredOrders.length} of {orders.length} orders
        </Text>
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <OrderCard order={item} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.ordersList}
          ListEmptyComponent={() => (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📦</Text>
              <Text style={styles.emptyStateText}>No orders found for the selected filter</Text>
            </View>
          )}
        />
      </View>

      {/* Order Detail Modal */}
      <Modal
        visible={isDetailModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        {selectedOrder && (
          <SafeAreaView style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                onPress={() => setIsDetailModalOpen(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Order Details</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.modalContent}>
              {/* Order Information */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Order Information</Text>
                <View style={styles.modalInfoGrid}>
                  <View style={styles.modalInfoItem}>
                    <Text style={styles.modalInfoLabel}>Order Number</Text>
                    <Text style={styles.modalInfoValue}>{selectedOrder.orderNumber}</Text>
                  </View>
                  <View style={styles.modalInfoItem}>
                    <Text style={styles.modalInfoLabel}>Order Date</Text>
                    <Text style={styles.modalInfoValue}>{new Date(selectedOrder.orderDate).toLocaleDateString()}</Text>
                  </View>
                  <View style={styles.modalInfoItem}>
                    <Text style={styles.modalInfoLabel}>Expected Delivery</Text>
                    <Text style={styles.modalInfoValue}>{new Date(selectedOrder.expectedDelivery).toLocaleDateString()}</Text>
                  </View>
                  <View style={styles.modalInfoItem}>
                    <Text style={styles.modalInfoLabel}>Status</Text>
                    <View style={[styles.modalStatusBadge, { backgroundColor: getStatusColor(selectedOrder.status) }]}>
                      <Text style={styles.modalStatusText}>{selectedOrder.status}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Farmer Details */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Farmer Details</Text>
                <View style={styles.farmerDetailCard}>
                  <Image source={{ uri: selectedOrder.farmerImage }} style={styles.modalFarmerImage} />
                  <View style={styles.modalFarmerInfo}>
                    <Text style={styles.modalFarmerName}>{selectedOrder.farmerName}</Text>
                    <Text style={styles.modalFarmerPhone}>{selectedOrder.farmerPhone}</Text>
                  </View>
                </View>
              </View>

              {/* Items */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Order Items</Text>
                <FlatList
                  data={selectedOrder.items}
                  keyExtractor={(item) => item.id}
                  renderItem={renderOrderItem}
                  scrollEnabled={false}
                />
              </View>

              {/* Shipping Address */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Shipping Address</Text>
                <View style={styles.addressCard}>
                  <Text style={styles.addressName}>{selectedOrder.shippingAddress.name}</Text>
                  <Text style={styles.addressPhone}>{selectedOrder.shippingAddress.phone}</Text>
                  <Text style={styles.addressLine}>{selectedOrder.shippingAddress.addressLine1}</Text>
                  {selectedOrder.shippingAddress.addressLine2 && (
                    <Text style={styles.addressLine}>{selectedOrder.shippingAddress.addressLine2}</Text>
                  )}
                  <Text style={styles.addressLine}>
                    {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                  </Text>
                  {selectedOrder.shippingAddress.landmark && (
                    <Text style={styles.addressLandmark}>Landmark: {selectedOrder.shippingAddress.landmark}</Text>
                  )}
                </View>
              </View>

              {/* Payment Details */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Payment Details</Text>
                <View style={styles.paymentCard}>
                  <View style={styles.paymentRow}>
                    <Text style={styles.paymentLabel}>Method:</Text>
                    <Text style={styles.paymentValue}>{selectedOrder.paymentDetails.method}</Text>
                  </View>
                  <View style={styles.paymentRow}>
                    <Text style={styles.paymentLabel}>Status:</Text>
                    <View style={[styles.paymentStatusBadge, { backgroundColor: getPaymentStatusColor(selectedOrder.paymentDetails.status) }]}>
                      <Text style={styles.paymentStatusText}>{selectedOrder.paymentDetails.status}</Text>
                    </View>
                  </View>
                  {selectedOrder.paymentDetails.transactionId && (
                    <View style={styles.paymentRow}>
                      <Text style={styles.paymentLabel}>Transaction ID:</Text>
                      <Text style={styles.paymentValue}>{selectedOrder.paymentDetails.transactionId}</Text>
                    </View>
                  )}
                </View>
              </View>

              {/* Order Summary */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Order Summary</Text>
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Subtotal:</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(selectedOrder.subtotal)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery Charges:</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(selectedOrder.deliveryCharges)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Tax:</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(selectedOrder.tax)}</Text>
                  </View>
                  <View style={[styles.summaryRow, styles.totalRow]}>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalValue}>{formatCurrency(selectedOrder.totalAmount)}</Text>
                  </View>
                </View>
              </View>

              {/* Special Instructions */}
              {selectedOrder.specialInstructions && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Special Instructions</Text>
                  <View style={styles.instructionsCard}>
                    <Text style={styles.instructionsText}>{selectedOrder.specialInstructions}</Text>
                  </View>
                </View>
              )}

              {/* Status Update Actions */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Update Status</Text>
                <View style={styles.statusActions}>
                  {['Confirmed', 'Processing', 'Shipped', 'Delivered'].map(status => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.statusActionButton,
                        { backgroundColor: getStatusColor(status as Order['status']) }
                      ]}
                      onPress={() => {
                        updateOrderStatus(selectedOrder.id, status as Order['status']);
                        setIsDetailModalOpen(false);
                      }}
                    >
                      <Text style={styles.statusActionText}>{status}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={{ height: 50 }} />
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fdf8',
  },
  header: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E8F5E8',
    marginTop: 4,
  },
  filtersContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filtersContent: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  activeFilterButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: 'white',
  },
  ordersContainer: {
    flex: 1,
    padding: 16,
  },
  ordersCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  ordersList: {
    paddingBottom: 20,
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  farmerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  farmerImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  farmerDetails: {
    flex: 1,
  },
  farmerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  orderNumber: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
  },
  dateInfo: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  dateItem: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: '#666',
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginTop: 2,
  },
  itemsSection: {
    marginBottom: 12,
  },
  itemsHeader: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    padding: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 6,
    marginRight: 12,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#333',
  },
  itemQuantity: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  moreItems: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  totalSection: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: '#666',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 2,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  paymentText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '500',
  },
  detailsButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  detailsButtonText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
  },

  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fdf8',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  closeButton: {
    padding: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
  },
  modalSection: {
    marginTop: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 12,
  },
  modalInfoGrid: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  modalInfoItem: {
    marginBottom: 12,
  },
  modalInfoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  modalInfoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  modalStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  modalStatusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  farmerDetailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  modalFarmerImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  modalFarmerInfo: {
    flex: 1,
  },
  modalFarmerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  modalFarmerPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  modalItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  modalItemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 16,
  },
  modalItemDetails: {
    flex: 1,
  },
  modalItemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  modalItemCategory: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  modalItemQuantity: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
    marginTop: 4,
  },
  addressCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  addressName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  addressPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  addressLine: {
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  addressLandmark: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic',
  },
  paymentCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentLabel: {
    fontSize: 14,
    color: '#666',
  },
  paymentValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  paymentStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  paymentStatusText: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  summaryCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 8,
    marginTop: 8,
  },
  totalValue: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  instructionsCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
  },
  instructionsText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  statusActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusActionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
  },
  statusActionText: {
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default FarmerOrdersScreen;