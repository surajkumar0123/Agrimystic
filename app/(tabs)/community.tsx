import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  SafeAreaView,
  StatusBar,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  Modal,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";
import Toast from "react-native-toast-message";

// Components
import CropCard from "../components/CropCard";
import CropDetailsModal from "../components/CropDetailsModal";
import CreateCropModal from "../components/CreateCropModal";
import EditCropModal from "../components/EditCropModal";

// Types
import {
  FarmerCrop,
  FarmerCropName,
  FarmerCropNamesResponse,
  OwnedFarmerCropsResponse,
  extractCropsFromResponse,
} from "@/types/cropTypes";

const { width, height } = Dimensions.get("window");

// Type for trader query
type TraderQuery = {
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
};

// Sample data for trader queries
const sampleTraderQueries: TraderQuery[] = [
  {
    id: "1",
    traderName: "Rajesh Kumar",
    traderPhone: "+91 9876543210",
    traderCompany: "Green Fields Traders",
    cropName: "Wheat",
    cropType: "Organic",
    quantity: "500 kg",
    price: "₹2,500/quintal",
    message: "I'm interested in purchasing your organic wheat. Can we discuss the quality and delivery terms?",
    status: "pending",
    createdAt: "2024-01-15T10:30:00Z",
  },
  {
    id: "2",
    traderName: "Priya Sharma",
    traderPhone: "+91 9876543211",
    cropName: "Rice",
    cropType: "Basmati",
    quantity: "1000 kg",
    price: "₹3,500/quintal",
    message: "Looking for premium quality Basmati rice. Are you able to supply in bulk quantities?",
    status: "pending",
    createdAt: "2024-01-14T14:20:00Z",
  },
  {
    id: "3",
    traderName: "Amit Patel",
    traderPhone: "+91 9876543212",
    traderCompany: "Agro Export Pvt Ltd",
    cropName: "Corn",
    cropType: "Hybrid",
    quantity: "2000 kg",
    price: "₹1,800/quintal",
    message: "We need hybrid corn for export purposes. Please share more details about your crop quality and certifications.",
    status: "accepted",
    createdAt: "2024-01-13T09:15:00Z",
  },
  {
    id: "4",
    traderName: "Sneha Reddy",
    traderPhone: "+91 9876543213",
    cropName: "Cotton",
    cropType: "BT Cotton",
    quantity: "5000 kg",
    price: "₹6,500/quintal",
    message: "Interested in purchasing BT Cotton. Can you provide samples for quality check?",
    status: "pending",
    createdAt: "2024-01-12T16:45:00Z",
  },
  {
    id: "5",
    traderName: "Vikram Singh",
    traderPhone: "+91 9876543214",
    traderCompany: "Harvest Traders",
    cropName: "Soybean",
    cropType: "Non-GMO",
    quantity: "1500 kg",
    price: "₹4,200/quintal",
    message: "Looking for non-GMO soybean for organic food processing. Please confirm availability.",
    status: "pending",
    createdAt: "2024-01-11T11:30:00Z",
  },
];

