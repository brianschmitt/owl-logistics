import { Voice } from '@twilio/voice-react-native-sdk';

export const voice = new Voice();

export const getVoiceVersion = async () => {
  return await voice.getVersion();
};
