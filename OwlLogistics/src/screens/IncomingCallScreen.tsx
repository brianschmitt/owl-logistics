import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CallInvite } from '@twilio/voice-react-native-sdk';
import { RootStackParamList } from '../types/types';
import {
  getCallInvite,
  clearCallInvite,
  setActiveCall,
} from '../utils/voiceClient';

const { width } = Dimensions.get('window');

export default function IncomingCallScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'IncomingCall'>>();
  const { callerName } = route.params;

  const inviteRef = useRef<CallInvite | null>(getCallInvite());

  useEffect(() => {
    const invite = inviteRef.current;
    if (!invite) {
      navigation.goBack();
      return;
    }

    // Handle if the caller hangs up before we answer
    const onCancelled = () => {
      console.log('Call cancelled by caller');
      clearCallInvite();
      if (navigation.canGoBack()) navigation.goBack();
    };

    invite.on(CallInvite.Event.Cancelled, onCancelled);

    return () => {
      invite.removeAllListeners(CallInvite.Event.Cancelled);
    };
  }, []);

  const handleAccept = async () => {
    const invite = inviteRef.current;
    if (!invite) return;

    try {
      // 1. Accept the call via Twilio SDK
      const call = await invite.accept();

      // 2. Clear invite, Set Active Call
      clearCallInvite();
      setActiveCall(call);

      // 3. Navigate to Active Call (Replace replaces the current screen so they can't go back to ringing)
      navigation.replace('ActiveCall', { recipientName: callerName });
    } catch (error) {
      console.error('Failed to accept call', error);
      navigation.goBack();
    }
  };

  const handleReject = async () => {
    const invite = inviteRef.current;
    if (invite) {
      await invite.reject();
      clearCallInvite();
    }
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.label}>Incoming Call...</Text>
          <Text style={styles.caller}>{callerName}</Text>
        </View>

        <View style={styles.actions}>
          {/* Reject Button */}
          <TouchableOpacity style={styles.rejectBtn} onPress={handleReject}>
            <Text style={styles.btnText}>Decline</Text>
          </TouchableOpacity>

          {/* Accept Button */}
          <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
            <Text style={styles.btnText}>Accept</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121C2D',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  header: {
    alignItems: 'center',
    marginTop: 40,
  },
  label: {
    color: '#8891AA',
    fontSize: 18,
    marginBottom: 10,
    letterSpacing: 1,
  },
  caller: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: width * 0.8,
    marginBottom: 40,
  },
  acceptBtn: {
    width: 140,
    height: 70,
    backgroundColor: '#34C759',
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  rejectBtn: {
    width: 140,
    height: 70,
    backgroundColor: '#FF3B30',
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  btnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});