const FarmerCropsScreen: React.FC = () => {
  const [activeSection, setActiveSection] = useState<"queries" | "myCrops">("queries");
  
  // Trader queries data
  const [traderQueries, setTraderQueries] = useState<TraderQuery[]>(sampleTraderQueries);
  
  // Crop names for modals
  const [cropNames, setCropNames] = useState<FarmerCropName[]>([]);
  const [cropNamesLoading, setCropNamesLoading] = useState(false);
  
  // My crops data
  const [myCrops, setMyCrops] = useState<FarmerCrop[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<FarmerCrop | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState(false);
  const [myCropsLoading, setMyCropsLoading] = useState(false);
  const [showCropDetails, setShowCropDetails] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Edit crop modal states
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingCrop, setEditingCrop] = useState<FarmerCrop | null>(null);

  // Delete confirmation modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [queryToDelete, setQueryToDelete] = useState<TraderQuery | null>(null);

  // Show toast notification
  const showToast = (type: 'success' | 'error' | 'info', text1: string, text2?: string) => {
    Toast.show({
      type,
      text1,
      text2,
      position: 'top',
      visibilityTime: 4000,
      topOffset: Platform.OS === 'ios' ? 60 : 40,
    });
  };

  // Fetch crop names for modals
  const fetchCropNames = async () => {
    setCropNamesLoading(true);
    const token = (await AsyncStorage.getItem("authToken")) ?? "";
    try {
      const res = await fetch(`${server}/farmer_crop_names`, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const json: FarmerCropNamesResponse = await res.json();
      const cropNamesData = json.farmer_crop_names?.data || [];
      setCropNames(cropNamesData);
    } catch (e) {
      console.error("Failed to fetch crop names:", e);
      showToast('error', 'Error', 'Failed to load crop types');
      setCropNames([]);
    } finally {
      setCropNamesLoading(false);
    }
  };

  // Fetch trader queries (currently using sample data, will be replaced with API call)
  const fetchTraderQueries = async () => {
    // TODO: Replace with actual API call when available
    // const token = (await AsyncStorage.getItem("authToken")) ?? "";
    // try {
    //   const res = await fetch(`${server}/trader_queries`, {
    //     headers: {
    //       "Content-Type": "application/json",
    //       token,
    //     },
    //   });
    //   if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    //   const json = await res.json();
    //   setTraderQueries(json.data || []);
    // } catch (e) {
    //   console.error("Failed to fetch trader queries:", e);
    //   showToast('error', 'Error', 'Failed to load trader queries');
    // }
    
    // Using sample data for now
    setTraderQueries(sampleTraderQueries);
  };

  // Fetch my crops (owned crops)
  const fetchMyCrops = async () => {
    setMyCropsLoading(true);
    const token = (await AsyncStorage.getItem("authToken")) ?? "";
    try {
      const res = await fetch(`${server}/farmer_crops/owned`, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (!res.ok) {
        if (res.status === 401) {
          showToast('error', 'Session Expired', 'Please login again');
          return;
        }
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json: OwnedFarmerCropsResponse = await res.json();
      console.log("My Crops Response:", JSON.stringify(json, null, 2));
      
      // Use helper function to extract data
      const myCropsData = extractCropsFromResponse(json);
      setMyCrops(myCropsData);
    } catch (e) {
      console.error("Failed to fetch my crops:", e);
      showToast('error', 'Error', 'Failed to load your crops');
      setMyCrops([]);
    } finally {
      setMyCropsLoading(false);
    }
  };

  // Handle trader query delete confirmation
  const handleQueryDeleteClick = (query: TraderQuery) => {
    setQueryToDelete(query);
    setShowDeleteModal(true);
  };

  // Confirm and delete query
  const confirmDeleteQuery = () => {
    if (queryToDelete) {
      setTraderQueries(prev => prev.filter(query => query.id !== queryToDelete.id));
      showToast('success', 'Query Deleted', 'Trader query has been removed');
      setShowDeleteModal(false);
      setQueryToDelete(null);
    }
  };

  // Cancel delete
  const cancelDeleteQuery = () => {
    setShowDeleteModal(false);
    setQueryToDelete(null);
  };

  // Edit crop functions
  const openEditForm = (crop: FarmerCrop) => {
    setEditingCrop(crop);
    setShowEditForm(true);
  };

  const closeEditForm = () => {
    setShowEditForm(false);
    setEditingCrop(null);
  };

  const handleCropUpdated = () => {
    closeEditForm();
    showToast('success', 'Success', 'Crop updated successfully!');
    
    // Refresh my crops section
    if (activeSection === "myCrops") {
      fetchMyCrops();
    }
  };

  // Initial load - Fetch crop names and trader queries
  useEffect(() => {
    fetchCropNames();
    if (activeSection === "queries") {
      fetchTraderQueries();
    }
  }, []);

  // Load data when section changes
  useEffect(() => {
    if (activeSection === "queries") {
      fetchTraderQueries();
    } else if (activeSection === "myCrops") {
      fetchMyCrops();
    }
  }, [activeSection]);

  const openCropDetails = (crop: FarmerCrop) => {
    console.log("Opening crop details:", JSON.stringify(crop, null, 2));
    
    if (!crop || !crop.attributes) {
      console.error("Invalid crop data:", crop);
      showToast('error', 'Error', 'Invalid crop data');
      return;
    }
    
    setSelectedCrop(crop);
    setShowCropDetails(true);
  };

  const closeCropDetails = () => {
    setShowCropDetails(false);
    setSelectedCrop(null);
  };

  const openCreateForm = () => {
    setShowCreateForm(true);
  };

  const closeCreateForm = () => {
    setShowCreateForm(false);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (activeSection === "queries") {
        await fetchTraderQueries();
      } else if (activeSection === "myCrops") {
        await fetchMyCrops();
      }
      // showToast('success', 'Refreshed', 'Data updated successfully');
    } catch (error) {
      console.error("Refresh failed:", error);
      showToast('error', 'Refresh Failed', 'Failed to refresh data');
    } finally {
      setRefreshing(false);
    }
  }, [activeSection]);

  const handleCropCreated = () => {
    closeCreateForm();
    showToast('success', 'Success', 'Crop created successfully!');
    
    // Refresh my crops section
    if (activeSection === "myCrops") {
      fetchMyCrops();
    }
  };

  const handleCropDeleted = () => {
    showToast('success', 'Success', 'Crop deleted successfully!');
    fetchMyCrops();
  };

  const renderLoadingIndicator = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#2B6747" />
      <Text style={styles.loadingText}>Loading...</Text>
    </View>
  );

  const renderEmptyState = (message: string) => (
    <View style={styles.emptyContainer}>
      <Icon name="inbox" size={hp(8)} color="#90CBA4" />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderTraderQueryCard = (query: TraderQuery) => {
    return (
      <View key={query.id} style={styles.queryCard}>
        <View style={styles.queryHeader}>
          <View style={styles.traderInfo}>
            <View style={styles.traderIcon}>
              <Icon name="person" size={hp(3)} color="#2B6747" />
            </View>
            <View style={styles.traderDetails}>
              <Text style={styles.traderName}>{query.traderName}</Text>
              {query.traderCompany && (
                <Text style={styles.traderCompany}>{query.traderCompany}</Text>
              )}
              <Text style={styles.traderPhone}>{query.traderPhone}</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleQueryDeleteClick(query)}
          >
            <Icon name="delete" size={hp(2.5)} color="#FF6B6B" />
          </TouchableOpacity>
        </View>

        <View style={styles.queryContent}>
          <View style={styles.cropInfoRow}>
            <Icon name="local-florist" size={hp(2)} color="#2B6747" />
            <Text style={styles.cropInfo}>
              {query.cropName} - {query.cropType}
            </Text>
          </View>

          <View style={styles.queryDetails}>
            <View style={styles.detailRow}>
              <Icon name="inventory" size={hp(2)} color="#90CBA4" />
              <Text style={styles.detailText}>Quantity: {query.quantity}</Text>
            </View>
            <View style={styles.detailRow}>
              <Icon name="attach-money" size={hp(2)} color="#90CBA4" />
              <Text style={styles.detailText}>Price: {query.price}</Text>
            </View>
            <View style={styles.detailRow}>
              <Icon name="calendar-today" size={hp(2)} color="#90CBA4" />
              <Text style={styles.detailText}>{formatDate(query.createdAt)}</Text>
            </View>
          </View>

          <View style={styles.messageContainer}>
            <Text style={styles.messageLabel}>Message:</Text>
            <Text style={styles.messageText}>{query.message}</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderQueriesSection = () => (
    <ScrollView
      style={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2B6747"]}
          tintColor="#2B6747"
        />
      }
    >
      {traderQueries.length === 0 ? (
        renderEmptyState("No trader queries available yet")
      ) : (
        <View style={styles.queriesContainer}>
          {traderQueries.map((query) => renderTraderQueryCard(query))}
        </View>
      )}
    </ScrollView>
  );

  const renderMyCropsSection = () => (
    <ScrollView
      style={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2B6747"]}
          tintColor="#2B6747"
        />
      }
    >
      {myCropsLoading && myCrops.length === 0 ? (
        renderLoadingIndicator()
      ) : myCrops.length === 0 ? (
        <View style={styles.emptyMyCrops}>
          <Icon name="add-business" size={hp(10)} color="#90CBA4" />
          <Text style={styles.emptyMyCropsText}>You haven't added any crops yet</Text>
          <TouchableOpacity style={styles.addFirstCropButton} onPress={openCreateForm}>
            <Text style={styles.addFirstCropButtonText}>Add Your First Crop</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.cropsGrid}>
          {myCrops.map((crop) => (
            <CropCard
              key={crop.id}
              crop={crop}
              onPress={() => openCropDetails(crop)}
              showActions={true}
              onEdit={openEditForm}
              onDelete={handleCropDeleted}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
        <View style={styles.gradientBackground} />

        {/* Toast Component - Positioned at top */}
        <Toast />

        {/* Header */}
        {!showCropDetails && !showCreateForm && !showEditForm && (
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🌾 Farmer's Market</Text>
          </View>
        )}

        {/* Section Navigation */}
        {!showCropDetails && !showCreateForm && !showEditForm && (
          <View style={styles.sectionContainer}>
            <TouchableOpacity
              style={[
                styles.sectionButton,
                activeSection === "queries" && styles.activeSectionButton
              ]}
              onPress={() => setActiveSection("queries")}
            >
              <Icon
                name="question-answer"
                size={hp(2.5)}
                color={activeSection === "queries" ? "#FFFFFF" : "#2B6747"}
              />
              <Text style={[
                styles.sectionButtonText,
                activeSection === "queries" && styles.activeSectionButtonText
              ]}>
                Trader Queries
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.sectionButton,
                activeSection === "myCrops" && styles.activeSectionButton
              ]}
              onPress={() => setActiveSection("myCrops")}
            >
              <Icon
                name="inventory"
                size={hp(2.5)}
                color={activeSection === "myCrops" ? "#FFFFFF" : "#2B6747"}
              />
              <Text style={[
                styles.sectionButtonText,
                activeSection === "myCrops" && styles.activeSectionButtonText
              ]}>
                My Crops
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.addButton}
              onPress={openCreateForm}
            >
              <Icon name="add" size={hp(2.5)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Main Content */}
        {activeSection === "queries" ? (
          renderQueriesSection()
        ) : (
          renderMyCropsSection()
        )}

        {/* Modals */}
        <CropDetailsModal
          visible={showCropDetails}
          crop={selectedCrop}
          onClose={closeCropDetails}
        />

        <CreateCropModal
          visible={showCreateForm}
          cropNames={cropNames}
          onClose={closeCreateForm}
          onCropCreated={handleCropCreated}
        />

        <EditCropModal
          visible={showEditForm}
          crop={editingCrop}
          cropNames={cropNames}
          onClose={closeEditForm}
          onCropUpdated={handleCropUpdated}
        />

        {/* Delete Confirmation Modal */}
        <Modal
          visible={showDeleteModal}
          transparent={true}
          animationType="fade"
          onRequestClose={cancelDeleteQuery}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Icon name="warning" size={hp(4)} color="#FF6B6B" />
                <Text style={styles.modalTitle}>Delete Query</Text>
              </View>
              
              <Text style={styles.modalMessage}>
                Are you sure you want to delete the query from {queryToDelete?.traderName}?
              </Text>
              
              {queryToDelete && (
                <View style={styles.queryPreview}>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Crop:</Text>
                    <Text style={styles.previewValue}>
                      {queryToDelete.cropName} - {queryToDelete.cropType}
                    </Text>
                  </View>
                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>Quantity:</Text>
                    <Text style={styles.previewValue}>{queryToDelete.quantity}</Text>
                  </View>
                </View>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={cancelDeleteQuery}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmDeleteButton]}
                  onPress={confirmDeleteQuery}
                >
                  <Icon name="delete" size={hp(2)} color="#FFFFFF" />
                  <Text style={styles.confirmDeleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#E6F4EA",
  },
  container: {
    flex: 1,
    backgroundColor: "#E6F4EA",
    paddingHorizontal: wp(4),
    paddingTop: 15,
    paddingBottom: 75,
  },
  gradientBackground: {
    position: "absolute",
    top: -hp(15),
    left: -wp(25),
    width: wp(150),
    height: hp(40),
    borderRadius: hp(20),
    backgroundColor: "#C5E8CA",
    opacity: 0.8,
    zIndex: -1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(2.5),
    paddingTop: hp(1),
  },
  headerTitle: {
    flex: 1,
    fontSize: hp(2.8),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
  },
  sectionContainer: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(2),
    marginBottom: hp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: hp(1.5),
    borderRadius: 10,
    marginHorizontal: wp(1),
  },
  activeSectionButton: {
    backgroundColor: "#2B6747",
  },
  sectionButtonText: {
    fontSize: hp(1.6),
    fontWeight: "600",
    color: "#2B6747",
    marginLeft: wp(1),
  },
  activeSectionButtonText: {
    color: "#FFFFFF",
  },
  addButton: {
    width: hp(5),
    paddingVertical: hp(1.5),
    backgroundColor: "#2B6747",
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: wp(1),
    alignSelf: "stretch",
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: hp(10),
  },
  loadingText: {
    marginTop: hp(2),
    color: "#2B6747",
    fontSize: hp(2),
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: wp(10),
    paddingVertical: hp(10),
  },
  emptyText: {
    marginTop: hp(2),
    color: "#2B6747",
    fontSize: hp(2),
    fontWeight: "500",
    textAlign: "center",
  },
  // Trader Query Styles
  queriesContainer: {
    paddingVertical: hp(1),
  },
  queryCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  queryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: hp(1.5),
  },
  traderInfo: {
    flexDirection: "row",
    flex: 1,
  },
  traderIcon: {
    width: hp(5),
    height: hp(5),
    borderRadius: hp(2.5),
    backgroundColor: "#E6F4EA",
    justifyContent: "center",
    alignItems: "center",
    marginRight: wp(3),
  },
  traderDetails: {
    flex: 1,
  },
  traderName: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(0.3),
  },
  traderCompany: {
    fontSize: hp(1.4),
    color: "#666666",
    marginBottom: hp(0.2),
  },
  traderPhone: {
    fontSize: hp(1.4),
    color: "#666666",
  },
  deleteButton: {
    padding: wp(2),
    borderRadius: 8,
    backgroundColor: "#FFE6E6",
  },
  queryContent: {
    marginTop: hp(1),
  },
  cropInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(1),
  },
  cropInfo: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#2B6747",
    marginLeft: wp(2),
  },
  queryDetails: {
    marginVertical: hp(1),
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(0.8),
  },
  detailText: {
    fontSize: hp(1.5),
    color: "#666666",
    marginLeft: wp(2),
  },
  messageContainer: {
    marginTop: hp(1),
    padding: wp(3),
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
  },
  messageLabel: {
    fontSize: hp(1.4),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(0.5),
  },
  messageText: {
    fontSize: hp(1.5),
    color: "#333333",
    lineHeight: hp(2.2),
  },
  // Crop Grid
  cropsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  // My Crops Empty State
  emptyMyCrops: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: hp(10),
  },
  emptyMyCropsText: {
    marginTop: hp(2),
    fontSize: hp(2),
    color: "#2B6747",
    textAlign: "center",
    marginBottom: hp(3),
  },
  addFirstCropButton: {
    backgroundColor: "#2B6747",
    borderRadius: 12,
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
  },
  addFirstCropButtonText: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#FFFFFF",
  },
  // Delete Confirmation Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: wp(5),
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: wp(5),
    width: "100%",
    maxWidth: wp(90),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: hp(2),
  },
  modalTitle: {
    fontSize: hp(2.2),
    fontWeight: "700",
    color: "#2B6747",
    marginLeft: wp(2),
  },
  modalMessage: {
    fontSize: hp(1.7),
    color: "#333333",
    textAlign: "center",
    marginBottom: hp(2),
    lineHeight: hp(2.4),
  },
  queryPreview: {
    backgroundColor: "#F8F9FA",
    borderRadius: 8,
    padding: wp(3),
    marginBottom: hp(2),
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: hp(0.8),
  },
  previewLabel: {
    fontSize: hp(1.5),
    color: "#666666",
    fontWeight: "500",
  },
  previewValue: {
    fontSize: hp(1.5),
    color: "#2B6747",
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: wp(3),
  },
  modalButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: hp(1.5),
    borderRadius: 10,
    gap: wp(2),
  },
  cancelButton: {
    backgroundColor: "#E0E0E0",
  },
  confirmDeleteButton: {
    backgroundColor: "#FF6B6B",
  },
  cancelButtonText: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#333333",
  },
  confirmDeleteButtonText: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#FFFFFF",
  },
});

export default FarmerCropsScreen;