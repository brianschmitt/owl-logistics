import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Platform } from 'react-native';
import { GiftedChat, IMessage } from 'react-native-gifted-chat';
import {
  Client as ConversationsClient,
  Conversation,
} from '@twilio/conversations';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../types/types';
import { supabase } from '../utils/supabaseClient';
import { voiceBackendService } from '../services/voiceBackendService';
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function ChatScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'Chat'>>();
  const { orderId } = route.params;

  const [messages, setMessages] = useState<IMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [identity, setIdentity] = useState<string>('');

  const twilioClientRef = useRef<ConversationsClient | null>(null);
  const conversationRef = useRef<Conversation | null>(null);

  const insets = useSafeAreaInsets()
  const tabbarHeight = 50
   const keyboardTopToolbarHeight = Platform.select({ ios: 44, default: 0 })
  const keyboardVerticalOffset = insets.bottom + tabbarHeight + keyboardTopToolbarHeight

  useEffect(() => {
    let isMounted = true;

    const initializeChat = async () => {
      try {
        // 1. Get Token & Identity
        const tokenData = await voiceBackendService.getVoiceToken();

        if (!isMounted) return;
        setIdentity(tokenData.identity);

        // 2. Get or Create Conversation SID
        const { data: conversationData, error: conversationError } =
          await supabase.functions.invoke('manage-conversation', {
            body: { orderId },
          });

        if (conversationError) throw conversationError;

        if (conversationData.error === 'MULTIPLE_CONVERSATIONS') {
          Alert.alert(
            'Cannot Open Chat',
            "This customer's phone number appears to already be in a conversation and cannot be added to another.",
            [{ text: 'OK', onPress: () => navigation.goBack() }],
          );
          return;
        }

        // 3. Initialize Twilio Client
        const newClient = new ConversationsClient(tokenData.accessToken);
        twilioClientRef.current = newClient;

        // 4. Get Conversation Object
        console.log(
          'Fetching conversation by SID:',
          conversationData.conversationSid,
        );
        const conversation = await newClient.getConversationBySid(
          conversationData.conversationSid,
        );
        conversationRef.current = conversation;

        // 5. Load Previous Messages
        const paginator = await conversation.getMessages();
        const formattedMessages = paginator.items.map(formatMessage).reverse();

        if (isMounted) {
          setMessages(formattedMessages);
        }

        // 6. Listen for new messages
        conversation.on('messageAdded', msg => {
          const newMsg = formatMessage(msg);

          setMessages(previousMessages => {
            const exists = previousMessages.some(m => m._id === newMsg._id);
            if (exists) return previousMessages;

            return GiftedChat.append(previousMessages, [newMsg]);
          });
        });

        if (isMounted) setLoading(false);
      } catch (err) {
        console.error('Chat Init Error:', err);
        if (isMounted) setLoading(false);
      }
    };

    initializeChat();

    // Shutdown client when leaving screen to remove listeners
    return () => {
      isMounted = false;
      if (twilioClientRef.current) {
        console.log('Shutting down chat client...');
        twilioClientRef.current.shutdown();
        twilioClientRef.current = null;
      }
    };
  }, [orderId]);

  const formatMessage = (msg: any): IMessage => {
    return {
      _id: msg.sid,
      text: msg.body || '',
      createdAt: msg.dateCreated,
      user: {
        _id: msg.author,
        name: msg.author === identity ? 'Me' : 'Customer',
      },
    };
  };

  const onSend = useCallback(async (newMessages: IMessage[] = []) => {
    if (!conversationRef.current) return;

    const msgText = newMessages[0].text;

    try {
      await conversationRef.current.sendMessage(msgText);
    } catch (error) {
      console.error('Failed to send message', error);
    }
  }, []);

  if (loading) return <ActivityIndicator style={styles.loader} size="large" />;

  return (
    <View style={styles.container}>
      <GiftedChat
        messages={messages}
        onSend={messages => onSend(messages)}
        user={{
          _id: identity,
        }}
        keyboardAvoidingViewProps={{ keyboardVerticalOffset }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingBottom: 50 },
  loader: { flex: 1, justifyContent: 'center' },
});
