import { useEffect, useRef, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CallInvite } from '@twilio/voice-react-native-sdk';
import { useVoiceStore } from '../stores/voiceStore';
import { RootStackParamList } from '../types';

export function useIncomingCall() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const callInvite = useVoiceStore((s) => s.callInvite);
  const clearCallInvite = useVoiceStore((s) => s.clearCallInvite);
  const setActiveCall = useVoiceStore((s) => s.setActiveCall);

  const inviteRef = useRef<CallInvite | null>(callInvite);

  useEffect(() => {
    const invite = inviteRef.current;
    if (!invite) {
      navigation.goBack();
      return;
    }

    const onCancelled = () => {
      clearCallInvite();
      if (navigation.canGoBack()) navigation.goBack();
    };

    invite.on(CallInvite.Event.Cancelled, onCancelled);
    return () => {
      invite.removeAllListeners(CallInvite.Event.Cancelled);
    };
  }, [clearCallInvite, navigation]);

  const accept = useCallback(async () => {
    const invite = inviteRef.current;
    if (!invite) return;

    try {
      const call = await invite.accept();
      clearCallInvite();
      setActiveCall(call);
      navigation.replace('ActiveCall', { recipientName: 'Customer' });
    } catch (error) {
      console.error('Failed to accept call', error);
      navigation.goBack();
    }
  }, [clearCallInvite, setActiveCall, navigation]);

  const reject = useCallback(async () => {
    const invite = inviteRef.current;
    if (invite) {
      await invite.reject();
      clearCallInvite();
    }
    navigation.goBack();
  }, [clearCallInvite, navigation]);

  return { accept, reject };
}
