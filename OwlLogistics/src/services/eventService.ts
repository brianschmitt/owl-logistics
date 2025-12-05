import { Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { voice } from '../utils/voiceClient';

export const eventService = {
  /**
   * Logs an event to the Supabase backend.
   *
   * @param eventType - A string identifier for the event (e.g., 'CALL_STARTED', 'ERROR_BOUNDARY')
   * @param payload - Any JSON object containing relevant data
   */
  async log(eventType: string, payload: Record<string, any> = {}) {
    try {
      // 1. Gather Context/Metadata automatically
      let voiceVersion = 'unknown';
      try {
        voiceVersion = await voice.getVersion();
      } catch (e) {
        // Voice SDK might not be ready, ignore
      }

      const meta = {
        platform: Platform.OS,
        os_version: Platform.Version,
        voice_sdk_version: voiceVersion,
        timestamp: new Date().toISOString(),
      };

      // 2. Send to Supabase Edge Function
      const { error } = await supabase.functions.invoke('log-event', {
        body: {
          type: eventType,
          payload,
          meta
        }
      });

      if (error) {
        console.warn('[EventService] Failed to send log:', error);
      }
    } catch (e) {
      console.warn('[EventService] Exception:', e);
    }
  }
};