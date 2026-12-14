import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Modal,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ProductScreen from '../components/merchant/merchantproduct';
import InventoryScreen from '../components/merchant/inventoryscreen';
import OrderScreen from '../components/merchant/orderscreen';

const { width, height } = Dimensions.get('window');

interface DrawerItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  isActive: boolean;
  onPress: () => void;
}

const DrawerItem: React.FC<DrawerItemProps> = ({ icon, title, isActive, onPress }) => (
  <TouchableOpacity
    style={[styles.drawerItem, isActive && styles.activeDrawerItem]}
    onPress={onPress}
  >
    <Ionicons
      name={icon}
      size={24}
      color={isActive ? '#ffffff' : '#2d5016'}
      style={styles.drawerIcon}
    />
    <Text style={[styles.drawerItemText, isActive && styles.activeDrawerItemText]}>
      {title}
    </Text>
  </TouchableOpacity>
);

const TraderLayout: React.FC = () => {
  const router = useRouter();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState('products');

  const drawerItems = [
    { id: 'products', icon: 'storefront-outline' as const, title: 'Products' },
  ];

  const handleMenuPress = () => {
    setIsDrawerOpen(true);
  };

  const handleDrawerItemPress = (screenId: string) => {
    setActiveScreen(screenId);
    setIsDrawerOpen(false);
  };

  // Logout function
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.clear();
            // Navigate to home screen after logout
            router.replace("/");
          } catch (error) {
            console.error("Error clearing AsyncStorage:", error);
            Alert.alert("Error", "Failed to logout. Please try again.");
          }
        },
      },
    ]);
  };

  const renderScreen = () => {
    switch (activeScreen) {
      case 'products':
        return <ProductScreen onMenuPress={handleMenuPress} />;
      case 'orders':
        return <OrderScreen/>;
      case 'inventory':
        return<InventoryScreen />;
      default:
        return <ProductScreen onMenuPress={handleMenuPress} />;
    }
  };

  return (
    <View style={styles.container}>
      {/* Main Content - Full Screen */}
      <View style={styles.fullScreenContent}>
        {renderScreen()}
      </View>


      {/* Drawer Modal */}
      <Modal
        visible={isDrawerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setIsDrawerOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.drawer}>
            {/* Drawer Header */}
            <View style={styles.drawerHeader}>
              <View style={styles.drawerHeaderContent}>
                <Ionicons name="storefront" size={32} color="#ffffff" />
                <Text style={styles.drawerHeaderTitle}>Agrimystic</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setIsDrawerOpen(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Drawer Items */}
            <ScrollView style={styles.drawerContent}>
              {drawerItems.map((item) => (
                <DrawerItem
                  key={item.id}
                  icon={item.icon}
                  title={item.title}
                  isActive={activeScreen === item.id}
                  onPress={() => handleDrawerItemPress(item.id)}
                />
              ))}
              
              {/* Divider */}
              <View style={styles.divider} />
              
              {/* Additional Options */}
              <DrawerItem
                icon="log-out-outline"
                title="Logout"
                isActive={false}
                onPress={() => {
                  setIsDrawerOpen(false);
                  handleLogout();
                }}
              />
            </ScrollView>
          </View>
          <TouchableOpacity 
            style={styles.modalBackground} 
            onPress={() => setIsDrawerOpen(false)}
            activeOpacity={1}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f8e8',
  },
  fullScreenContent: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  floatingMenuButton: {
    position: 'absolute',
    top: 10,
    right: 16,
    zIndex: 1000,
    backgroundColor: '#4a7c23', // Changed to light green
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  screenContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2d5016',
    marginBottom: 8,
  },
  screenSubtitle: {
    fontSize: 16,
    color: '#4a7c23',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  drawer: {
    width: width * 0.8,
    maxWidth: 320,
    backgroundColor: '#e8f5d8',
    height: height,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2d5016',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginTop: 24,
  },
  drawerHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginLeft: 12,
  },
  closeButton: {
    padding: 4,
  },
  drawerContent: {
    flex: 1,
    paddingVertical: 8,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginHorizontal: 8,
    marginVertical: 2,
    borderRadius: 8,
  },
  activeDrawerItem: {
    backgroundColor: '#4a7c23',
  },
  drawerIcon: {
    marginRight: 16,
  },
  drawerItemText: {
    fontSize: 16,
    color: '#2d5016',
    fontWeight: '500',
  },
  activeDrawerItemText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#c8e6c9',
    marginHorizontal: 20,
    marginVertical: 8,
  },
});

export default TraderLayout;