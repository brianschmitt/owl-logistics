import React, { useEffect, useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuthStore } from '../stores/authStore';
import { useVoiceStore } from '../stores/voiceStore';
import { useOrders } from '../hooks/useOrders';
import { teardown } from '../boot';
import { Order, RootStackParamList } from '../types';
import { colors, fontSize, spacing, radius } from '../theme';

export default function DeliveryListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { orders, refreshOrders } = useOrders();
  const registrationStatus = useVoiceStore((s) => s.registrationStatus);
  const registrationError = useVoiceStore((s) => s.registrationError);
  const [loading, setLoading] = useState(true);

  const confirmLogout = useCallback(() => {
    Alert.alert('Log Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          if (user) await teardown(user.id);
          logout();
        }
      }
    ]);
  }, [user, logout]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity onPress={confirmLogout}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Logout</Text>
        </TouchableOpacity>
      ),
    });

    refreshOrders();
    setLoading(false);
  }, [navigation, confirmLogout, refreshOrders]);

  const renderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('DeliveryDetails', { orderId: item.id })}
    >
      <View style={styles.header}>
        <Text style={styles.customerName}>{item.customer?.name || 'Unknown Customer'}</Text>
        <Text style={styles.status}>{item.status?.toUpperCase()}</Text>
      </View>
      {item.delivery_type && <Text style={styles.deliveryType}>{item.delivery_type}</Text>}
      <Text style={styles.addressLabel}>Dropoff:</Text>
      <Text style={styles.address}>{item.dropoff_address}</Text>
    </TouchableOpacity>
  );

  if (loading) return <ActivityIndicator style={styles.loader} size="large" />;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Deliveries</Text>
      {registrationStatus === 'registering' && (
        <Text style={styles.statusBanner}>Connecting to voice service...</Text>
      )}
      {registrationStatus === 'error' && (
        <Text style={[styles.statusBanner, styles.errorBanner]}>
          Voice unavailable: {registrationError}
        </Text>
      )}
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
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  loader: { flex: 1, justifyContent: 'center' },
  title: { fontSize: fontSize.xl, fontWeight: 'bold', marginBottom: spacing.xl, color: colors.text },
  list: { paddingBottom: spacing.xl },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  customerName: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  status: { fontSize: fontSize.sm, fontWeight: 'bold', color: colors.primary, backgroundColor: colors.primaryLight, padding: spacing.xs, borderRadius: radius.xl },
  deliveryType: { fontSize: fontSize.sm, color: colors.textTertiary, marginBottom: spacing.xs },
  addressLabel: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs },
  address: { fontSize: fontSize.body, color: colors.textTertiary },
  statusBanner: {
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: '#FDECEA',
    color: colors.danger,
  },
});
