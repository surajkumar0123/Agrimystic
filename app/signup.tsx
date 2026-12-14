import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  ImageBackground,
  Image,
  Modal,
  Dimensions,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  SafeAreaView,
  KeyboardAvoidingView,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import server from "@/server";
import Toast from "react-native-toast-message";
import indiaData from "../assets/india.json";

const API_URL = `${server}/accounts/signup`;
const MAP_API = `${server}/addresses/google_maps_api_key`;

const { width, height } = Dimensions.get('window');

const Signup: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const userType = (params.type as string) || "Farmer";
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [secureText, setSecureText] = useState(true);
  const [gmapkey, setGmapkey] = useState<string | null>(null);
  const [gmapkeyLoaded, setGmapkeyLoaded] = useState<boolean>(false);
  const [showStateModal, setShowStateModal] = useState<boolean>(false);
  const [showCityModal, setShowCityModal] = useState<boolean>(false);
  const [stateSearchText, setStateSearchText] = useState<string>("");
  const [citySearchText, setCitySearchText] = useState<string>("");
  const [stateCustomInput, setStateCustomInput] = useState<boolean>(false);
  const [cityCustomInput, setCityCustomInput] = useState<boolean>(false);
  const [locationPermissionGranted, setLocationPermissionGranted] = useState<boolean>(false);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [fetchingLocation, setFetchingLocation] = useState<boolean>(false);
  const [mapLoading, setMapLoading] = useState<boolean>(true);

  const webViewRef = useRef<WebView>(null);
  const stateInputRef = useRef<TextInput>(null);
  const cityInputRef = useRef<TextInput>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const [formData, setFormData] = useState({
    type: userType,
    full_name: "",
    full_phone_number: "",
    password: "",
    first_name: "",
    last_name: "",
    date_of_birth: "",
    address: "",
    state: "",
    district: "",
    village: "",
    pincode: "",
    location: {
      latitude: 20.5937,
      longitude: 78.9629,
    },
  });

  const allStates = Object.keys(indiaData);

  /**
   * CLEVER SOLUTION: Fetch Google Maps API key dynamically from backend
   * - This key is ONLY used for geocoding/reverse geocoding (getting address from coordinates)
   * - Map rendering uses OpenStreetMap (PROVIDER_DEFAULT) - NO API key needed!
   * - If this fetch fails, map still works - just location details won't auto-fill
   * - No static keys in app.config.js or AndroidManifest.xml needed
   * - If backend API key changes, users don't need to download app again
   */
  useEffect(() => {
    let isMounted = true;

    const fetchKey = async () => {
      try {
        console.log("Fetching Google Maps API key from backend for geocoding...");
        const response = await fetch(MAP_API, { method: "GET" });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (isMounted) {
          if (data?.key) {
            setGmapkey(data.key);
            console.log("Google Maps API key fetched successfully - will be used for geocoding only");
            // Map rendering doesn't need this key - it uses OpenStreetMap
          } else {
            console.warn("No API key in response. Reverse geocoding will be disabled, but map will still work.");
          }
          setGmapkeyLoaded(true);
        }
      } catch (error) {
        console.error("Failed to fetch geocoding API key from backend:", error);
        console.log("Map will still work - only reverse geocoding (address lookup) will be disabled");
        if (isMounted) {
          setGmapkeyLoaded(true);
          // Silent fail - map rendering uses OpenStreetMap, doesn't need this key
        }
      }
    };

    // Fetch key immediately when signup page mounts
    fetchKey();

    // Cleanup function to prevent state updates if component unmounts
    return () => {
      isMounted = false;
    };
  }, []);

  // Update type when route params change
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      type: userType,
    }));
  }, [userType]);

  // Auto-split full name into first and last name
  useEffect(() => {
    if (formData.full_name && formData.full_name.includes(' ')) {
      const names = formData.full_name.split(' ');
      const firstName = names[0];
      const lastName = names.slice(1).join(' ');
      
      setFormData(prev => ({
        ...prev,
        first_name: firstName,
        last_name: lastName
      }));
    }
  }, [formData.full_name]);

  // Request location permission and get coordinates
  useEffect(() => {
    const initializeLocation = async () => {
      try {
        setFetchingLocation(true);
        console.log("Requesting location permission...");
        
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setLocationPermissionGranted(false);
          setFetchingLocation(false);
          console.warn("Location permission not granted");
          // Set default location (India center) if permission denied
          setFormData((prev) => ({
            ...prev,
            location: { latitude: 20.5937, longitude: 78.9629 },
          }));
          return;
        }
        
        setLocationPermissionGranted(true);
        console.log("Getting current location...");
        
        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        
        const { latitude, longitude } = location.coords;
        console.log(`Location obtained: Lat ${latitude}, Long ${longitude}`);
        
        setFormData((prev) => ({
          ...prev,
          location: { latitude, longitude },
        }));
        // WebView will update automatically via key prop when coordinates change

        setFetchingLocation(false);

        if (gmapkey) {
          console.log("Fetching location details from Google Maps API...");
          fetchLocationDetails(latitude, longitude);
        } else {
          console.log("Waiting for Google Maps API key to fetch location details...");
        }
      } catch (error) {
        console.error("Error getting location:", error);
        setLocationPermissionGranted(false);
        setFetchingLocation(false);
        // Set default location on error
        setFormData((prev) => ({
          ...prev,
          location: { latitude: 20.5937, longitude: 78.9629 },
        }));
      }
    };

    if (step === 2) {
      initializeLocation();
    }
  }, [step, gmapkey]);

  // Reset map loading when coordinates change (map will reload)
  useEffect(() => {
    if (step === 2) {
      setMapLoading(true);
    }
  }, [formData.location.latitude, formData.location.longitude, step]);

  const normalizeString = (str: string): string => {
    return str.toLowerCase().replace(/\s+/g, ' ').trim();
  };

  const findBestMatch = (searchTerm: string, options: string[]): string | null => {
    if (!searchTerm) return null;
    
    const normalizedSearch = normalizeString(searchTerm);
    
    const exactMatch = options.find(option => 
      normalizeString(option) === normalizedSearch
    );
    if (exactMatch) {
      console.log(`Exact match found: ${searchTerm} -> ${exactMatch}`);
      return exactMatch;
    }

    const containsMatch = options.find(option => 
      normalizeString(option).includes(normalizedSearch) || 
      normalizedSearch.includes(normalizeString(option))
    );
    if (containsMatch) {
      console.log(`Contains match found: ${searchTerm} -> ${containsMatch}`);
      return containsMatch;
    }

    console.log(`No match found for: ${searchTerm}`);
    return null;
  };

  const fetchLocationDetails = async (latitude: number, longitude: number) => {
    if (!gmapkey) {
      console.log("Cannot fetch location details - no API key");
      return;
    }

    try {
      console.log(`Fetching reverse geocoding for: ${latitude}, ${longitude}`);
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${gmapkey}`
      );
      const data = await response.json();
     
      console.log("Geocoding API Response Status:", data.status);
      
      if (data.status !== "OK" || !data.results?.length) {
        console.warn("Geocoding failed or no results:", data.status);
        return;
      }

      const addressComponents = data.results[0].address_components;
      console.log("Address Components:", addressComponents);

      const get = (type: string) => {
        const found = addressComponents.find((c: any) => c.types.includes(type));
        return found?.long_name || "";
      };

      const village = get("sublocality") || get("locality") || get("neighborhood") || "";
      const address = `${get("street_number")} ${get("route")}`.trim() || data.results[0].formatted_address;
      const district = get("administrative_area_level_3") || get("administrative_area_level_2");
      const state = get("administrative_area_level_1");
      const pincode = get("postal_code");
      const country = get("country");

      console.log("Extracted from Google:");
      console.log("- Village/Locality:", village);
      console.log("- Address:", address);
      console.log("- District:", district);
      console.log("- State:", state);
      console.log("- Pincode:", pincode);
      console.log("- Country:", country);

      // Check if location is in India
      const isInIndia = country === "India";

      let selectedState = state;
      let selectedDistrict = district;

      const matchedState = findBestMatch(state, allStates);
      
      if (matchedState && isInIndia) {
        selectedState = matchedState;
        console.log(`State matched: ${state} -> ${matchedState}`);
        
        const cities = indiaData[matchedState as keyof typeof indiaData] || [];
        console.log(`Cities available for ${matchedState}:`, cities.length);
        
        const matchedCity = findBestMatch(district, cities) || findBestMatch(village, cities);
        
        if (matchedCity) {
          selectedDistrict = matchedCity;
          console.log(`District matched: ${district || village} -> ${matchedCity}`);
        } else {
          console.log(`No district match found for: ${district} or ${village}`);
        }
        // Reset custom input flags for India
        setStateCustomInput(false);
        setCityCustomInput(false);
      } else {
        // Not in India or state not matched - prefill with Google's data and enable custom input
        console.log(`Location not in India or state not matched: ${country}, ${state}`);
        selectedState = state || ""; // Prefill with Google's state
        selectedDistrict = district || ""; // Prefill with Google's district
        setStateCustomInput(true);
        setCityCustomInput(true);
      }

      console.log("Final values being set:");
      console.log("- State:", selectedState);
      console.log("- District:", selectedDistrict);
      console.log("- Village:", village);
      console.log("- Pincode:", pincode);

      setFormData((prev) => ({
        ...prev,
        village,
        address,
        district: selectedDistrict || district || "",
        state: selectedState || state || "",
        pincode,
        location: { latitude, longitude },
      }));

      Toast.show({
        type: "info",
        text1: "Location Details Loaded",
        text2: `${selectedState}, ${selectedDistrict}`,
        visibilityTime: 2000,
      });

    } catch (err) {
      console.error("Failed to fetch location details:", err);
      Toast.show({
        type: "error",
        text1: "Failed to fetch location details",
        visibilityTime: 2000,
      });
    }
  };


  const handleChange = (name: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Get filtered states based on search
  const getFilteredStates = () => {
    if (!stateSearchText.trim()) {
      return allStates;
    }
    return allStates.filter(state =>
      state.toLowerCase().includes(stateSearchText.toLowerCase())
    );
  };

  // Get filtered cities based on search
  const getFilteredCities = () => {
    if (!formData.state || formData.state === "Other") return [];
    const cities = indiaData[formData.state as keyof typeof indiaData] || [];
    if (!citySearchText.trim()) {
      return cities;
    }
    return cities.filter(city =>
      city.toLowerCase().includes(citySearchText.toLowerCase())
    );
  };

  const handleStateModalOpen = () => {
    setStateSearchText("");
    setStateCustomInput(false);
    setShowStateModal(true);
  };

  const handleStateModalSelect = (state: string) => {
    if (state === "Other") {
      setStateCustomInput(true);
      setFormData(prev => ({
        ...prev,
        state: "",
        district: ""
      }));
    } else {
      setStateCustomInput(false);
      setFormData(prev => ({
        ...prev,
        state,
        district: ""
      }));
      setShowStateModal(false);
      setStateSearchText("");
    }
  };

  const handleCityModalOpen = () => {
    if (!formData.state) {
      Toast.show({
        type: "error",
        text1: "Please select a state first",
        visibilityTime: 2000,
      });
      return;
    }
    setCitySearchText("");
    setCityCustomInput(false);
    setShowCityModal(true);
  };

  const handleCityModalSelect = (city: string) => {
    if (city === "Other") {
      setCityCustomInput(true);
      setFormData(prev => ({ ...prev, district: "" }));
    } else {
      setCityCustomInput(false);
      setFormData(prev => ({ ...prev, district: city }));
      setShowCityModal(false);
      setCitySearchText("");
    }
  };

  const openDatePicker = () => {
    if (formData.date_of_birth) {
      const [day, month, year] = formData.date_of_birth.split('-').map(Number);
      setSelectedDay(day);
      setSelectedMonth(month - 1);
      setSelectedYear(year);
    } else {
      const defaultDate = new Date();
      defaultDate.setFullYear(defaultDate.getFullYear() - 18);
      setSelectedDay(defaultDate.getDate());
      setSelectedMonth(defaultDate.getMonth());
      setSelectedYear(defaultDate.getFullYear());
    }
    setShowDatePicker(true);
  };

  const confirmDate = () => {
    const formattedDate = `${String(selectedDay).padStart(2, '0')}-${String(selectedMonth + 1).padStart(2, '0')}-${selectedYear}`;
    setFormData(prev => ({ ...prev, date_of_birth: formattedDate }));
    setShowDatePicker(false);
  };

  const generateDays = () => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    return days;
  };

  const generateMonths = () => {
    return [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
  };

  const generateYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1900; year--) {
      years.push(year);
    }
    return years;
  };


  const validatePassword = (password: string) => {
    const isLongEnough = password.length >= 8;
    const hasLowercase = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    return isLongEnough && hasLowercase && hasDigit;
  };

  // Validate step 1 form
  const isStep1Valid = () => {
    const isFullNameValid = formData.full_name.trim().length > 0;
    const isPhoneValid = formData.full_phone_number.trim().length === 10;
    const isPasswordValid = validatePassword(formData.password);
    return isFullNameValid && isPhoneValid && isPasswordValid;
  };

  const handleSignup = async () => {
    // Validate all required fields in step 2
    if (!formData.first_name.trim()) {
      Toast.show({
        type: "error",
        text1: "First Name is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.last_name.trim()) {
      Toast.show({
        type: "error",
        text1: "Last Name is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.date_of_birth) {
      Toast.show({
        type: "error",
        text1: "Date of Birth is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.address.trim()) {
      Toast.show({
        type: "error",
        text1: "Address is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.village.trim()) {
      Toast.show({
        type: "error",
        text1: "Village/Town is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.state.trim()) {
      Toast.show({
        type: "error",
        text1: "State is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.district.trim()) {
      Toast.show({
        type: "error",
        text1: "District is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!formData.pincode.trim()) {
      Toast.show({
        type: "error",
        text1: "Pincode is required",
        visibilityTime: 2000,
      });
      return;
    }
    if (!validatePassword(formData.password)) {
      Toast.show({
        type: "error",
        text1: "Invalid Password",
        text2: "Use 8+ chars with lowercase letter and one digit.",
        visibilityTime: 2000,
      });
      return;
    }
    const formattedPhoneNumber = `+91${formData.full_phone_number}`;
    setLoading(true);
    await AsyncStorage.setItem("signupdata", JSON.stringify(formData));
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: {
            attributes: {
              ...(() => {
                const { location, full_phone_number, ...rest } = formData;
                return rest;
              })(),
              full_phone_number: formattedPhoneNumber,
            },
          },
        }),
      });
      const result = await response.json();
      console.log(result,'result for signup');
      setLoading(false);
      if (result.token) {
        await AsyncStorage.setItem("otpToken", result.token);
        await AsyncStorage.setItem("mobileno", formattedPhoneNumber);
        await AsyncStorage.setItem("purpose", "signup");
        Toast.show({
          type: "success",
          text1: result.message,
        });
        router.replace("/verifyotp");
      } else {
        // Handle errors array format: {"errors": [{"field_name": [Array]}, ...]}
        if (result.errors && Array.isArray(result.errors)) {
          const errorMessages: string[] = [];
          result.errors.forEach((errorObj: any) => {
            Object.entries(errorObj).forEach(([field, messages]) => {
              if (Array.isArray(messages)) {
                messages.forEach((msg: string) => {
                  errorMessages.push(`${field}: ${msg}`);
                });
              } else {
                errorMessages.push(`${field}: ${messages}`);
              }
            });
          });
          Toast.show({
            type: "error",
            text1: "Validation Error",
            text2: errorMessages.join("\n"),
            visibilityTime: 4000,
          });
        } else {
          Toast.show({
            type: "error",
            text1: result.message || "Signup failed",
          });
        }
      }
    } catch (error) {
      console.log(`Signup error: ${error}`);
      Toast.show({
        type: "error",
        text1: "Error during signup",
      });
      setLoading(false);
    }
  };


  /**
   * CLEVER SOLUTION: Using WebView with Leaflet (OpenStreetMap) for map rendering
   * - No API keys needed at all for map rendering - uses OpenStreetMap tiles (100% free)
   * - Dynamically fetched Google Maps API key is ONLY used for reverse geocoding (getting address from coordinates)
   * - If geocoding API key fails, map still works perfectly - just location details won't auto-fill
   * - Users don't need to download app again if API keys change
   * - Leaflet is lightweight, fast, and doesn't require any native configuration
   */

  // Generate Leaflet map HTML with coordinates
  const getLeafletMapHTML = () => {
    const { latitude, longitude } = formData.location;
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
          // Initialize map with coordinates - zoomed in more (17 for better detail)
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
          
          // Add CartoDB Voyager tiles (closest to Google Maps style, no API key needed)
          L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '© OpenStreetMap contributors © CARTO',
            subdomains: 'abcd',
            maxZoom: 19
          }).addTo(map);
          
          // Add draggable marker - explicitly enable dragging
          let marker = L.marker([${latitude}, ${longitude}], {
            draggable: true,
            riseOnHover: true
          }).addTo(map);
          
          // Ensure dragging is enabled
          marker.dragging.enable();
          
          marker.bindPopup('Your Location<br>Drag to adjust', {
            closeOnClick: false,
            autoClose: false,
            closeButton: false
          }).openPopup();
          
          // Auto-close popup after 5 seconds
          setTimeout(function() {
            marker.closePopup();
          }, 5000);
          
          // Make marker icon more prominent for easier dragging (after icon is loaded)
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
          
          // Track marker drag state
          let isDraggingMarker = false;
          let lastPanTime = 0;
          
          // Handle marker drag events - manually pan map to keep marker centered
          marker.on('dragstart', function(e) {
            console.log('Marker drag started');
            isDraggingMarker = true;
            marker.closePopup();
          });
          
          marker.on('drag', function(e) {
            // Keep marker centered in viewport during drag
            const position = e.target.getLatLng();
            const now = Date.now();
            
            // Throttle panning to avoid performance issues (pan every 16ms for smoother following)
            if (now - lastPanTime > 16) {
              // Use setView to center map on marker position (more reliable than panTo)
              map.setView(position, map.getZoom(), { animate: false });
              lastPanTime = now;
            }
          });
          
          // Handle marker drag end - send coordinates to React Native
          marker.on('dragend', function(e) {
            isDraggingMarker = false;
            const position = e.target.getLatLng();
            const lat = position.lat;
            const lng = position.lng;
            console.log('Marker dragged to:', lat, lng);
            
            // Center map on the final marker position (already centered from drag event)
            // Just ensure it's properly centered
            map.setView([lat, lng], map.getZoom());
            
            // Show popup after a brief delay
            setTimeout(function() {
              marker.setPopupContent('Location updated!<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
            }, 100);
            
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'markerMoved',
              latitude: lat,
              longitude: lng
            }));
          });
          
          // Handle map click - move marker on click (but not when dragging marker)
          map.on('click', function(e) {
            if (!isDraggingMarker) {
              const lat = e.latlng.lat;
              const lng = e.latlng.lng;
              marker.setLatLng([lat, lng]);
              
              // Center map on the clicked location with smooth animation
              map.panTo([lat, lng], {
                animate: true,
                duration: 0.3
              });
              
              // Wait a bit for pan animation, then show popup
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
          
          // Notify React Native that map is ready
          map.whenReady(function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'mapReady'
            }));
          });
          
          // Update marker position when coordinates change externally (manual input)
          function updateMarker(lat, lng) {
            marker.setLatLng([lat, lng]);
            // Center map on the new marker position with smooth animation
            map.panTo([lat, lng], {
              animate: true,
              duration: 0.3
            });
            setTimeout(function() {
              marker.setPopupContent('Your Location<br>Lat: ' + lat.toFixed(6) + '<br>Lng: ' + lng.toFixed(6)).openPopup();
            }, 350);
          }
          
          // Listen for coordinate updates from React Native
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
        setFormData(prev => ({
          ...prev,
          location: { latitude: data.latitude, longitude: data.longitude }
        }));
        
        // Use dynamically fetched Google Maps API key for reverse geocoding
        if (gmapkey && data.type === 'markerMoved') {
          fetchLocationDetails(data.latitude, data.longitude);
        }
      } else if (data.type === 'mapReady') {
        console.log("Leaflet map is ready (using OpenStreetMap - no API key needed)");
      }
    } catch (error) {
      console.error("Error parsing WebView message:", error);
    }
  };

  // WebView will automatically update when key prop changes (coordinates change)
  // This handles both manual coordinate input and marker drag/map click

  return (
    <>
      {step === 1 ? (
        <ImageBackground
          source={require("../assets/images/firstpage.png")}
          style={styles.background}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardAvoidingView}
            keyboardVerticalOffset={0}
          >
            <ScrollView
              contentContainerStyle={styles.step1ScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View style={styles.container}>
            <View style={styles.headerRow}>
              <TouchableOpacity
                style={styles.backButtonTop}
                onPress={() => router.replace("/initialpage")}
              >
                <Ionicons name="arrow-back" size={24} color="#2C5E1A" />
              </TouchableOpacity>
              <Image
                source={require("../assets/images/logo.png")}
                style={styles.logo}
              />
              <View style={styles.userTypeBadge}>
                <Ionicons
                  name={userType === "Farmer" ? "leaf" : "storefront"}
                  size={16}
                  color="#2C5E1A"
                />
                <Text style={styles.userTypeText}>{userType}</Text>
              </View>
            </View>
            <Text style={styles.title}>Register</Text>
            <Text style={styles.subtitle}>Create your account</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color="green" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                value={formData.full_name}
                onChangeText={(text) => handleChange("full_name", text)}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="call" size={20} color="green" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Phone Number"
                value={formData.full_phone_number}
                keyboardType="phone-pad"
                onChangeText={(text) => handleChange("full_phone_number", text)}
              />
            </View>
            
            <View style={styles.inputContainer}>
              <MaterialIcons name="lock" size={22} color="green" style={styles.icon} />
              <TextInput
                placeholder="Enter Password"
                secureTextEntry={secureText}
                style={styles.input}
                value={formData.password}
                onChangeText={(text) => handleChange("password", text)}
              />
              <TouchableOpacity onPress={() => setSecureText(!secureText)}>
                <MaterialIcons
                  name={secureText ? "visibility-off" : "visibility"}
                  size={22}
                  color="gray"
                />
              </TouchableOpacity>
            </View>
            
            {formData.password.length > 0 && !validatePassword(formData.password) && (
              <View style={{ marginTop: 4 }}>
                <Text style={styles.errorText}>• Password must be At least 8 characters</Text>
                <Text style={styles.errorText}>• One lowercase letter</Text>
                <Text style={styles.errorText}>• And one digit</Text>
              </View>
            )}
            
            <TouchableOpacity 
              style={[styles.loginButton, !isStep1Valid() && styles.buttonDisabled]} 
              onPress={() => {
                // Validate step 1 fields
                if (!formData.full_name.trim()) {
                  Toast.show({
                    type: "error",
                    text1: "Full Name is required",
                    visibilityTime: 2000,
                  });
                  return;
                }
                if (!formData.full_phone_number.trim() || formData.full_phone_number.trim().length !== 10) {
                  Toast.show({
                    type: "error",
                    text1: "Phone Number must be 10 digits",
                    visibilityTime: 2000,
                  });
                  return;
                }
                if (!validatePassword(formData.password)) {
                  Toast.show({
                    type: "error",
                    text1: "Invalid Password",
                    text2: "Use 8+ chars with lowercase letter and one digit.",
                    visibilityTime: 2000,
                  });
                  return;
                }
                // All fields validated, proceed to step 2
                setStep(2);
              }}
              disabled={!isStep1Valid()}
            >
              <Text style={[styles.loginText, !isStep1Valid() && styles.buttonTextDisabled]}>Next</Text>
            </TouchableOpacity>

            <Text style={styles.signupText}>
              Already have an account?{" "}
              <Text style={styles.signupLink} onPress={() => router.push({
                pathname: "/signin",
                params: { type: userType },
              })}>
                Sign In
              </Text>
            </Text>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </ImageBackground>
      ) : (
        <View style={{ flex: 1 }}>
            <View style={styles.step2Header}>
              <TouchableOpacity
                style={styles.headerBackButton}
                onPress={() => router.replace("/initialpage")}
              >
                <Ionicons name="arrow-back" size={24} color="#2C5E1A" />
              </TouchableOpacity>
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle}>Enter Your Details</Text>
                <View style={styles.userTypeBadgeSmall}>
                  <Ionicons
                    name={userType === "Farmer" ? "leaf" : "storefront"}
                    size={14}
                    color="#2C5E1A"
                  />
                  <Text style={styles.userTypeTextSmall}>{userType}</Text>
                </View>
              </View>
            </View>
            <ScrollView 
              ref={scrollViewRef}
              style={styles.step2Container} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              scrollEnabled={true}
            >
              <TouchableWithoutFeedback>
                <View style={styles.formContainer}>
                  
                  {!gmapkey && gmapkeyLoaded && (
                    <View style={styles.warningBanner}>
                      <Ionicons name="warning" size={20} color="#856404" />
                      <Text style={styles.warningText}>
                        Google Maps API key not available. Coordinates will still work, but location details cannot be auto-filled.
                      </Text>
                    </View>
                  )}

                  {fetchingLocation && (
                    <View style={styles.infoBanner}>
                      <ActivityIndicator size="small" color="#004085" />
                      <Text style={styles.infoText}>
                        Fetching your location...
                      </Text>
                    </View>
                  )}

                  <View style={styles.inputWrapper}>
                    <Ionicons name="person-outline" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={styles.inputField}
                      placeholder="First Name"
                      value={formData.first_name}
                      onChangeText={(text) => handleChange("first_name", text)}
                    />
                  </View>
                  
                  <View style={styles.inputWrapper}>
                    <Ionicons name="person-outline" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={styles.inputField}
                      placeholder="Last Name"
                      value={formData.last_name}
                      onChangeText={(text) => handleChange("last_name", text)}
                    />
                  </View>

                  <TouchableOpacity style={styles.inputWrapper} onPress={openDatePicker}>
                    <Ionicons name="calendar" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={[styles.inputField, { color: formData.date_of_birth ? '#000' : '#999' }]}
                      placeholder="Date of Birth"
                      value={formData.date_of_birth}
                      editable={false}
                      pointerEvents="none"
                    />
                    <Ionicons name="calendar" size={20} color="gray" />
                  </TouchableOpacity>

                  <Modal
                    visible={showDatePicker}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => setShowDatePicker(false)}
                  >
                    <View style={styles.modalOverlay}>
                      <View style={styles.datePickerContainer}>
                        <Text style={styles.datePickerTitle}>Select Date of Birth</Text>
                        
                        <View style={styles.selectedDateContainer}>
                          <Text style={styles.selectedDateText}>
                            {`${String(selectedDay).padStart(2, '0')}-${String(selectedMonth + 1).padStart(2, '0')}-${selectedYear}`}
                          </Text>
                        </View>

                        <View style={styles.pickerContainer}>
                          <View style={styles.pickerColumn}>
                            <Text style={styles.pickerLabel}>Day</Text>
                            <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                              {generateDays().map((day) => (
                                <TouchableOpacity
                                  key={day}
                                  style={[styles.pickerItem, selectedDay === day && styles.selectedPickerItem]}
                                  onPress={() => setSelectedDay(day)}
                                >
                                  <Text style={[styles.pickerItemText, selectedDay === day && styles.selectedPickerItemText]}>
                                    {day}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>

                          <View style={styles.pickerColumn}>
                            <Text style={styles.pickerLabel}>Month</Text>
                            <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                              {generateMonths().map((month, index) => (
                                <TouchableOpacity
                                  key={index}
                                  style={[styles.pickerItem, selectedMonth === index && styles.selectedPickerItem]}
                                  onPress={() => setSelectedMonth(index)}
                                >
                                  <Text style={[styles.pickerItemText, selectedMonth === index && styles.selectedPickerItemText]}>
                                    {month}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>

                          <View style={styles.pickerColumn}>
                            <Text style={styles.pickerLabel}>Year</Text>
                            <ScrollView style={styles.pickerScroll} showsVerticalScrollIndicator={false}>
                              {generateYears().map((year) => (
                                <TouchableOpacity
                                  key={year}
                                  style={[styles.pickerItem, selectedYear === year && styles.selectedPickerItem]}
                                  onPress={() => setSelectedYear(year)}
                                >
                                  <Text style={[styles.pickerItemText, selectedYear === year && styles.selectedPickerItemText]}>
                                    {year}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          </View>
                        </View>

                        <View style={styles.modalButtons}>
                          <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={() => setShowDatePicker(false)}
                          >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.confirmButton}
                            onPress={confirmDate}
                          >
                            <Text style={styles.confirmButtonText}>Confirm</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </Modal>

                  <Text style={styles.mapInstructions}>
                    {gmapkey 
                      ? "Drag marker or tap map to select location" 
                      : "Tap map to select location"}
                  </Text>

                  <View style={styles.mapContainer}>
                    <WebView
                      ref={webViewRef}
                      key={`${formData.location.latitude}-${formData.location.longitude}`}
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
                        // Fallback: hide loading after WebView loads (even if mapReady message didn't fire)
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
                    <View style={styles.coordinatesContainer}>
                      <Text style={styles.coordinatesText}>
                        Lat: {formData.location.latitude.toFixed(6)}, Long: {formData.location.longitude.toFixed(6)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.inputWrapper}>
                    <Ionicons name="location" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={styles.inputField}
                      placeholder="Address"
                      value={formData.address}
                      onChangeText={(text) => handleChange("address", text)}
                      multiline
                    />
                  </View>

                  <View style={styles.inputWrapper}>
                    <Ionicons name="home" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={styles.inputField}
                      placeholder="Village/Town"
                      value={formData.village}
                      onChangeText={(text) => handleChange("village", text)}
                    />
                  </View>

                  {/* State Input */}
                  {stateCustomInput ? (
                    <View style={styles.inputWrapper}>
                      <Ionicons name="map" size={20} color="green" style={styles.icon} />
                      <TextInput
                        style={styles.inputField}
                        placeholder="State"
                        value={formData.state}
                        onChangeText={(text) => handleChange("state", text)}
                      />
                      <TouchableOpacity
                        onPress={() => {
                          setStateCustomInput(false);
                          handleStateModalOpen();
                        }}
                      >
                        <Ionicons name="close" size={20} color="gray" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity 
                      style={styles.inputWrapper}
                      onPress={handleStateModalOpen}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="map" size={20} color="green" style={styles.icon} />
                      <Text style={[styles.inputField, { color: formData.state ? '#000' : '#999' }]}>
                        {formData.state || "State"}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="gray" />
                    </TouchableOpacity>
                  )}

                  {/* City/District Input */}
                  {cityCustomInput ? (
                    <View style={styles.inputWrapper}>
                      <Ionicons name="business" size={20} color="green" style={styles.icon} />
                      <TextInput
                        style={styles.inputField}
                        placeholder="District"
                        value={formData.district}
                        onChangeText={(text) => handleChange("district", text)}
                      />
                      <TouchableOpacity
                        onPress={() => {
                          setCityCustomInput(false);
                          if (formData.state) {
                            handleCityModalOpen();
                          }
                        }}
                      >
                        <Ionicons name="close" size={20} color="gray" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity 
                      style={[styles.inputWrapper, !formData.state && styles.inputWrapperDisabled]}
                      onPress={handleCityModalOpen}
                      activeOpacity={0.7}
                      disabled={!formData.state}
                    >
                      <Ionicons name="business" size={20} color="green" style={styles.icon} />
                      <Text style={[styles.inputField, { color: formData.district ? '#000' : '#999' }]}>
                        {formData.district || "District"}
                      </Text>
                      <Ionicons name="chevron-down" size={20} color="gray" />
                    </TouchableOpacity>
                  )}

                  {/* State Selection Modal */}
                  <Modal
                    visible={showStateModal}
                    transparent={true}
                    animationType="slide"
                    onRequestClose={() => {
                      setShowStateModal(false);
                      setStateSearchText("");
                    }}
                  >
                    <TouchableWithoutFeedback
                      onPress={() => {
                        setShowStateModal(false);
                        setStateSearchText("");
                      }}
                    >
                      <View style={styles.bottomModalOverlay}>
                        <TouchableWithoutFeedback>
                          <View style={styles.bottomModalContainer}>
                            <View style={styles.bottomModalHandle} />
                            <View style={styles.bottomModalHeader}>
                              <Text style={styles.bottomModalTitle}>Select State</Text>
                              <TouchableOpacity
                                onPress={() => {
                                  setShowStateModal(false);
                                  setStateSearchText("");
                                }}
                                style={styles.modalCloseButton}
                              >
                                <Ionicons name="close" size={24} color="#2C5E1A" />
                              </TouchableOpacity>
                            </View>
                            
                            <View style={styles.modalSearchContainer}>
                              <Ionicons name="search" size={20} color="#666" style={styles.modalSearchIcon} />
                              <TextInput
                                style={styles.modalSearchInput}
                                placeholder="Search state..."
                                value={stateSearchText}
                                onChangeText={setStateSearchText}
                                autoFocus={false}
                              />
                            </View>

                            <ScrollView 
                              style={styles.bottomModalScrollView}
                              showsVerticalScrollIndicator={true}
                              keyboardShouldPersistTaps="handled"
                            >
                              {getFilteredStates().map((state, index) => (
                                <TouchableOpacity
                                  key={index}
                                  style={[
                                    styles.modalListItem,
                                    formData.state === state && styles.modalListItemSelected
                                  ]}
                                  onPress={() => handleStateModalSelect(state)}
                                >
                                  <Text style={[
                                    styles.modalListItemText,
                                    formData.state === state && styles.modalListItemTextSelected
                                  ]}>
                                    {state}
                                  </Text>
                                  {formData.state === state && (
                                    <Ionicons name="checkmark" size={20} color="#2C5E1A" />
                                  )}
                                </TouchableOpacity>
                              ))}
                              <TouchableOpacity
                                style={[
                                  styles.modalListItem,
                                  styles.modalListItemOther,
                                  stateCustomInput && styles.modalListItemSelected
                                ]}
                                onPress={() => handleStateModalSelect("Other")}
                              >
                                <Text style={[
                                  styles.modalListItemText,
                                  stateCustomInput && styles.modalListItemTextSelected
                                ]}>
                                  Other
                                </Text>
                                {stateCustomInput && (
                                  <Ionicons name="checkmark" size={20} color="#2C5E1A" />
                                )}
                              </TouchableOpacity>
                              {getFilteredStates().length === 0 && stateSearchText.trim() !== "" && (
                                <View style={styles.modalEmptyContainer}>
                                  <Text style={styles.modalEmptyText}>No states found</Text>
                                </View>
                              )}
                            </ScrollView>
                            {stateCustomInput && (
                              <View style={styles.modalCustomInputContainer}>
                                <Text style={styles.modalCustomInputLabel}>Enter State Name</Text>
                                <TextInput
                                  style={styles.modalCustomInput}
                                  placeholder="Enter state name..."
                                  value={formData.state}
                                  onChangeText={(text) => handleChange("state", text)}
                                  autoFocus={true}
                                />
                                <TouchableOpacity
                                  style={styles.modalCustomInputButton}
                                  onPress={() => {
                                    if (formData.state.trim()) {
                                      setShowStateModal(false);
                                      setStateSearchText("");
                                    } else {
                                      Toast.show({
                                        type: "error",
                                        text1: "Please enter a state name",
                                        visibilityTime: 2000,
                                      });
                                    }
                                  }}
                                >
                                  <Text style={styles.modalCustomInputButtonText}>Done</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        </TouchableWithoutFeedback>
                      </View>
                    </TouchableWithoutFeedback>
                  </Modal>

                  {/* City/District Selection Modal */}
                  <Modal
                    visible={showCityModal}
                    transparent={true}
                    animationType="slide"
                    onRequestClose={() => {
                      setShowCityModal(false);
                      setCitySearchText("");
                    }}
                  >
                    <TouchableWithoutFeedback
                      onPress={() => {
                        setShowCityModal(false);
                        setCitySearchText("");
                      }}
                    >
                      <View style={styles.bottomModalOverlay}>
                        <TouchableWithoutFeedback>
                          <View style={styles.bottomModalContainer}>
                            <View style={styles.bottomModalHandle} />
                            <View style={styles.bottomModalHeader}>
                              <Text style={styles.bottomModalTitle}>Select District</Text>
                              <TouchableOpacity
                                onPress={() => {
                                  setShowCityModal(false);
                                  setCitySearchText("");
                                }}
                                style={styles.modalCloseButton}
                              >
                                <Ionicons name="close" size={24} color="#2C5E1A" />
                              </TouchableOpacity>
                            </View>
                            
                            <View style={styles.modalSearchContainer}>
                              <Ionicons name="search" size={20} color="#666" style={styles.modalSearchIcon} />
                              <TextInput
                                style={styles.modalSearchInput}
                                placeholder="Search district..."
                                value={citySearchText}
                                onChangeText={setCitySearchText}
                                autoFocus={false}
                              />
                            </View>

                            <ScrollView 
                              style={styles.bottomModalScrollView}
                              showsVerticalScrollIndicator={true}
                              keyboardShouldPersistTaps="handled"
                            >
                              {getFilteredCities().map((city, index) => (
                                <TouchableOpacity
                                  key={index}
                                  style={[
                                    styles.modalListItem,
                                    formData.district === city && styles.modalListItemSelected
                                  ]}
                                  onPress={() => handleCityModalSelect(city)}
                                >
                                  <Text style={[
                                    styles.modalListItemText,
                                    formData.district === city && styles.modalListItemTextSelected
                                  ]}>
                                    {city}
                                  </Text>
                                  {formData.district === city && (
                                    <Ionicons name="checkmark" size={20} color="#2C5E1A" />
                                  )}
                                </TouchableOpacity>
                              ))}
                              {formData.state !== "Other" && (
                                <TouchableOpacity
                                  style={[
                                    styles.modalListItem,
                                    styles.modalListItemOther,
                                    cityCustomInput && styles.modalListItemSelected
                                  ]}
                                  onPress={() => handleCityModalSelect("Other")}
                                >
                                  <Text style={[
                                    styles.modalListItemText,
                                    cityCustomInput && styles.modalListItemTextSelected
                                  ]}>
                                    Other
                                  </Text>
                                  {cityCustomInput && (
                                    <Ionicons name="checkmark" size={20} color="#2C5E1A" />
                                  )}
                                </TouchableOpacity>
                              )}
                              {getFilteredCities().length === 0 && citySearchText.trim() !== "" && formData.state !== "Other" && (
                                <View style={styles.modalEmptyContainer}>
                                  <Text style={styles.modalEmptyText}>No districts found</Text>
                                </View>
                              )}
                            </ScrollView>
                            {cityCustomInput && (
                              <View style={styles.modalCustomInputContainer}>
                                <Text style={styles.modalCustomInputLabel}>Enter District Name</Text>
                                <TextInput
                                  style={styles.modalCustomInput}
                                  placeholder="Enter district name..."
                                  value={formData.district}
                                  onChangeText={(text) => handleChange("district", text)}
                                  autoFocus={true}
                                />
                                <TouchableOpacity
                                  style={styles.modalCustomInputButton}
                                  onPress={() => {
                                    if (formData.district.trim()) {
                                      setShowCityModal(false);
                                      setCitySearchText("");
                                    } else {
                                      Toast.show({
                                        type: "error",
                                        text1: "Please enter a district name",
                                        visibilityTime: 2000,
                                      });
                                    }
                                  }}
                                >
                                  <Text style={styles.modalCustomInputButtonText}>Done</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        </TouchableWithoutFeedback>
                      </View>
                    </TouchableWithoutFeedback>
                  </Modal>

                  <View style={styles.inputWrapper}>
                    <Ionicons name="mail" size={20} color="green" style={styles.icon} />
                    <TextInput
                      style={styles.inputField}
                      placeholder="Pincode"
                      value={formData.pincode}
                      keyboardType="numeric"
                      onChangeText={(text) => handleChange("pincode", text)}
                    />
                  </View>

                  <View style={styles.buttonRow}>
                    <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
                      <Text style={styles.buttonText}>Back</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.registerButton, loading && styles.buttonDisabled]}
                      onPress={handleSignup}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.buttonText}>Register</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </ScrollView>
          </View>
      )}
    </>
  );
};

export default Signup;

const styles = StyleSheet.create({
  background: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  step1ScrollContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingBottom: 0,
  },
  errorText: {
    color: "red",
    fontSize: 12,
    lineHeight: 16,
  },
  container: {
    backgroundColor: "white",
    width: "100%",
    padding: 20,
    borderTopLeftRadius: 40,
    alignItems: "center",
    elevation: 5,
    minHeight: 400,
  },
  logo: {
    width: 100,
    height: 100,
    resizeMode: "contain",
    position: "absolute",
    left: "50%",
    marginLeft: -50,
    zIndex: 0,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#2C5E1A",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#555",
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    width: "100%",
    paddingHorizontal: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
  },
  loginButton: {
    backgroundColor: "#2C5E1A",
    paddingVertical: 12,
    borderRadius: 10,
    width: "100%",
    alignItems: "center",
    marginBottom: 15,
  },
  loginText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  signupText: {
    fontSize: 16,
    color: "#555",
  },
  signupLink: {
    fontWeight: "bold",
    color: "#2C5E1A",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 20,
    paddingHorizontal: 10,
    position: "relative",
    minHeight: 100,
  },
  backButtonTop: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    padding: 8,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
  },
  step2Header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 15,
    paddingVertical: 15,
    paddingTop: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerBackButton: {
    marginRight: 15,
    padding: 5,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2C5E1A",
    flex: 1,
  },
  userTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#2C5E1A",
    zIndex: 1,
  },
  userTypeText: {
    marginLeft: 5,
    fontSize: 11,
    fontWeight: "600",
    color: "#2C5E1A",
  },
  userTypeBadgeSmall: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C5E1A",
    marginLeft: 10,
  },
  userTypeTextSmall: {
    marginLeft: 5,
    fontSize: 10,
    fontWeight: "600",
    color: "#2C5E1A",
  },
  step2Container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  formContainer: {
    backgroundColor: "#fff",
    padding: 20,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 15,
    height: 50,
  },
  inputWrapperDisabled: {
    opacity: 0.5,
  },
  inputField: {
    flex: 1,
    padding: 0,
    fontSize: 16,
  },
  mapInstructions: {
    textAlign: "center",
    color: "#666",
    marginBottom: 10,
    fontStyle: "italic",
    fontSize: 13,
  },
  mapContainer: {
    height: 300,
    borderRadius: 10,
    marginBottom: 15,
    overflow: 'hidden',
    backgroundColor: "#E8F5E9",
    position: 'relative',
  },
  map: {
    width: "100%",
    height: "100%",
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
  coordinatesContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 8,
  },
  coordinatesText: {
    color: 'white',
    fontSize: 12,
    textAlign: 'center',
  },
  manualCoordinatesContainer: {
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
  },
  manualCoordinatesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C5E1A',
    marginBottom: 10,
  },
  coordinateInputRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  coordinateInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 45,
  },
  coordinateInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
    marginLeft: 8,
  },
  fetchLocationButton: {
    backgroundColor: '#2C5E1A',
    borderRadius: 8,
    width: 45,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 30,
  },
  backButton: {
    backgroundColor: "#757575",
    padding: 15,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    marginRight: 10,
  },
  registerButton: {
    backgroundColor: "#2C5E1A",
    padding: 15,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    marginLeft: 10,
  },
  buttonDisabled: {
    backgroundColor: "#E8F5E9",
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  buttonTextDisabled: {
    color: "#999",
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff3cd",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderColor: "#ffeaa7",
    borderWidth: 1,
  },
  warningText: {
    color: "#856404",
    marginLeft: 8,
    fontSize: 14,
    flex: 1,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#cce5ff",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    borderColor: "#b8daff",
    borderWidth: 1,
  },
  infoText: {
    color: "#004085",
    marginLeft: 8,
    fontSize: 14,
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  datePickerContainer: {
    backgroundColor: "white",
    borderRadius: 15,
    padding: 20,
    width: "100%",
    maxWidth: 400,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  datePickerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2C5E1A",
    textAlign: "center",
    marginBottom: 20,
  },
  selectedDateContainer: {
    backgroundColor: "#E8F5E9",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  selectedDateText: {
    fontSize: 16,
    color: "#2C5E1A",
    fontWeight: "bold",
    textAlign: "center",
  },
  pickerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    height: 200,
    gap: 5,
  },
  pickerColumn: {
    flex: 1,
  },
  pickerLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#2C5E1A",
    textAlign: "center",
    marginBottom: 5,
  },
  pickerScroll: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#fafafa",
  },
  pickerItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  selectedPickerItem: {
    backgroundColor: "#2C5E1A",
  },
  pickerItemText: {
    fontSize: 12,
    textAlign: "center",
    color: "#333",
  },
  selectedPickerItemText: {
    color: "white",
    fontWeight: "bold",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cancelButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
    flex: 1,
    marginRight: 10,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#555",
    fontWeight: "bold",
    fontSize: 16,
  },
  confirmButton: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#2C5E1A",
    flex: 1,
    marginLeft: 10,
    alignItems: "center",
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
  bottomModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  bottomModalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bottomModalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#ccc',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  bottomModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  bottomModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C5E1A',
    flex: 1,
  },
  bottomModalScrollView: {
    maxHeight: Dimensions.get('window').height * 0.6,
  },
  selectionModalContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C5E1A',
  },
  modalCloseButton: {
    padding: 5,
  },
  modalSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    margin: 15,
    marginBottom: 10,
    borderRadius: 10,
    paddingHorizontal: 15,
    height: 45,
  },
  modalSearchIcon: {
    marginRight: 10,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
  },
  modalScrollView: {
    flex: 1,
    maxHeight: 400,
  },
  modalListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalListItemSelected: {
    backgroundColor: '#E8F5E9',
  },
  modalListItemText: {
    fontSize: 16,
    color: '#333',
  },
  modalListItemTextSelected: {
    color: '#2C5E1A',
    fontWeight: '600',
  },
  modalEmptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  modalEmptyText: {
    fontSize: 16,
    color: '#999',
  },
  modalListItemOther: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginTop: 5,
  },
  modalCustomInputContainer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  modalCustomInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C5E1A',
    marginBottom: 10,
  },
  modalCustomInput: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 15,
  },
  modalCustomInputButton: {
    backgroundColor: '#2C5E1A',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  modalCustomInputButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});