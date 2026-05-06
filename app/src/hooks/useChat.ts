import { useState, useEffect, useCallback, useRef } from 'react';
import { Conversation, Message } from '@twilio/conversations';
import { IMessage, GiftedChat } from 'react-native-gifted-chat';
import { voiceBackendService } from '../services/voiceBackendService';
import { useAuthStore } from '../stores/authStore';
import { useConversationsStore } from '../stores/conversationsStore';

export function useChat(orderId: string) {
  const user = useAuthStore((s) => s.user);
  const getConversation = useConversationsStore((s) => s.getConversation);
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  const conversationRef = useRef<Conversation | null>(null);
  const identity = user?.id || 'unknown';

  useEffect(() => {
    let isMounted = true;

    const initializeChat = async () => {
      try {
        console.log('[Chat] Fetching conversation for order:', orderId);
        const convData = await voiceBackendService.getConversation(orderId);
        const conversationSid = convData.conversationSid;

        const conversation = await getConversation(conversationSid);
        if (!conversation || !isMounted) {
          if (isMounted) setIsLoading(false);
          return;
        }

        conversationRef.current = conversation;

        const paginator = await conversation.getMessages();
        const formatted = paginator.items.map((msg) => formatMessage(msg, identity)).reverse();

        if (isMounted) {
          setMessages(formatted);
          setIsLoading(false);
          setIsConnected(true);
        }

        const onMessageAdded = (msg: Message) => {
          const newMsg = formatMessage(msg, identity);
          setMessages((prev) => {
            if (prev.some((m) => m._id === newMsg._id)) return prev;
            return GiftedChat.append(prev, [newMsg]);
          });
        };
        conversation.on('messageAdded', onMessageAdded);
      } catch (err) {
        console.error('Chat Init Error:', err);
        if (isMounted) setIsLoading(false);
      }
    };

    initializeChat();

    return () => {
      isMounted = false;
      if (conversationRef.current) {
        conversationRef.current.removeAllListeners('messageAdded');
        conversationRef.current = null;
      }
    };
  }, [orderId, identity, getConversation]);

  const sendMessage = useCallback(async (text: string) => {
    if (!conversationRef.current) return;
    try {
      await conversationRef.current.sendMessage(text);
    } catch (error) {
      console.error('Failed to send message', error);
    }
  }, []);

  return { messages, sendMessage, isLoading, isConnected, identity };
}

function formatMessage(msg: Message, identity: string): IMessage {
  return {
    _id: msg.sid,
    text: msg.body || '',
    createdAt: msg.dateCreated || new Date(),
    user: {
      _id: msg.author || 'unknown',
      name: msg.author === identity ? 'Me' : 'Customer',
    },
  };
}
