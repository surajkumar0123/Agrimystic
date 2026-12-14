import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  StatusBar,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  Animated,
  TextInput,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/MaterialIcons";
import {
  responsiveWidth as wp,
  responsiveHeight as hp,
} from "react-native-responsive-dimensions";
import server from "@/server";

const { width, height } = Dimensions.get("window");

interface CropAttributes {
  name: string;
  crop_image?: string;
}

interface Crop {
  id: string;
  attributes: CropAttributes;
}

interface StageDetail {
  product_to_use: string;
  benefits: string;
}

interface Stage {
  title: string;
  stage_details: StageDetail[];
}

interface ScheduleAttributes {
  heading: string;
  stages: Stage[];
}

interface DiseaseCrop {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

interface DiseaseAttributes {
  name: string;
  cause: string;
  solution: string;
  products_recommended: string;
  disease_image?: string;
  crop?: DiseaseCrop;
  created_at: string;
  updated_at: string;
}

interface DiseaseData {
  id: string;
  type: string;
  attributes: DiseaseAttributes;
}

interface ScheduleData {
  id: string;
  type: string;
  attributes: ScheduleAttributes;
}

interface SelectedCrop {
  id: string;
  name: string;
}

interface PaginationInfo {
  current_page: number;
  total_pages: number;
  total_count: number;
  per_page: number;
}

interface DiseaseApiResponse {
  data: DiseaseData[];
  meta?: {
    pagination: PaginationInfo;
  };
}

const CropScreen: React.FC = () => {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [allCrops, setAllCrops] = useState<Crop[]>([]); // Store all crops for filtering
  const [selectedCrop, setSelectedCrop] = useState<SelectedCrop | null>(null);
  const [activeTab, setActiveTab] = useState<"schedule" | "disease">(
    "schedule"
  );
  const [detailData, setDetailData] = useState<ScheduleData | null>(null);
  const [diseaseData, setDiseaseData] = useState<DiseaseData[]>([]);
  const [selectedDisease, setSelectedDisease] = useState<DiseaseData | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [cropsLoading, setCropsLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [diseaseLoading, setDiseaseLoading] = useState(false);
  const [showDiseaseDetails, setShowDiseaseDetails] = useState(false);
  const slideAnim = useState(new Animated.Value(0))[0];
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [pagination, setPagination] = useState<PaginationInfo>({
    current_page: 1,
    total_pages: 1,
    total_count: 0,
    per_page: 10,
  });
  const [loadingMore, setLoadingMore] = useState(false);

  const fixImageUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;

    if (url.includes("http://localhost:3000")) {
      return url.replace("http://localhost:3000", server);
    }

    if (url.startsWith("/")) {
      return `${server}${url}`;
    }

    if (url.startsWith("http")) {
      return url;
    }

    return undefined;
  };

  const validateUrl = (url: string | undefined): boolean => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const fetchCrops = useCallback(
    async (page: number = 1, loadMore: boolean = false) => {
      if (loadMore) {
        setLoadingMore(true);
      } else {
        setCropsLoading(true);
      }

      const token = (await AsyncStorage.getItem("authToken")) ?? "";
      try {
        const res = await fetch(`${server}/crops?page=${page}&per_page=10`, {
          headers: {
            "Content-Type": "application/json",
            token,
          },
        });

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const json = await res.json();
        console.log("Crops API Response:", JSON.stringify(json, null, 2));

        const cropsData = json.data || json.crops?.data || [];
        const paginationInfo = json.meta?.pagination || {
          current_page: page,
          total_pages: 1,
          total_count: cropsData.length,
          per_page: 10,
        };

        if (loadMore) {
          setCrops((prev) => [...prev, ...cropsData]);
          setAllCrops((prev) => [...prev, ...cropsData]);
        } else {
          setCrops(cropsData);
          setAllCrops(cropsData);
        }

        setPagination(paginationInfo);
      } catch (e) {
        console.error("Failed to fetch crops:", e);
      } finally {
        setCropsLoading(false);
        setLoadingMore(false);
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchCrops(1, false);
  }, [fetchCrops]);

  useEffect(() => {
    if (selectedCrop) {
      fetchCropData();
    }
  }, [selectedCrop, activeTab]);

  const fetchCropData = async () => {
    if (!selectedCrop) return;

    if (activeTab === "schedule") {
      await fetchSchedule();
    } else {
      await fetchDiseases();
    }
  };

  const fetchSchedule = async () => {
    if (!selectedCrop) return;

    setDetailLoading(true);
    const token = (await AsyncStorage.getItem("authToken")) ?? "";
    try {
      const res = await fetch(`${server}/crop_schedules/${selectedCrop.id}`, {
        headers: {
          "Content-Type": "application/json",
          token,
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json = await res.json();
      console.log("Schedule API Response:", JSON.stringify(json, null, 2));
      setDetailData(json.data);
    } catch (e) {
      console.error("Failed to fetch schedule:", e);
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchDiseases = async () => {
    if (!selectedCrop) return;

    setDiseaseLoading(true);
    const token = (await AsyncStorage.getItem("authToken")) ?? "";
    try {
      const res = await fetch(
        `${server}/crop_diseases?crop_id=${selectedCrop.id}`,
        {
          headers: {
            "Content-Type": "application/json",
            token,
          },
        }
      );

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const json: DiseaseApiResponse = await res.json();
      console.log("Disease API Response:", JSON.stringify(json, null, 2));
      
      const diseases = json.data || [];
      console.log("Processed diseases:", diseases);
      
      setDiseaseData(diseases);
    } catch (e) {
      console.error("Failed to fetch diseases:", e);
      setDiseaseData([]);
    } finally {
      setDiseaseLoading(false);
    }
  };

  const openDiseaseDetails = (disease: DiseaseData) => {
    console.log(
      "Opening disease details with data:",
      JSON.stringify(disease, null, 2)
    );
    
    if (!disease || !disease.attributes) {
      console.error("Invalid disease data:", disease);
      return;
    }
    
    setSelectedDisease(disease);
    setShowDiseaseDetails(true);
    
    // Animate slide in
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeDiseaseDetails = () => {
    // Animate slide out
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowDiseaseDetails(false);
      setSelectedDisease(null);
    });
  };

  const formatText = (text: string): string => {
    return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  };

  const loadMoreCrops = () => {
    if (!loadingMore && pagination.current_page < pagination.total_pages) {
      fetchCrops(pagination.current_page + 1, true);
    }
  };

  const handleBack = () => {
    setSelectedCrop(null);
    setActiveTab("schedule");
    setDetailData(null);
    setDiseaseData([]);
    setSelectedDisease(null);
    setShowDiseaseDetails(false);
  };

  const toggleSearch = () => {
    setIsSearchActive(!isSearchActive);
    if (isSearchActive) {
      // Reset search when closing
      setSearchQuery("");
      setCrops(allCrops);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim() === "") {
      setCrops(allCrops);
    } else {
      const filtered = allCrops.filter((crop) =>
        crop.attributes.name.toLowerCase().includes(query.toLowerCase())
      );
      setCrops(filtered);
    }
  };

  const handleImageLoad = (imageId: string) => {
    setImageLoading((prev) => ({
      ...prev,
      [imageId]: false,
    }));
  };

  const handleImageLoadStart = (imageId: string) => {
    setImageLoading((prev) => ({
      ...prev,
      [imageId]: true,
    }));
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (selectedCrop) {
      await fetchCropData();
    } else {
      await fetchCrops(1, false);
    }
    setRefreshing(false);
  }, [selectedCrop, fetchCropData]);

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

  const renderLoadMore = () => {
    if (loadingMore) {
      return (
        <View style={styles.loadMoreContainer}>
          <ActivityIndicator size="small" color="#2B6747" />
          <Text style={styles.loadMoreText}>Loading more crops...</Text>
        </View>
      );
    }

    if (pagination.current_page < pagination.total_pages) {
      return (
        <TouchableOpacity style={styles.loadMoreButton} onPress={loadMoreCrops}>
          <Text style={styles.loadMoreButtonText}>Load More</Text>
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.endContainer}>
      </View>
    );
  };

  const renderDiseaseDetailsView = () => {
    if (!selectedDisease || !selectedDisease.attributes) {
      return null;
    }

    const { attributes } = selectedDisease;
    const translateY = slideAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [height, 0],
    });

    return (
      <Animated.View 
        style={[
          styles.diseaseDetailsContainer,
          { transform: [{ translateY }] }
        ]}
      >
        {/* Header */}
        <View style={styles.diseaseDetailsHeader}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={closeDiseaseDetails}
          >
            <Icon name="arrow-back" size={hp(3)} color="#2B6747" />
          </TouchableOpacity>
          <Text style={styles.diseaseDetailsTitle} numberOfLines={2}>
            {attributes.name || "Disease Details"}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Content */}
        <ScrollView 
          style={styles.diseaseDetailsScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.diseaseDetailsContent}>
            {/* Disease Image */}
            {attributes.disease_image && validateUrl(fixImageUrl(attributes.disease_image)) && (
              <View style={styles.diseaseDetailsImageContainer}>
                {imageLoading[`details-${selectedDisease.id}`] && (
                  <View style={styles.diseaseDetailsImageLoading}>
                    <ActivityIndicator size="large" color="#2B6747" />
                  </View>
                )}
                <Image
                  source={{
                    uri: fixImageUrl(attributes.disease_image),
                  }}
                  style={[
                    styles.diseaseDetailsImage,
                    imageLoading[`details-${selectedDisease.id}`] &&
                      styles.hiddenImage,
                  ]}
                  resizeMode="cover"
                  onLoadStart={() =>
                    handleImageLoadStart(`details-${selectedDisease.id}`)
                  }
                  onLoad={() =>
                    handleImageLoad(`details-${selectedDisease.id}`)
                  }
                  onError={() => {
                    console.log("Details image load error");
                    handleImageLoad(`details-${selectedDisease.id}`);
                  }}
                />
              </View>
            )}

            {/* Disease Name */}
            <View style={styles.diseaseDetailsSection}>
              <View style={styles.diseaseDetailsSectionHeader}>
                <Icon name="local-florist" size={hp(2.5)} color="#2B6747" />
                <Text style={styles.diseaseDetailsSectionTitle}>
                  Disease Name
                </Text>
              </View>
              <Text style={styles.diseaseDetailsName}>
                {attributes.name || "Unknown Disease"}
              </Text>
            </View>

            {/* Cause Section */}
            {attributes.cause && (
              <View style={styles.diseaseDetailsSection}>
                <View style={styles.diseaseDetailsSectionHeader}>
                  <Icon name="info" size={hp(2.5)} color="#2B6747" />
                  <Text style={styles.diseaseDetailsSectionTitle}>
                    Cause & Symptoms
                  </Text>
                </View>
                <Text style={styles.diseaseDetailsSectionText}>
                  {formatText(attributes.cause)}
                </Text>
              </View>
            )}

            {/* Solution Section */}
            {attributes.solution && (
              <View style={styles.diseaseDetailsSection}>
                <View style={styles.diseaseDetailsSectionHeader}>
                  <Icon
                    name="medical-services"
                    size={hp(2.5)}
                    color="#2B6747"
                  />
                  <Text style={styles.diseaseDetailsSectionTitle}>
                    Treatment & Solution
                  </Text>
                </View>
                <Text style={styles.diseaseDetailsSectionText}>
                  {formatText(attributes.solution)}
                </Text>
              </View>
            )}

            {/* Products Section */}
            {attributes.products_recommended && (
              <View style={styles.diseaseDetailsSection}>
                <View style={styles.diseaseDetailsSectionHeader}>
                  <Icon
                    name="local-pharmacy"
                    size={hp(2.5)}
                    color="#2B6747"
                  />
                  <Text style={styles.diseaseDetailsSectionTitle}>
                    Recommended Products
                  </Text>
                </View>
                <Text style={styles.diseaseDetailsSectionText}>
                  {formatText(attributes.products_recommended)}
                </Text>
              </View>
            )}

            {/* Crop Info */}
            {attributes.crop?.name && (
              <View style={styles.diseaseDetailsSection}>
                <View style={styles.diseaseDetailsSectionHeader}>
                  <Icon name="eco" size={hp(2.5)} color="#2B6747" />
                  <Text style={styles.diseaseDetailsSectionTitle}>
                    Affected Crop
                  </Text>
                </View>
                <Text style={styles.diseaseDetailsSectionText}>
                  {attributes.crop.name}
                </Text>
              </View>
            )}

            {/* Bottom Padding */}
            <View style={styles.diseaseDetailsFooter} />
          </View>
        </ScrollView>
      </Animated.View>
    );
  };

  const renderDiseaseGridView = () => (
    <ScrollView
      style={styles.detailScroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2B6747"]}
          tintColor="#2B6747"
        />
      }
      contentContainerStyle={styles.diseaseGridContainer}
    >
      {diseaseLoading ? (
        renderLoadingIndicator()
      ) : diseaseData.length === 0 ? (
        renderEmptyState("No diseases found for this crop")
      ) : (
        <>
          <Text style={styles.diseaseGridTitle}>Crop Diseases</Text>
          <Text style={styles.diseaseGridSubtitle}>
            Tap on a disease to view details and solutions
          </Text>
          
          <View style={styles.diseaseGrid}>
            {diseaseData.map((disease) => (
              <TouchableOpacity
                key={disease.id}
                style={styles.diseaseGridItem}
                onPress={() => openDiseaseDetails(disease)}
                activeOpacity={0.7}
              >
                <View style={styles.diseaseImageContainer}>
                  {disease.attributes.disease_image && validateUrl(fixImageUrl(disease.attributes.disease_image)) ? (
                    <>
                      {imageLoading[`disease-${disease.id}`] && (
                        <View style={styles.diseaseImageLoading}>
                          <ActivityIndicator
                            size="small"
                            color="#2B6747"
                          />
                        </View>
                      )}
                      <Image
                        source={{
                          uri: fixImageUrl(disease.attributes.disease_image),
                        }}
                        style={[
                          styles.diseaseGridImage,
                          imageLoading[`disease-${disease.id}`] &&
                            styles.hiddenImage,
                        ]}
                        onLoadStart={() =>
                          handleImageLoadStart(`disease-${disease.id}`)
                        }
                        onLoad={() =>
                          handleImageLoad(`disease-${disease.id}`)
                        }
                        onError={() => {
                          console.log("Image load error for disease:", disease.id);
                          handleImageLoad(`disease-${disease.id}`);
                        }}
                      />
                    </>
                  ) : (
                    <View style={styles.diseaseIconContainer}>
                      <Icon
                        name="warning"
                        size={hp(4)}
                        color="#2B6747"
                      />
                    </View>
                  )}
                </View>
                <Text style={styles.diseaseGridName} numberOfLines={2}>
                  {disease.attributes.name || "Unknown Disease"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.footer} />
        </>
      )}
    </ScrollView>
  );

  const renderCropDetails = () => {
    if (showDiseaseDetails) {
      return renderDiseaseDetailsView();
    }

    return (
      <View style={styles.detailContainer}>
        {/* Crop Header */}
        <View style={styles.cropHeader}>
          <View style={styles.cropImageContainer}>
            <Icon name="eco" size={hp(6)} color="#2B6747" />
          </View>
          <Text style={styles.cropName}>{selectedCrop?.name}</Text>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabSection}>
          <Text style={styles.tabSectionTitle}>Crop Information</Text>
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === "schedule" && styles.activeTabButton,
              ]}
              onPress={() => setActiveTab("schedule")}
            >
              <Icon
                name="event-note"
                size={hp(2.5)}
                color={activeTab === "schedule" ? "#FFFFFF" : "#2B6747"}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === "schedule" && styles.activeTabText,
                ]}
              >
                Growth Schedule
              </Text>
            </TouchableOpacity>

            <View style={styles.tabSpacer} />

            <TouchableOpacity
              style={[
                styles.tabButton,
                activeTab === "disease" && styles.activeTabButton,
              ]}
              onPress={() => setActiveTab("disease")}
            >
              <Icon
                name="healing"
                size={hp(2.5)}
                color={activeTab === "disease" ? "#FFFFFF" : "#2B6747"}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === "disease" && styles.activeTabText,
                ]}
              >
                Diseases & Solutions
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {activeTab === "schedule" ? (
            <ScrollView
              style={styles.detailScroll}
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
              {detailLoading ? (
                renderLoadingIndicator()
              ) : !detailData ? (
                renderEmptyState("No schedule available for this crop")
              ) : (
                <>
                  <Text style={styles.detailHeading}>
                    {detailData.attributes.heading}
                  </Text>

                  {detailData.attributes.stages?.map?.((stage, i) => (
                    <View key={i} style={styles.stage}>
                      <View style={styles.stageTitleContainer}>
                        <Text style={styles.stageTitle}>{stage.title}</Text>
                      </View>

                      {stage.stage_details?.map?.((d, j) => (
                        <View key={j} style={styles.detailRow}>
                          <Text style={styles.detailProduct}>
                            {d.product_to_use}
                          </Text>
                          <Text style={styles.detailBenefit}>{d.benefits}</Text>
                        </View>
                      ))}
                    </View>
                  ))}

                  <View style={styles.footer} />
                </>
              )}
            </ScrollView>
          ) : (
            renderDiseaseGridView()
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
        <View style={styles.gradientBackground} />

        {/* Header with Back Button */}
        {!showDiseaseDetails && (
          <View style={styles.header}>
            {selectedCrop && (
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Icon name="arrow-back" size={hp(3)} color="#2B6747" />
              </TouchableOpacity>
            )}
            
            {isSearchActive ? (
              <View style={styles.searchContainer}>
                <Icon name="search" size={22} color="#2B6747" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search crops..."
                  placeholderTextColor="#90CBA4"
                  value={searchQuery}
                  onChangeText={handleSearch}
                  autoFocus={true}
                />
                <TouchableOpacity onPress={toggleSearch} style={styles.closeSearchButton}>
                  <Icon name="close" size={hp(2.5)} color="#2B6747" />
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {!selectedCrop ? (
                  <>
                    <Text style={styles.headerTitle}>
                      🌾 Choose Your Crop
                    </Text>
                    <TouchableOpacity onPress={toggleSearch} style={styles.searchButton}>
                      <Icon name="search" size={24} color="#2B6747" />
                    </TouchableOpacity>
                  </>
                ) : (
                  <View style={{ flex: 1 }} />
                )}
              </>
            )}
          </View>
        )}

        {/* Main Content */}
        {!selectedCrop ? (
          <>
            {/* Crops List */}
            {cropsLoading && crops.length === 0 ? (
              renderLoadingIndicator()
            ) : crops.length === 0 ? (
              renderEmptyState("No crops available")
            ) : (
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
                onScroll={({ nativeEvent }) => {
                  const { layoutMeasurement, contentOffset, contentSize } =
                    nativeEvent;
                  const paddingToBottom = 20;
                  if (
                    layoutMeasurement.height + contentOffset.y >=
                      contentSize.height - paddingToBottom &&
                    !loadingMore &&
                    pagination.current_page < pagination.total_pages
                  ) {
                    loadMoreCrops();
                  }
                }}
                scrollEventThrottle={400}
              >
                <View style={styles.cardContainer}>
                  {crops.map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={styles.card}
                      onPress={() =>
                        setSelectedCrop({ id: c.id, name: c.attributes.name })
                      }
                      activeOpacity={0.8}
                    >
                      <View style={styles.cardImageContainer}>
                        {c.attributes.crop_image ? (
                          <>
                            {imageLoading[c.id] && (
                              <View style={styles.imageLoadingContainer}>
                                <ActivityIndicator
                                  size="small"
                                  color="#2B6747"
                                />
                              </View>
                            )}
                            <Image
                              source={{
                                uri: fixImageUrl(c.attributes.crop_image),
                              }}
                              style={[
                                styles.cardImage,
                                imageLoading[c.id] && styles.hiddenImage,
                              ]}
                              resizeMode="cover"
                              onLoadStart={() => handleImageLoadStart(c.id)}
                              onLoad={() => handleImageLoad(c.id)}
                            />
                          </>
                        ) : (
                          <View style={styles.iconContainer}>
                            <Icon name="spa" size={hp(6)} color="#2B6747" />
                          </View>
                        )}
                      </View>
                      <Text style={styles.cardText}>{c.attributes.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Load More Section */}
                {renderLoadMore()}
              </ScrollView>
            )}
          </>
        ) : (
          renderCropDetails()
        )}
      </View>
    </SafeAreaView>
  );
};

export default CropScreen;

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
    paddingBottom: 25,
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
  backButton: {
    padding: wp(2),
    marginRight: wp(2),
  },
  headerTitle: {
    flex: 1,
    fontSize: hp(2.8),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
    // marginRight: wp(5),ś
    marginLeft: wp(5),
  },
  searchButton: {
    padding: wp(2),
    marginLeft: wp(2),
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    marginHorizontal: wp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  searchIcon: {
    marginRight: wp(2),
  },
  searchInput: {
    flex: 1,
    fontSize: hp(1.8),
    color: "#2B6747",
    paddingVertical: hp(0.5),
  },
  closeSearchButton: {
    padding: wp(1),
    marginLeft: wp(1),
  },
  headerSpacer: {
    width: wp(10),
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
  scrollContainer: {
    flex: 1,
  },
  cardContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: hp(1),
    paddingBottom: hp(2),
  },
  card: {
    width: wp(44),
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: hp(2.5),
    padding: wp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: "center",
  },
  cardImageContainer: {
    width: wp(32),
    height: wp(32),
    borderRadius: wp(16),
    backgroundColor: "rgba(197, 232, 202, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    marginTop: hp(1),
    marginBottom: hp(1.5),
    overflow: "hidden",
  },
  imageLoadingContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  iconContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    borderRadius: wp(16),
  },
  hiddenImage: {
    opacity: 0,
  },
  cardText: {
    fontSize: hp(2),
    fontWeight: "600",
    color: "#2B6747",
    textAlign: "center",
    marginBottom: hp(1),
  },
  detailContainer: {
    flex: 1,
  },
  cropHeader: {
    alignItems: "center",
    marginBottom: hp(3),
  },
  cropImageContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: "rgba(144, 203, 164, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: hp(1),
  },
  cropName: {
    fontSize: hp(2.5),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
  },
  tabSection: {
    marginBottom: hp(3),
  },
  tabSectionTitle: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#2B6747",
    marginBottom: hp(1.5),
    textAlign: "center",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(2),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: hp(1.8),
    borderRadius: 10,
    marginHorizontal: wp(0.5),
  },
  activeTabButton: {
    backgroundColor: "#2B6747",
  },
  tabText: {
    fontSize: hp(1.7),
    fontWeight: "600",
    color: "#2B6747",
    marginLeft: wp(1.5),
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  tabSpacer: {
    width: wp(2),
  },
  tabContent: {
    flex: 1,
  },
  detailScroll: {
    flex: 1,
  },
  diseaseGridContainer: {
    paddingBottom: hp(4),
  },
  diseaseGridTitle: {
    fontSize: hp(2.5),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
    marginBottom: hp(1),
  },
  diseaseGridSubtitle: {
    fontSize: hp(1.6),
    color: "#666",
    textAlign: "center",
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  detailHeading: {
    fontSize: hp(2.5),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
    marginVertical: hp(2),
    paddingHorizontal: wp(4),
  },
  diseaseGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  diseaseGridItem: {
    width: width * 0.45,
    backgroundColor: "white",
    borderRadius: 16,
    marginBottom: hp(2.5),
    padding: wp(3),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    alignItems: "center",
  },
  diseaseImageContainer: {
    width: width * 0.35,
    height: width * 0.35,
    borderRadius: 12,
    backgroundColor: "rgba(197, 232, 202, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: hp(1),
    overflow: "hidden",
  },
  diseaseIconContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  diseaseImageLoading: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  diseaseGridImage: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  diseaseGridName: {
    fontSize: hp(1.8),
    fontWeight: "600",
    color: "#2B6747",
    textAlign: "center",
    marginBottom: hp(0.5),
  },
  diseaseGridTapText: {
    fontSize: hp(1.4),
    color: "#90CBA4",
    textAlign: "center",
    fontWeight: "500",
  },
  stage: {
    marginBottom: hp(2.5),
    backgroundColor: "#fff",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    overflow: "hidden",
  },
  stageTitleContainer: {
    backgroundColor: "rgba(144, 203, 164, 0.5)",
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
  },
  stageTitle: {
    fontSize: hp(2.2),
    fontWeight: "600",
    color: "#2B6747",
  },
  detailRow: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  detailProduct: {
    fontWeight: "600",
    fontSize: hp(1.8),
    color: "#2B6747",
    marginBottom: hp(0.5),
  },
  detailBenefit: {
    fontStyle: "italic",
    color: "#666",
    fontSize: hp(1.7),
    lineHeight: hp(2.2),
  },
  footer: {
    height: hp(10),
  },
  loadMoreContainer: {
    padding: hp(2),
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  loadMoreText: {
    marginLeft: wp(2),
    color: "#2B6747",
    fontSize: hp(1.8),
  },
  loadMoreButton: {
    padding: hp(1.5),
    backgroundColor: "#90CBA4",
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: wp(10),
    marginVertical: hp(1),
  },
  loadMoreButtonText: {
    color: "#2B6747",
    fontSize: hp(1.8),
    fontWeight: "600",
  },
  endContainer: {
    padding: hp(2),
    alignItems: "center",
  },
  endText: {
    color: "#666",
    fontSize: hp(1.7),
    fontStyle: "italic",
  },
  // Disease Details Styles
  diseaseDetailsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#E6F4EA',
    zIndex: 10,
  },
  diseaseDetailsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: hp(2.5),
    paddingTop: hp(1),
    paddingHorizontal: wp(4),
  },
  diseaseDetailsTitle: {
    flex: 1,
    fontSize: hp(2.8),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
  },
  diseaseDetailsScroll: {
    flex: 1,
  },
  diseaseDetailsContent: {
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
  },
  diseaseDetailsImageContainer: {
    width: "100%",
    height: hp(25),
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: hp(3),
    backgroundColor: "#F5F5F5",
  },
  diseaseDetailsImageLoading: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
    backgroundColor: "rgba(245, 245, 245, 0.9)",
  },
  diseaseDetailsImage: {
    width: "100%",
    height: "100%",
  },
  diseaseDetailsSection: {
    marginBottom: hp(2.5),
    backgroundColor: "white",
    borderRadius: 12,
    padding: wp(4),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  diseaseDetailsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: hp(1.5),
  },
  diseaseDetailsSectionTitle: {
    fontSize: hp(2),
    fontWeight: "600",
    color: "#2B6747",
    marginLeft: wp(2),
  },
  diseaseDetailsName: {
    fontSize: hp(2.2),
    fontWeight: "700",
    color: "#2B6747",
    textAlign: "center",
    lineHeight: hp(3),
  },
  diseaseDetailsSectionText: {
    fontSize: hp(1.8),
    lineHeight: hp(2.5),
    color: "#333",
  },
  diseaseDetailsFooter: {
    height: hp(10),
  },
});