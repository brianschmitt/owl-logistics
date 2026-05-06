import { Platform } from 'react-native';
import { voiceBackendService } from './voiceBackendService';

export const eventService = {
  async log(eventType: string, identity: string, payload: Record<string, any> = {}) {
    try {
      const meta = {
        platform: Platform.OS,
        os_version: Platform.Version,
        timestamp: new Date().toISOString(),
      };

      await voiceBackendService.logEvent(eventType, identity, { ...payload, ...meta });
    } catch (e) {
      console.warn('[EventService] Exception:', e);
    }
  },
};
