import { supabase } from '../utils/supabaseClient';

export const voiceBackendService = {
  async getVoiceToken() {
    const { data, error } = await supabase.functions.invoke('get-token');
    if (error) throw error;
    return data;
  },

  async getConversation(orderId: string) {
    const { data, error } = await supabase.functions.invoke('manage-conversation', {
      body: { orderId }
    });
    if (error) throw error;
    return data;
  },

  async logEvent(type: string, payload: any, meta: any) {
    return await supabase.functions.invoke('log-event', {
      body: { type, payload, meta }
    });
  },

  async initiateCallback(orderId: string) {
    const { data, error } = await supabase.functions.invoke('initiate-callback', {
      body: { orderId }
    });
    if (error) throw error;
    return data;
  }
};