/**
 * @format
 */

// Crypto shim — Hermes defines crypto as a throwing getter, must use defineProperty.
// Required by @twilio/conversations v3 (uuid package needs getRandomValues).
Object.defineProperty(global, 'crypto', {
  value: {
    getRandomValues: (array) => {
      for (let i = 0; i < array.length; i++) {
        array[i] = Math.floor(Math.random() * 256);
      }
      return array;
    },
  },
  writable: true,
  configurable: true,
});

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
