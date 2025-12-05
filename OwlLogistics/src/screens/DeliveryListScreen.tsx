import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../providers/AuthProvider';
import { Order, RootStackParamList } from '../types/types';
import { orderService } from '../services/orderService';
import { unregisterForCalls } from '../utils/bootstrap';

export default function DeliveryListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { signOut } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={confirmLogout}>
          <Text style={{ color: '#0263E0', fontWeight: '600' }}>Logout</Text>
        </TouchableOpacity>
      ),
    });

    fetchOrders();
  }, [navigation]);

  const confirmLogout = () => {
    Alert.alert('Log Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await unregisterForCalls();
          signOut();
        }
      }
    ]);
  };

  const fetchOrders = async () => {
    try {
      const data = await orderService.getDeliveries();
      setOrders(data);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('DeliveryDetails', { orderId: item.id })}
    >
      <View style={styles.header}>
        <Text style={styles.customerName}>{item.customer?.full_name || 'Unknown Customer'}</Text>
        <Text style={styles.status}>{item.status?.toUpperCase()}</Text>
      </View>
      <Text style={styles.addressLabel}>Dropoff:</Text>
      <Text style={styles.address}>{item.dropoff_address}</Text>
    </TouchableOpacity>
  );

  if (loading) return <ActivityIndicator style={styles.loader} size="large" />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Deliveries</Text>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 20 },
  loader: { flex: 1, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#121C2D' },
  list: { paddingBottom: 20 },
  card: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  customerName: { fontSize: 16, fontWeight: '600', color: '#121C2D' },
  status: { fontSize: 12, fontWeight: 'bold', color: '#0263E0', backgroundColor: '#EBF4FF', padding: 4, borderRadius: 4 },
  addressLabel: { fontSize: 12, color: '#8891AA', marginTop: 4 },
  address: { fontSize: 14, color: '#4B5671' },
});