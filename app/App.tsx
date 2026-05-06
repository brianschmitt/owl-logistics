import React, { useEffect, useRef } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { navigationRef } from './src/utils/navigationRef';
import { useAuthStore } from './src/stores/authStore';
import { boot, teardown } from './src/boot';
import { RootStackParamList } from './src/types';

import DeliveryListScreen from './src/screens/DeliveryListScreen';
import DeliveryDetailsScreen from './src/screens/DeliveryDetailsScreen';
import LoginScreen from './src/screens/LoginScreen';
import ChatScreen from './src/screens/ChatScreen';
import ActiveCallScreen from './src/screens/ActiveCallScreen';
import IncomingCallScreen from './src/screens/IncomingCallScreen';
import EventLogScreen from './src/screens/EventLogScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function App(): React.JSX.Element {
  const user = useAuthStore((s) => s.user);

  const teardownRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    if (user) {
      const { getAuthToken } = require('./src/services/authService');
      if (!getAuthToken()) return;
      const init = async () => {
        if (teardownRef.current) await teardownRef.current;
        boot(user.id);
      };
      init();
    }
    return () => {
      if (user) {
        teardownRef.current = teardown(user.id);
      }
    };
  }, [user]);

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <NavigationContainer ref={navigationRef}>
        {user ? (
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
              name="EventLog"
              component={EventLogScreen}
              options={{ title: 'Event Log' }}
            />
          </Stack.Navigator>
        ) : (
          <LoginScreen />
        )}
      </NavigationContainer>
    </>
  );
}

export default App;
