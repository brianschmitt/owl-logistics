import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Linking,
} from 'react-native';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { Order, RootStackParamList } from '../types/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PreflightTest } from '@twilio/voice-react-native-sdk';
import { setActiveCall } from '../utils/voiceClient';
import { orderService } from '../services/orderService';
import { voiceBackendService } from '../services/voiceBackendService';
import { voice } from '../utils/voiceClient';
import { eventService } from '../services/eventService';

export default function DeliveryDetailsScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'DeliveryDetails'>>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState('');

  useFocusEffect(
    useCallback(() => {
      setIsCalling(false);
      setCallStatus('');
    }, []),
  );

  useEffect(() => {
    fetchOrderDetails();
  }, []);

  useEffect(() => {
    fetchOrderDetails();
  }, []);

  const fetchOrderDetails = async () => {
    try {
      const data = await orderService.getOrderDetails(orderId);
      setOrder(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Handler for Method 1 (Driver Dials Proxy)
  const callViaDialer = (proxyNumber: string) => {
    const url = `tel:${proxyNumber}`;
    Linking.openURL(url);
  };

  // Handler for Method 2 (Server Calls Driver)
  const callViaCallback = async () => {
    try {
      setCallStatus('Requesting Call...');
      await voiceBackendService.initiateCallback(orderId);
      Alert.alert(
        'Calling You',
        'Twilio is dialing your number. Please answer to connect to the customer.',
      );
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setCallStatus('');
    }
  };

  const handleCallCustomer = async () => {
    if (!order?.customer?.phone_number) return;

    eventService.log('CALL_BUTTON_PRESSED', { order_id: orderId });

    try {
      setIsCalling(true);
      setCallStatus('Initializing...');

      // Get Token & Proxy Info
      const { accessToken, proxyNumber } =
        await voiceBackendService.getVoiceToken();

      // Check Network
      const isNetworkGood = await runPreflightCheck(accessToken);
      const forcePSTN = true;

      if (isNetworkGood && !forcePSTN) {
        // VoIP (Original Happy Path)
        setCallStatus('Dialing VoIP...');
        const call = await voice.connect(accessToken, {
          params: { callee: order.customer.phone_number ?? '' },
        });
        setActiveCall(call);

        setIsCalling(false);
        setCallStatus('');

        navigation.navigate('ActiveCall', {
          recipientName: order.customer.full_name || 'Customer',
        });
      } else {
        // --- NETWORK POOR: FALLBACK OPTIONS ---
        setCallStatus('');

        Alert.alert(
          'Poor Connection',
          'Your data connection is unstable. How would you like to connect?',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => setIsCalling(false),
            },
            {
              text: 'Make Outbound Call (via Dialer)',
              onPress: () => {
                callViaDialer(proxyNumber);
                setIsCalling(false);
              },
            },
            {
              text: 'Call Me Back',
              onPress: () => {
                callViaCallback();
                setIsCalling(false);
              },
            },
          ],
        );
      }
    } catch (error: any) {
      Alert.alert('Call Failed', error.message);
      setIsCalling(false);
      setCallStatus('');
    }
  };

  const runPreflightCheck = async (token: string): Promise<boolean> => {
    return new Promise(async resolve => {
      try {
        const preflight = await voice.runPreflight(token);

        // If it fails or takes too long (e.g. 5 seconds), assume bad network and fallback
        const timeout = setTimeout(() => {
          console.log('Preflight timed out - falling back');
          preflight.stop();
          resolve(false);
        }, 5000);

        preflight.on(PreflightTest.Event.Completed, report => {
          clearTimeout(timeout);
          console.log('Preflight Report:', JSON.stringify(report, null, 2));

          // Logic: If Quality is 'excellent' or 'great' or 'good', use VoIP.
          // If 'fair', 'degraded', or unknown, use PSTN.
          if (
            report.callQuality === PreflightTest.CallQuality.Excellent ||
            report.callQuality === PreflightTest.CallQuality.Great ||
            report.callQuality === PreflightTest.CallQuality.Good
          ) {
            eventService.log('CALL_PREFLIGHT_GOOD', report);
            resolve(true);
          } else {
            eventService.log('CALL_PREFLIGHT_POOR', report);
            console.log('Call quality insufficient:', report.callQuality);
            resolve(false);
          }
        });

        preflight.on(PreflightTest.Event.Failed, error => {
          clearTimeout(timeout);
          console.warn('Preflight Failed:', error);
          resolve(false); // Fallback on error
        });
      } catch (e) {
        console.error('Preflight Exception', e);
        resolve(false);
      }
    });
  };

  // --- SMS LOGIC ---
  const handleMessageCustomer = () => {
    eventService.log('MSG_BUTTON_PRESSED', { order_id: orderId });
    navigation.navigate('Chat', { orderId: orderId });
  };

  if (loading) return <ActivityIndicator style={styles.loader} size="large" />;
  if (!order)
    return (
      <View style={styles.container}>
        <Text>Order not found.</Text>
      </View>
    );

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>CUSTOMER</Text>
        <Text style={styles.value}>{order.customer?.full_name}</Text>

        <Text style={styles.label}>ADDRESS</Text>
        <Text style={styles.value}>{order.dropoff_address}</Text>

        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>{order.status?.toUpperCase()}</Text>
        </View>
      </View>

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
            isCalling && styles.disabled,
          ]}
          onPress={handleCallCustomer}
          disabled={isCalling}
        >
          <Text style={styles.buttonText}>
            {isCalling ? callStatus : 'Call Customer'}
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.reportLink}
          onPress={() => navigation.navigate('Report', { orderId })}
        >
          <Text style={styles.reportText}>View Compliance Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 20 },
  loader: { flex: 1 },
  card: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  label: { color: '#8891AA', fontSize: 12, fontWeight: 'bold', marginTop: 12 },
  value: { color: '#121C2D', fontSize: 18, fontWeight: '500' },
  statusContainer: {
    alignSelf: 'flex-start',
    marginTop: 15,
    backgroundColor: '#EBF4FF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  statusText: { color: '#0263E0', fontWeight: 'bold', fontSize: 12 },
  actions: { flexDirection: 'row', gap: 12 },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageButton: { backgroundColor: '#8891AA' },
  callButton: { backgroundColor: '#0263E0' },
  disabled: { opacity: 0.7 },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  reportLink: { marginTop: 20, alignItems: 'center' },
  reportText: { color: '#8891AA', textDecorationLine: 'underline' },
});
