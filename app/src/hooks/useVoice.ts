import { useCallback } from 'react';
import { Alert, Linking } from 'react-native';
import { useVoiceStore } from '../stores/voiceStore';
import { useAuthStore } from '../stores/authStore';
import { voiceBackendService } from '../services/voiceBackendService';
import { eventService } from '../services/eventService';
import { voice } from '../services/voiceService';
import { requestCallPermissions } from '../services/permissions';

export function useVoice() {
  const { activeCall, callState, setActiveCall, clearCall, setCallState, networkQuality } = useVoiceStore();
  const user = useAuthStore((s) => s.user);

  const makeCall = useCallback(async (orderId: string, customerName: string): Promise<{ navigateTo: 'ActiveCall' | 'none'; recipientName?: string }> => {
    const identity = user?.id || '';
    eventService.log('CALL_BUTTON_PRESSED', identity, { order_id: orderId });

    try {
      const hasPermission = await requestCallPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Microphone access is needed for voice calls.');
        return { navigateTo: 'none' };
      }

      setCallState('connecting');

      const { token: accessToken, proxyNumber } = await voiceBackendService.getVoiceToken(identity);
      const isNetworkGood = networkQuality === 'good' || networkQuality === 'unknown';

      if (isNetworkGood) {
        const call = await voice.connect(accessToken, {
          params: { To: orderId, From: identity },
        });
        setActiveCall(call);
        return { navigateTo: 'ActiveCall', recipientName: customerName };
      } else {
        setCallState('idle');
        return await new Promise((resolve) => {
          Alert.alert(
            'Poor Connection',
            'Your data connection is unstable. How would you like to connect?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => resolve({ navigateTo: 'none' }) },
              {
                text: 'Make Outbound Call (via Dialer)',
                onPress: () => {
                  Linking.openURL(`tel:${proxyNumber}`);
                  resolve({ navigateTo: 'none' });
                },
              },
              {
                text: 'Call Me Back',
                onPress: async () => {
                  try {
                    await voiceBackendService.initiateCallback(orderId, identity);
                    Alert.alert('Calling You', 'Twilio is dialing your number. Please answer to connect to the customer.');
                  } catch (error: any) {
                    Alert.alert('Error', error.message);
                  }
                  resolve({ navigateTo: 'none' });
                },
              },
            ],
          );
        });
      }
    } catch (error: any) {
      setCallState('idle');
      Alert.alert('Call Failed', error.message);
      return { navigateTo: 'none' };
    }
  }, [user, networkQuality, setActiveCall, setCallState]);

  const hangup = useCallback(() => {
    if (activeCall) {
      activeCall.disconnect();
    }
    clearCall();
  }, [activeCall, clearCall]);

  return {
    makeCall,
    hangup,
    callState,
    isCallActive: callState === 'connecting' || callState === 'connected',
  };
}

