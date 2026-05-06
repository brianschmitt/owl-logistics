import { Platform } from 'react-native';
import { Voice, CallInvite } from '@twilio/voice-react-native-sdk';
import { TwilioError } from '@twilio/voice-react-native-sdk/lib/typescript/error';
import { voice } from './services/voiceService';
import { voiceBackendService } from './services/voiceBackendService';
import { useVoiceStore } from './stores/voiceStore';
import { useConversationsStore } from './stores/conversationsStore';
import { navigate } from './utils/navigationRef';

let listenersRegistered = false;

// On Fast Refresh, the module re-evaluates but voice SDK retains old listeners
if (__DEV__) {
  voice.removeAllListeners(Voice.Event.CallInvite);
  voice.removeAllListeners(Voice.Event.Error);
  listenersRegistered = false;
}

export async function boot(identity: string) {
  // iOS push registry
  if (Platform.OS === 'ios') {
    try {
      await voice.initializePushRegistry();
    } catch (e) {
      console.warn('[Boot] Push Registry init failed:', e);
    }
  }

  // Connect persistent Conversations client
  await useConversationsStore.getState().connect(identity);

  // Register for incoming calls (requires FCM -- expected to fail without google-services.json)
  useVoiceStore.getState().setRegistrationStatus('registering');
  try {
    const { token } = await voiceBackendService.getVoiceToken(identity);
    await voice.register(token);
    useVoiceStore.getState().setVoiceAvailable(true);
    useVoiceStore.getState().setRegistrationStatus('registered');
    console.log('[Boot] Voice registered');
  } catch (e: any) {
    const msg = e?.message || '';
    const isFcmError = msg.includes('Network request failed') || msg.includes('FCM');
    if (isFcmError) {
      // FCM not configured -- outbound calls still work, only inbound push is unavailable
      useVoiceStore.getState().setVoiceAvailable(true);
      useVoiceStore.getState().setRegistrationStatus('registered');
      console.log('[Boot] Voice available (outbound only -- FCM not configured for inbound push)');
    } else {
      useVoiceStore.getState().setRegistrationStatus('error', msg);
      console.warn('[Boot] Voice registration failed:', e);
    }
  }

  // Set up voice event listeners (only once)
  if (!listenersRegistered) {
    voice.on(Voice.Event.CallInvite, (callInvite: CallInvite) => {
      console.log('[Boot] Incoming call invite');
      useVoiceStore.getState().setCallInvite(callInvite);
      const customParams = callInvite.getCustomParameters();
      const callerName = customParams?.callerName || 'Customer';
      navigate('IncomingCall', { callerName });
    });

    voice.on(Voice.Event.Error, (error: TwilioError) => {
      console.error('[Boot] Voice error:', error);
    });

    listenersRegistered = true;
  }
}

export async function teardown(identity: string) {
  useConversationsStore.getState().disconnect();

  try {
    const { token } = await voiceBackendService.getVoiceToken(identity);
    await voice.unregister(token);
  } catch (e) {
    console.warn('[Boot] Unregister failed:', e);
  }

  voice.removeAllListeners(Voice.Event.CallInvite);
  voice.removeAllListeners(Voice.Event.Error);
  listenersRegistered = false;
  useVoiceStore.getState().setVoiceAvailable(false);
}
