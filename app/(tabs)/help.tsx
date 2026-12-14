import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Linking,
  SafeAreaView,
  ActivityIndicator,
  StatusBar,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import server from '@/server';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface HelplineItem {
  id: string;
  type: string;
  attributes: {
    phone_number: number;
    region: string;
    created_at: string;
    updated_at: string;
  };
}

const HelplineScreen: React.FC = () => {
  const [helplines, setHelplines] = useState<HelplineItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigation = useNavigation();

  const fetchHelplines = async () => {
    try {
      setIsLoading(true);
      const token = await AsyncStorage.getItem('authToken');
      const response = await fetch(`${server}/helpline_numbers`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          token: token || '',
        },
      });
      const json = await response.json();
      setHelplines(json.data || []);
    } catch (error) {
      console.error('Failed to fetch helpline numbers:', error);
      setHelplines([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch helplines when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchHelplines();
    }, [])
  );

  const handleCall = (phone: number) => {
    const callUrl = `tel:${phone}`;
    Linking.openURL(callUrl).catch((err) => {
      console.error('Error making call', err);
      Alert.alert('Error', 'Unable to make a call');
    });
  };

  const handleWhatsApp = (phone: number) => {
    // Format phone number for WhatsApp (remove + if present and ensure it starts with country code)
    const formattedPhone = phone.toString().replace(/^\+/, '');
    const whatsappUrl = `whatsapp://send?phone=${formattedPhone}`;
    
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(whatsappUrl);
        } else {
          Alert.alert('WhatsApp not installed', 'Please install WhatsApp to use this feature');
        }
      })
      .catch((err) => {
        console.error('Error opening WhatsApp', err);
        Alert.alert('Error', 'Unable to open WhatsApp');
      });
  };

  const renderHelpline = ({ item }: { item: HelplineItem }) => {
    const { region, phone_number } = item.attributes;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="location-outline" size={20} color="#2F855A" style={styles.locationIcon} />
          <View style={styles.cardInfo}>
            <Text style={styles.region}>{region}</Text>
            <Text style={styles.phone}>{phone_number}</Text>
          </View>
        </View>
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.callButton]} 
            onPress={() => handleCall(phone_number)}
          >
            <Ionicons name="call" size={18} color="#ffffff" />
            <Text style={styles.buttonText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.whatsappButton]} 
            onPress={() => handleWhatsApp(phone_number)}
          >
            <Ionicons name="logo-whatsapp" size={18} color="#ffffff" />
            <Text style={styles.buttonText}>WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="call-outline" size={64} color="#CBD5E0" />
      <Text style={styles.emptyTitle}>No Helpline Numbers Available</Text>
      <Text style={styles.emptySubtitle}>
        There are currently no helpline numbers to display. Please check back later.
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E6F4EA" />
      {/* Header */}
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color="#2F855A" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Help</Text>
      </View>
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2F855A" />
          <Text>Fetching contacts....</Text>
        </View>
      ) : (
        <FlatList
          style={styles.listStyle}
          data={helplines}
          keyExtractor={(item) => item.id}
          renderItem={renderHelpline}
          contentContainerStyle={helplines?.length === 0 ? styles.emptyListContainer : styles.list}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={true}
        />
      )}
      <View style={{height: 100}} ></View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#E6F4EA',
    borderBottomWidth: 1,
    borderBottomColor: '#D1E7DD',
  },
  backBtn: {
    marginRight: 10,
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2F855A',
  },
  subHeading: {
    fontSize: 15,
    textAlign: 'center',
    color: '#4A5568',
    marginVertical: 12,
    paddingHorizontal: 20,
  },
  listStyle: {
    marginTop: 15,
    flex: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 8,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#E6F4EA',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationIcon: {
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
  },
  region: {
    fontSize: 17,
    fontWeight: '600',
    color: '#2F855A',
  },
  phone: {
    fontSize: 15,
    color: '#4A5568',
    marginTop: 2,
  },
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 8,
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  callButton: {
    backgroundColor: '#2F855A',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2D3748',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#718096',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default HelplineScreen;