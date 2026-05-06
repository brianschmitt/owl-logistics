import { getAuthToken } from './authService';
import { getBackendUrl } from './backendConfig';

export { getBackendUrl } from './backendConfig';

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    console.warn('[Backend] Request made without auth token');
  }
  return headers;
}

export const voiceBackendService = {
  async getVoiceToken(identity: string) {
    const res = await fetch(`${getBackendUrl()}/get-token`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ identity }),
    });
    if (!res.ok) throw new Error(`Token fetch failed: ${res.status}`);
    return res.json();
  },

  async getConversation(orderId: string) {
    const res = await fetch(`${getBackendUrl()}/manage-conversation`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ orderId }),
    });
    if (!res.ok) throw new Error(`Conversation fetch failed: ${res.status}`);
    return res.json();
  },

  async getConversationsToken(identity: string, orderId?: string) {
    const res = await fetch(`${getBackendUrl()}/get-conversations-token`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ identity, orderId }),
    });
    if (!res.ok) throw new Error(`Conversations token fetch failed: ${res.status}`);
    return res.json();
  },

  async logEvent(eventType: string, identity: string, payload: Record<string, unknown>) {
    const res = await fetch(`${getBackendUrl()}/log-event`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ eventType, identity, payload }),
    });
    if (!res.ok) throw new Error(`Log event failed: ${res.status}`);
    return res.json();
  },

  async initiateCallback(orderId: string, callerId: string) {
    const res = await fetch(`${getBackendUrl()}/initiate-callback`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ orderId, callerId }),
    });
    if (!res.ok) throw new Error(`Callback failed: ${res.status}`);
    return res.json();
  },

  async getSyncToken(identity: string) {
    const res = await fetch(`${getBackendUrl()}/get-sync-token`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ identity }),
    });
    if (!res.ok) throw new Error(`Sync token fetch failed: ${res.status}`);
    return res.json();
  },
};
