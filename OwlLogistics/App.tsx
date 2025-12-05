import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  initVoiceEventListeners,
  teardownVoiceEventListeners,
} from './src/utils/voiceClient';
import { navigationRef } from './src/utils/navigationRef';

import DeliveryListScreen from './src/screens/DeliveryListScreen';
import DeliveryDetailsScreen from './src/screens/DeliveryDetailsScreen';
import LoginScreen from './src/screens/LoginScreen';
import ChatScreen from './src/screens/ChatScreen';
import ActiveCallScreen from './src/screens/ActiveCallScreen';
import IncomingCallScreen from './src/screens/IncomingCallScreen';

import { AuthProvider, useAuth } from './src/providers/AuthProvider';
import { RootStackParamList } from './src/types/types';

import { bootstrapSystem, registerForCalls } from './src/utils/bootstrap';
import ReportScreen from './src/screens/ReportScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const NavigationContent = () => {
  const { session } = useAuth();

  useEffect(() => {
    bootstrapSystem();
    initVoiceEventListeners();

    return () => {
      teardownVoiceEventListeners();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      registerForCalls();
    }
  }, [session]);

  return (
    <NavigationContainer ref={navigationRef}>
      {session ? (
        // Authenticated Stack
        <Stack.Navigator initialRouteName="DeliveryList">
          <Stack.Screen
            name="DeliveryList"
            component={DeliveryListScreen}
            options={{ title: 'Owl Logistics' }}
          />
          <Stack.Screen
            name="DeliveryDetails"
            component={DeliveryDetailsScreen}
            options={{ title: 'Delivery Details' }}
          />
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            options={{ title: 'Customer Chat' }}
          />
          <Stack.Screen
            name="ActiveCall"
            component={ActiveCallScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="IncomingCall"
            component={IncomingCallScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Report"
            component={ReportScreen}
            options={{ title: 'Order Report' }}
          />
        </Stack.Navigator>
      ) : (
        // Non-Authenticated Stack (only Login)
        <LoginScreen />
      )}
    </NavigationContainer>
  );
};

function App(): React.JSX.Element {
  return (
    <AuthProvider>
      <NavigationContent />
    </AuthProvider>
  );
}

export default App;
