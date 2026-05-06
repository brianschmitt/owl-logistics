import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import {
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useOrders } from '../hooks/useOrders';
import { useVoice } from '../hooks/useVoice';
import { usePreflight } from '../hooks/usePreflight';
import { RootStackParamList } from '../types';
import { colors, fontSize, spacing, radius } from '../theme';
import demoConfig from '../config/demo.json';

export default function DeliveryDetailsScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'DeliveryDetails'>>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orderId } = route.params;

  const { selectedOrder, selectOrder } = useOrders();
  const { makeCall, isCallActive } = useVoice();
  const networkQuality = usePreflight();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    selectOrder(orderId);
    setLoading(false);
  }, [orderId, selectOrder]);

  const handleCallCustomer = async () => {
    if (!selectedOrder?.customer?.phone) return;
    const result = await makeCall(orderId, selectedOrder.customer.name || 'Customer');
    if (result.navigateTo === 'ActiveCall' && result.recipientName) {
      navigation.navigate('ActiveCall', { recipientName: result.recipientName });
    }
  };

  const handleMessageCustomer = () => {
    navigation.navigate('Chat', { orderId });
  };

  if (loading) return <ActivityIndicator style={styles.loader} size="large" />;
  if (!selectedOrder)
    return (
      <View style={styles.container}>
        <Text>Order not found.</Text>
      </View>
    );

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.companyName}>{(demoConfig as any).company?.name}</Text>

        <Text style={styles.label}>CUSTOMER</Text>
        <Text style={styles.value}>{selectedOrder.customer?.name}</Text>

        <Text style={styles.label}>ADDRESS</Text>
        <Text style={styles.value}>{selectedOrder.dropoff_address}</Text>

        {selectedOrder.delivery_type && (
          <>
            <Text style={styles.label}>DELIVERY TYPE</Text>
            <Text style={styles.value}>{selectedOrder.delivery_type}</Text>
          </>
        )}

        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>{selectedOrder.status?.toUpperCase()}</Text>
        </View>
      </View>

      {networkQuality === 'poor' && (
        <Text style={styles.networkWarning}>Poor network -- call may use PSTN fallback</Text>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.button, styles.messageButton]}
          onPress={handleMessageCustomer}
        >
          <Text style={styles.buttonText}>Message</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.callButton,
            isCallActive && styles.disabled,
          ]}
          onPress={handleCallCustomer}
          disabled={isCallActive}
        >
          <Text style={styles.buttonText}>
            {isCallActive ? 'Connecting...' : 'Call Customer'}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.reportLink}
          onPress={() => navigation.navigate('EventLog')}
        >
          <Text style={styles.reportText}>View Event Log</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.xl },
  loader: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.lg,
    marginBottom: spacing.xl,
  },
  companyName: { fontSize: fontSize.sm, color: colors.textTertiary, marginBottom: spacing.sm },
  label: { color: colors.textSecondary, fontSize: fontSize.sm, fontWeight: 'bold', marginTop: spacing.md },
  value: { color: colors.text, fontSize: fontSize.lg, fontWeight: '500' },
  statusContainer: {
    alignSelf: 'flex-start',
    marginTop: spacing.lg,
    backgroundColor: colors.primaryLight,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.xl,
  },
  statusText: { color: colors.primary, fontWeight: 'bold', fontSize: fontSize.sm },
  networkWarning: { color: colors.danger, fontSize: fontSize.sm, marginBottom: spacing.md, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: spacing.md },
  button: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageButton: { backgroundColor: colors.textSecondary },
  callButton: { backgroundColor: colors.primary },
  disabled: { opacity: 0.7 },
  buttonText: { color: colors.surface, fontWeight: 'bold', fontSize: fontSize.md },
  reportLink: { marginTop: spacing.xl, alignItems: 'center' },
  reportText: { color: colors.textSecondary, textDecorationLine: 'underline' },
});
