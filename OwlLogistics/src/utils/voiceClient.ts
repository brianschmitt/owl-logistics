import { Call, CallInvite, Voice } from "@twilio/voice-react-native-sdk";
import { navigate } from "./navigationRef";
import { TwilioError } from "@twilio/voice-react-native-sdk/lib/typescript/error";

export const voice = new Voice();

let currentCall: Call | null = null;
let currentInvite: CallInvite | null = null;

export const setActiveCall = (call: Call) => {
  currentCall = call;
};

export const getActiveCall = () => {
  return currentCall;
};

export const clearActiveCall = () => {
  currentCall = null;
};

export const setCallInvite = (invite: CallInvite) => {
  currentInvite = invite;
};

export const getCallInvite = () => {
  return currentInvite;
};

export const clearCallInvite = () => {
  currentInvite = null;
};

export const initVoiceEventListeners = () => {
  voice.on(Voice.Event.CallInvite, (callInvite: CallInvite) => {
    console.log("Received Incoming Call", callInvite);

    setCallInvite(callInvite);
    navigate("IncomingCall", { callerName: "Customer" });
  });

  voice.on(Voice.Event.Error, (error: TwilioError) => {
    console.error("Twilio Voice Error:", error);
  });
};

export const teardownVoiceEventListeners = () => {
  voice.removeAllListeners(Voice.Event.CallInvite);
  voice.removeAllListeners(Voice.Event.Error);
};

export const getVoiceVersion = async () => {
  return await voice.getVersion();
};
