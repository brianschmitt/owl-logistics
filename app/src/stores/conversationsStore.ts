import { create } from 'zustand';
import { Client as ConversationsClient, Conversation } from '@twilio/conversations';
import { voiceBackendService } from '../services/voiceBackendService';

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

interface ConversationsState {
  client: ConversationsClient | null;
  connectionState: ConnectionState;
  error: string | null;
  connect: (identity: string) => Promise<void>;
  disconnect: () => void;
  getConversation: (conversationSid: string) => Promise<Conversation | null>;
}

export const useConversationsStore = create<ConversationsState>((set, get) => ({
  client: null,
  connectionState: 'disconnected',
  error: null,

  connect: async (identity: string) => {
    const existing = get().client;
    if (existing) return;

    set({ connectionState: 'connecting', error: null });

    try {
      console.log('[Conversations] Fetching token for:', identity);
      const { token } = await voiceBackendService.getConversationsToken(identity);
      const client = new ConversationsClient(token);

      client.on('tokenAboutToExpire', async () => {
        try {
          const { token: newToken } = await voiceBackendService.getConversationsToken(identity);
          await client.updateToken(newToken);
        } catch (e) {
          console.warn('[Conversations] Token refresh failed:', e);
        }
      });

      client.on('tokenExpired', async () => {
        try {
          const { token: newToken } = await voiceBackendService.getConversationsToken(identity);
          await client.updateToken(newToken);
        } catch (e) {
          console.warn('[Conversations] Token expired, refresh failed:', e);
          set({ connectionState: 'error', error: 'Token expired' });
        }
      });

      client.on('connectionStateChanged', (state: string) => {
        if (state === 'connected') set({ connectionState: 'connected' });
        else if (state === 'disconnected') set({ connectionState: 'disconnected' });
      });

      console.log('[Conversations] Client connected');
      set({ client, connectionState: 'connected' });
    } catch (e: any) {
      console.warn('[Conversations] Connect failed:', e?.message);
      set({ connectionState: 'error', error: e?.message || 'Connection failed' });
    }
  },

  disconnect: () => {
    const { client } = get();
    if (client) {
      client.shutdown();
    }
    set({ client: null, connectionState: 'disconnected', error: null });
  },

  getConversation: async (conversationSid: string) => {
    const { client } = get();
    if (!client) return null;

    try {
      return await client.getConversationBySid(conversationSid);
    } catch {
      // May need to wait for sync
      return new Promise<Conversation | null>((resolve) => {
        const timeout = setTimeout(() => resolve(null), 10000);

        const onJoined = (conv: Conversation) => {
          if (conv.sid === conversationSid) {
            clearTimeout(timeout);
            client.off('conversationJoined', onJoined);
            resolve(conv);
          }
        };
        client.on('conversationJoined', onJoined);

        // Check already-synced
        client.getSubscribedConversations().then((paginator) => {
          const found = paginator.items.find((c) => c.sid === conversationSid);
          if (found) {
            clearTimeout(timeout);
            client.off('conversationJoined', onJoined);
            resolve(found);
          }
        }).catch(() => {});
      });
    }
  },
}));
