import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import * as Location from "expo-location";
import { WebView } from "react-native-webview";
import { Ionicons} from "@expo/vector-icons";
import server from "@/server";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

const API_URL = `${server}/addresses`;
const MAP_API = `${server}/addresses/google_maps_api_key`;
interface AddressAttribute {
  name: string;
  mobile: string | number;
  address: string;
  pincode: string;
  state: string;
  district: string;
  address_type: "home" | "office" | "other";
  default_address: boolean;
}

interface AddressData {
  id: string;
  type: string;
  attributes: AddressAttribute;
}

interface AddressResponse {
  data: AddressData[] | AddressData;
}

const AddressScreen: React.FC = () => {
  const [addresses, setAddresses] = useState<AddressData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [formVisible, setFormVisible] = useState<boolean>(false);
  const [formLoading, setFormLoading] = useState<boolean>(false);
  const [locationLoading, setLocationLoading] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState<boolean>(false);
  const [addressToDelete, setAddressToDelete] = useState<string | null>(null);
  
  const [gmapkey, setGmapkey] = useState<string | null>(null);
  const [gmapkeyLoaded, setGmapkeyLoaded] = useState<boolean>(false);
  const [mapLoading, setMapLoading] = useState<boolean>(true);
  
  const webViewRef = useRef<WebView>(null);
  const [location, setLocation] = useState<{ latitude: number; longitude: number }>({
    latitude: 20.5937,
    longitude: 78.9629,
  });
  
  const [form, setForm] = useState<{
    name: string;
    mobile: string;
    address: string;
    pincode: string;
    state: string;
    district: string;
    address_type: "home" | "office" | "other";
    default_address: boolean;
  }>({
    name: "",
    mobile: "",
    address: "",
    pincode: "",
    state: "",
    district: "",
    address_type: "home",
    default_address: false,
  });

  useEffect(() => {
    fetchAddresses();
    fetchGoogleMapsKey();
  }, []);

  // Fetch Google Maps API key dynamically from backend (only for geocoding)
  const fetchGoogleMapsKey = async () => {
    try {
      console.log("Fetching Google Maps API key from backend for geocoding...");
      const response = await fetch(MAP_API, { method: "GET" });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data?.key) {
        setGmapkey(data.key);
        console.log("Google Maps API key fetched successfully - will be used for geocoding only");
      } else {
        console.warn("No API key in response. Reverse geocoding will be disabled, but map will still work.");
      }
      setGmapkeyLoaded(true);
    } catch (error) {
      console.error("Failed to fetch geocoding API key from backend:", error);
      console.log("Map will still work - only reverse geocoding (address lookup) will be disabled");
      setGmapkeyLoaded(true);
    }
  };

  // Reset map loading when location changes
  useEffect(() => {
    if (formVisible) {
      setMapLoading(true);
    }
  }, [location.latitude, location.longitude, formVisible]);

  const fetchAddresses = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      
      const response = await fetch(`${API_URL}`, {
        method:"GET",
        headers: {
          token:token || "",
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch addresses: ${response.status}`);
      }
      
      const addressResponse: AddressResponse = await response.json();
      const addressList = Array.isArray(addressResponse.data) 
        ? addressResponse.data 
        : [addressResponse.data];
        
      setAddresses(addressList);
    } catch (error) {
      console.error("Error fetching addresses:", error);
      Toast.show({
        type: "error",
        text1: "Error loading addresses",
        text2: "Please try again later",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      mobile: "",
      address: "",
      pincode: "",
      state: "",
      district: "",
      address_type: "home",
      default_address: false,
    });
    setLocation({ latitude: 20.5937, longitude: 78.9629 });
    setEditingId(null);
  };

  const openAddressForm = () => {
    resetForm();
    setFormVisible(true);
  };

  const closeAddressForm = () => {
    setFormVisible(false);
    resetForm();
  };

  const editAddress = async (id: string) => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("authToken");
      
      const response = await fetch(`${API_URL}/${id}`, {
        headers: {
          token:token ||"",
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch address: ${response.status}`);
      }
      
      const addressResponse: AddressResponse = await response.json();
      const addressData = addressResponse.data as AddressData;
      
      // Set form data
      setForm({
        name: addressData.attributes.name,
        mobile: addressData.attributes.mobile.toString(),
        address: addressData.attributes.address,
        pincode: addressData.attributes.pincode,
        state: addressData.attributes.state,
        district: addressData.attributes.district,
        address_type: addressData.attributes.address_type,
        default_address: addressData.attributes.default_address,
      });
      
      // If address has location coordinates, set them (otherwise use default)
      // Note: You may need to adjust this based on your API response structure
      setLocation({ latitude: 20.5937, longitude: 78.9629 });
      
      setEditingId(id);
      setFormVisible(true);
    } catch (error) {
      console.error("Error fetching address details:", error);
      Toast.show({
        type: "error", 
        text1: "Could not load address details",
      });
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteAddress = (id: string) => {
    setAddressToDelete(id);
    setDeleteConfirmVisible(true);
  };

  const deleteAddress = async () => {
    if (!addressToDelete) return;
    
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("authToken");
      
      const response = await fetch(`${API_URL}/${addressToDelete}`, {
        method: "DELETE",
        headers: {
          token:token ||"",
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete address: ${response.status}`);
      }
      
      Toast.show({
        type: "success",
        text1: "Address deleted successfully",
      });
      
      fetchAddresses();
    } catch (error) {
      console.error("Error deleting address:", error);
      Toast.show({
        type: "error",
        text1: "Could not delete address",
      });
    } finally {
      setLoading(false);
      setDeleteConfirmVisible(false);
      setAddressToDelete(null);
    }
  };

  const getCurrentLocation = async () => {
    setLocationLoading(true);
    let { status } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== "granted") {
      Toast.show({
        type: "error",
        text1: "Permission Denied",
        text2: "Enable location to autofill address",
      });
      setLocationLoading(false);
      return;
    }
    
    try {
      let locationData = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = locationData.coords;
      setLocation({ latitude, longitude });
      
      // Fetch address details if API key is available
      if (gmapkey) {
        fetchAddressFromCoordinates(latitude, longitude);
      }
      
      Toast.show({
        type: "success",
        text1: "Location fetched successfully",
      });
    } catch (error) {
      console.error("Error fetching location:", error);
      Toast.show({
        type: "error",
        text1: "Error fetching your location",
      });
    } finally {
      setLocationLoading(false);
    }
  };
  
  const fetchAddressFromCoordinates = async (latitude: number, longitude: number) => {
    if (!gmapkey) {
      console.log("Cannot fetch location details - no API key");
      return;
    }

    setLocationLoading(true);
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${gmapkey}`
      );
      
      const data = await response.json();
      
      if (data.status === "OK" && data.results?.length > 0) {
        const addressComponents = data.results[0].address_components;
        
        const getComponent = (type: string) => {
          const component = addressComponents.find((c: any) => 
            c.types.includes(type)
          );
          return component ? component.long_name : "";
        };
        
        setForm(prev => ({
          ...prev,
          address: data.results[0].formatted_address,
          district: getComponent("administrative_area_level_2"),
          state: getComponent("administrative_area_level_1"),
          pincode: getComponent("postal_code"),
        }));
      }
    } catch (error) {
      console.error("Error fetching address from coordinates:", error);
    } finally {
      setLocationLoading(false);
    }
  };

  // Generate Leaflet map HTML with OpenStreetMap
  const getLeafletMapHTML = () => {
    const { latitude, longitude } = location;
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { overflow: hidden; touch-action: none; -webkit-touch-callout: none; -webkit-user-select: none; }
          #map { width: 100vw; height: 100vh; touch-action: none; }
          .leaflet-marker-icon { cursor: move !important; touch-action: none !important; }
          .leaflet-container { touch-action: pan-x pan-y pinch-zoom; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script>
          // Initialize map with coordinates
          const map = L.map('map', {
            center: [${latitude}, ${longitude}],
            zoom: 17,
            tap: true,
            touchZoom: true,
            doubleClickZoom: true,
            scrollWheelZoom: true,
            dragging: true,
            boxZoom: false,
            keyboard: false
          });
          
          // Add CartoDB Voyager tiles (OpenStreetMap, no API key needed)
          L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap contributors © CARTO',
            subdomains: 'abcd',
            maxZoom: 19
          }).addTo(map);
          
          // Add draggable marker
          let marker = L.marker([${latitude}, ${longitude}], {
            draggable: true,
            riseOnHover: true
          }).addTo(map);
          
          marker.dragging.enable();
          
          marker.bindPopup('Your Location<br>Drag to adjust', {
            closeOnClick: false,
            autoClose: false,
            closeButton: false
          }).openPopup();
          
          setTimeout(function() {
            marker.closePopup();
          }, 5000);
          
          setTimeout(function() {
            if (marker._icon) {
              marker._icon.style.cursor = 'move';
              marker._icon.style.zIndex = '1000';
              marker._icon.style.touchAction = 'none';
            }
            if (marker._shadow) {
              marker._shadow.style.zIndex = '999';
            }
          }, 100);
          
          let isDraggingMarker = false;
          let lastPanTime = 0;
          
          marker.on('dragstart', function(e) {
            console.log('Marker drag started');
            isDraggingMarker = true;
            marker.closePopup();
          });
          
          marker.on('drag', function(e) {
            const position = e.target.getLatLng();
            const now = Date.now();
            
            if (now - lastPanTime > 16) {
              map.setView(position, map.getZoom(), { animate: false });
              lastPanTime = now;
            }
          });
          
          marker.on('dragend', function(e) {
            isDraggingMarker = false;
            const position = e.target.getLatLng();
            const lat = position.lat;
            const lng = position.lng;
            console.log('Marker dragged to:', lat, lng);
            
            map.setView([lat, lng], map.getZoom());
            
            setTimeout(function() {
              marker.setPopupContent('Location updated!<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
            }, 100);
            
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'markerMoved',
              latitude: lat,
              longitude: lng
            }));
          });
          
          map.on('click', function(e) {
            if (!isDraggingMarker) {
              const lat = e.latlng.lat;
              const lng = e.latlng.lng;
              marker.setLatLng([lat, lng]);
              
              map.panTo([lat, lng], {
                animate: true,
                duration: 0.3
              });
              
              setTimeout(function() {
                marker.setPopupContent('Location updated!<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
              }, 350);
              
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'mapClicked',
                latitude: lat,
                longitude: lng
              }));
            }
          });
          
          map.whenReady(function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'mapReady'
            }));
          });
          
          function updateMarker(lat, lng) {
            marker.setLatLng([lat, lng]);
            map.panTo([lat, lng], {
              animate: true,
              duration: 0.3
            });
            setTimeout(function() {
              marker.setPopupContent('Your Location<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
            }, 350);
          }
          
          window.addEventListener('message', function(event) {
            try {
              const data = JSON.parse(event.data);
              if (data.type === 'updateCoordinates') {
                updateMarker(data.latitude, data.longitude);
              }
            } catch (e) {
              console.error('Error parsing message:', e);
            }
          });
        </script>
      </body>
      </html>
    `;
  };

  // Handle messages from WebView (Leaflet map)
  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      if (data.type === 'markerMoved' || data.type === 'mapClicked') {
        setLocation({ latitude: data.latitude, longitude: data.longitude });
        
        // Use dynamically fetched Google Maps API key for reverse geocoding
        if (gmapkey && data.type === 'markerMoved') {
          fetchAddressFromCoordinates(data.latitude, data.longitude);
        }
      } else if (data.type === 'mapReady') {
        console.log("Leaflet map is ready (using OpenStreetMap - no API key needed)");
        setMapLoading(false);
      }
    } catch (error) {
      console.error("Error parsing WebView message:", error);
    }
  };

  const saveAddress = async () => {
    // Basic validation
    if (!form.name || !form.mobile || !form.address || !form.pincode || !form.state || !form.district) {
      Toast.show({
        type: "error",
        text1: "All fields are required",
      });
      return;
    }
    
    // Phone validation
    if (!/^\d{10}$/.test(form.mobile)) {
      Toast.show({
        type: "error",
        text1: "Please enter a valid 10-digit mobile number",
      });
      return;
    }
    
    setFormLoading(true);
    
    try {
      const token = await AsyncStorage.getItem("authToken");
      
      const requestBody = {
        address: {
          ...form,
          mobile: form.mobile
        }
      };
      
      const url = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? "PUT" : "POST";
      
      const response = await fetch(url, {
        method: method,
        headers: {
          token:token ||"",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });
      
      if (!response.ok) {
        throw new Error(`Failed to ${editingId ? 'update' : 'save'} address: ${response.status}`);
      }
      
      Toast.show({
        type: "success",
        text1: `Address ${editingId ? 'updated' : 'saved'} successfully`,
      });
      
      closeAddressForm();
      fetchAddresses();
    } catch (error) {
      console.error("Error saving address:", error);
      Toast.show({
        type: "error",
        text1: `Failed to ${editingId ? 'update' : 'save'} address`,
      });
    } finally {
      setFormLoading(false);
    }
  };
  
  const renderAddressItem = ({ item }: { item: AddressData }) => {
    const { attributes } = item;
    
    return (
      <View style={styles.addressCard}>
        <View style={styles.addressHeader}>
          <View style={styles.addressTypeContainer}>
            <Text style={styles.addressType}>
              {attributes.address_type.toUpperCase()}
            </Text>
            {attributes.default_address && (
              <View style={styles.defaultBadge}>
                <Text style={styles.defaultText}>DEFAULT</Text>
              </View>
            )}
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.editButton} 
              onPress={() => editAddress(item.id)}
            >
              <Ionicons name="pencil" size={18} color="#2C5E1A" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.deleteButton}
              onPress={() => confirmDeleteAddress(item.id)}
            >
              <Ionicons name="trash-outline" size={18} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.addressContent}>
          <Text style={styles.addressName}>{attributes.name}</Text>
          <Text style={styles.addressDetail}>{attributes.mobile}</Text>
          <Text style={styles.addressDetail}>{attributes.address}</Text>
          <Text style={styles.addressDetail}>
            {attributes.district}, {attributes.state}, {attributes.pincode}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity 
          style={styles.addButton} 
          onPress={openAddressForm}
        >
          <Ionicons name="add" size={24} color="white" />
          <Text style={styles.addButtonText}>New Address</Text>
        </TouchableOpacity>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Addresses</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2C5E1A" />
        </View>
      ) : addresses.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No saved addresses found</Text>
          <Text style={styles.emptySubtext}>
            Add a new address to manage your delivery locations
          </Text>
        </View>
      ) : (
        <FlatList
          data={addresses}
          renderItem={renderAddressItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Address Form Modal */}
      <Modal
        visible={formVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeAddressForm}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Address" : "Add New Address"}
              </Text>
              <TouchableOpacity onPress={closeAddressForm}>
                <Ionicons name="close" size={24} color="#555" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScrollView}>
              <View style={styles.formContainer}>
                {/* Personal Info Section */}
                <Text style={styles.sectionTitle}>Personal Info</Text>
                
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="person"
                    size={20}
                    color="#2C5E1A"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Full Name"
                    value={form.name}
                    onChangeText={(text) => setForm({ ...form, name: text })}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="call"
                    size={20}
                    color="#2C5E1A"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Mobile Number"
                    value={form.mobile}
                    keyboardType="phone-pad"
                    maxLength={10}
                    onChangeText={(text) => setForm({ ...form, mobile: text })}
                  />
                </View>

                {/* Address Type */}
                <Text style={styles.sectionTitle}>Address Type</Text>
                <View style={styles.addressTypeRow}>
                  {["home", "office", "other"].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.addressTypeButton,
                        form.address_type === type && styles.addressTypeSelected,
                      ]}
                      onPress={() => setForm({ ...form, address_type: type as "home" | "office" | "other" })}
                    >
                      <Ionicons
                        name={
                          type === "home"
                            ? "home"
                            : type === "office"
                            ? "business"
                            : "location"
                        }
                        size={16}
                        color={form.address_type === type ? "white" : "#2C5E1A"}
                      />
                      <Text
                        style={[
                          styles.addressTypeText,
                          form.address_type === type && styles.addressTypeTextSelected,
                        ]}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Default Address Toggle */}
                <TouchableOpacity
                  style={styles.defaultAddressRow}
                  onPress={() => setForm({ ...form, default_address: !form.default_address })}
                >
                  <View
                    style={[
                      styles.checkbox,
                      form.default_address && styles.checkboxSelected,
                    ]}
                  >
                    {form.default_address && (
                      <Ionicons name="checkmark" size={16} color="white" />
                    )}
                  </View>
                  <Text style={styles.defaultAddressText}>
                    Make this my default address
                  </Text>
                </TouchableOpacity>

                {/* Map Section */}
                <Text style={styles.sectionTitle}>Location</Text>
                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={getCurrentLocation}
                  disabled={locationLoading}
                >
                  <Ionicons name="locate" size={18} color="white" />
                  <Text style={styles.locationButtonText}>
                    {locationLoading ? "Fetching Location..." : "Use Current Location"}
                  </Text>
                  {locationLoading && (
                    <ActivityIndicator size="small" color="white" style={{ marginLeft: 5 }} />
                  )}
                </TouchableOpacity>

                <Text style={styles.mapInstructions}>
                  {gmapkey 
                    ? "Drag marker or tap map to select location" 
                    : "Tap map to select location"}
                </Text>

                <View style={styles.mapContainer}>
                  <WebView
                    ref={webViewRef}
                    key={`${location.latitude}-${location.longitude}`}
                    originWhitelist={['*']}
                    source={{ html: getLeafletMapHTML() }}
                    style={styles.map}
                    onMessage={handleWebViewMessage}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    startInLoadingState={false}
                    allowsInlineMediaPlayback={true}
                    mediaPlaybackRequiresUserAction={false}
                    scalesPageToFit={true}
                    bounces={false}
                    nestedScrollEnabled={true}
                    mixedContentMode="always"
                    showsHorizontalScrollIndicator={false}
                    showsVerticalScrollIndicator={false}
                    onLoadStart={() => {
                      setMapLoading(true);
                    }}
                    onLoadEnd={() => {
                      setTimeout(() => setMapLoading(false), 500);
                    }}
                    onError={(syntheticEvent) => {
                      const { nativeEvent } = syntheticEvent;
                      console.error('WebView map error: ', nativeEvent);
                      setMapLoading(false);
                      Toast.show({
                        type: "error",
                        text1: "Map loading error",
                        text2: "Please check your internet connection",
                        visibilityTime: 3000,
                      });
                    }}
                  />
                  {mapLoading && (
                    <View style={styles.webViewLoadingContainer}>
                      <ActivityIndicator size="large" color="#2C5E1A" />
                      <Text style={styles.webViewLoadingText}>Loading map...</Text>
                    </View>
                  )}
                </View>

                {/* Address Info Section */}
                <Text style={styles.sectionTitle}>Address Details</Text>
                
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="home"
                    size={20}
                    color="#2C5E1A"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Address (House No, Building, Street)"
                    value={form.address}
                    onChangeText={(text) => setForm({ ...form, address: text })}
                    multiline={true}
                    numberOfLines={2}
                  />
                </View>

                <View style={styles.inputRow}>
                  <View style={[styles.inputWrapper, { flex: 1, marginRight: 5 }]}>
                    <Ionicons
                      name="business"
                      size={20}
                      color="#2C5E1A"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="District"
                      value={form.district}
                      onChangeText={(text) => setForm({ ...form, district: text })}
                    />
                  </View>
                  
                  <View style={[styles.inputWrapper, { flex: 1, marginLeft: 5 }]}>
                    <Ionicons
                      name="map"
                      size={20}
                      color="#2C5E1A"
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="State"
                      value={form.state}
                      onChangeText={(text) => setForm({ ...form, state: text })}
                    />
                  </View>
                </View>

                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="mail"
                    size={20}
                    color="#2C5E1A"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Pincode"
                    value={form.pincode}
                    keyboardType="numeric"
                    maxLength={6}
                    onChangeText={(text) => setForm({ ...form, pincode: text })}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeAddressForm}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.saveButton, formLoading && styles.buttonDisabled]}
                onPress={saveAddress}
                disabled={formLoading}
              >
                {formLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingId ? "Update Address" : "Save Address"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteConfirmVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDeleteConfirmVisible(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalContainer}>
            <Ionicons name="alert-circle" size={56} color="#2C5E1A" />
            <Text style={styles.confirmModalTitle}>Delete Address</Text>
            <Text style={styles.confirmModalText}>
              Are you sure you want to remove this address?
            </Text>
            
            <View style={styles.confirmButtonRow}>
              <TouchableOpacity
                style={styles.cancelConfirmButton}
                onPress={() => setDeleteConfirmVisible(false)}
              >
                <Text style={styles.cancelConfirmText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.deleteConfirmButton}
                onPress={deleteAddress}
              >
                <Text style={styles.deleteConfirmText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    padding: 15,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2C5E1A",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2C5E1A",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 25,
  },
  addButtonText: {
    color: "white",
    fontWeight: "600",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyImage: {
    width: 150,
    height: 150,
    resizeMode: "contain",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#555",
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#777",
    textAlign: "center",
  },
  listContainer: {
    padding: 5,
  },
  addressCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  addressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  addressTypeContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  addressType: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2C5E1A",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  defaultBadge: {
    backgroundColor: "#FFF0C2",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  defaultText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#FF9500",
  },
  actionButtons: {
    flexDirection: "row",
  },
  editButton: {
    padding: 8,
    backgroundColor: "#E8F5E9",
    borderRadius: 20,
    marginRight: 8,
  },
  deleteButton: {
    padding: 8,
    backgroundColor: "#FFEBEB",
    borderRadius: 20,
  },
  addressContent: {
    paddingVertical: 5,
  },
  addressName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  addressDetail: {
    fontSize: 14,
    color: "#555",
    marginBottom: 3,
    lineHeight: 20,
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: "90%",
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2C5E1A",
  },
  formScrollView: {
    flex: 1,
  },
  formContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#444",
    marginBottom: 12,
    marginTop: 10,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    borderRadius: 10,
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 15,
  },
  inputRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  addressTypeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  addressTypeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#2C5E1A",
    flex: 1,
    marginHorizontal: 5,
  },
  addressTypeSelected: {
    backgroundColor: "#2C5E1A",
    borderColor: "#2C5E1A",
  },
  addressTypeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#2C5E1A",
    marginLeft: 6,
  },
  addressTypeTextSelected: {
    color: "white",
  },
  defaultAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#2C5E1A",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  checkboxSelected: {
    backgroundColor: "#2C5E1A",
  },
  defaultAddressText: {
    fontSize: 14,
    color: "#444",
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2C5E1A",
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 15,
  },
  locationButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  mapContainer: {
    height: 200,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 15,
  },
  map: {
    width: "100%",
    height: "100%",
  },
  mapInstructions: {
    textAlign: "center",
    color: "#666",
    marginBottom: 10,
    fontStyle: "italic",
    fontSize: 13,
  },
  webViewLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  webViewLoadingText: {
    marginTop: 10,
    color: '#2C5E1A',
    fontSize: 14,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#2C5E1A",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButtonText: {
    color: "#2C5E1A",
    fontSize: 16,
    fontWeight: "600",
  },
  saveButton: {
    flex: 2,
    paddingVertical: 12,
    backgroundColor: "#2C5E1A",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  
  // Delete confirmation modal styles
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  confirmModalContainer: {
    backgroundColor: "white",
    width: "80%",
    borderRadius: 15,
    padding: 25,
    alignItems: "center",
  },
  confirmModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#444",
    marginTop: 15,
    marginBottom: 10,
  },
  confirmModalText: {
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    marginBottom: 20,
  },
  confirmButtonRow: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    marginTop: 10,
  },
  cancelConfirmButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    flex: 1,
    marginRight: 10,
    alignItems: "center",
  },
  cancelConfirmText: {
    color: "#555",
    fontSize: 15,
    fontWeight: "500",
  },
  deleteConfirmButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: "#2C5E1A",
    borderRadius: 8,
    flex: 1,
    marginLeft: 10,
    alignItems: "center",
  },
  deleteConfirmText: {
    color: "white",
    fontSize: 15,
    fontWeight: "500",
  }
});
export default AddressScreen;