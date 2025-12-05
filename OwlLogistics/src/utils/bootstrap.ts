import { Platform } from 'react-native';
import { voice } from './voiceClient';
import { voiceBackendService } from '../services/voiceBackendService';

/**
 * Initializes system-level listeners.
 * Should be called once when the App component mounts.
 */
export const bootstrapSystem = async () => {
  // 1. iOS requires explicit Push Registry initialization for VoIP
  if (Platform.OS === 'ios') {
    try {
      await voice.initializePushRegistry();
      console.log('[Bootstrap] Push Registry Initialized');
    } catch (e) {
      console.warn('[Bootstrap] Failed to init Push Registry:', e);
    }
  }
};

/**
 * Registers the device for incoming calls using the current user's credentials.
 * Should be called whenever a user successfully logs in or the session is restored.
 */
export const registerForCalls = async () => {
  try {
    console.log('[Bootstrap] Fetching Voice Token...');
    const { accessToken } = await voiceBackendService.getVoiceToken();

    await voice.register(accessToken);

    console.log('[Bootstrap] Voice Client Registered Successfully');
  } catch (e) {
    console.log('[Bootstrap] Voice Registration Failed - Inbound Calling will not work:', e);
  }
};

/**
 * Unregisters the device.
 * Should be called on Logout.
 */
export const unregisterForCalls = async () => {
  try {
    const { accessToken } = await voiceBackendService.getVoiceToken();
    await voice.unregister(accessToken);
    console.log('[Bootstrap] Voice Client Unregistered');
  } catch (e) {
    // If we can't get a token (e.g. network down), we can't unregister,
    // but we are logging out anyway so the token will eventually expire.
    console.warn('[Bootstrap] Voice Unregistration Failed:', e);
  }
};