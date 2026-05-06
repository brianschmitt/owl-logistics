import { create } from 'zustand';
import { Call, CallInvite } from '@twilio/voice-react-native-sdk';
import { CallState } from '../types';

type RegistrationStatus = 'idle' | 'registering' | 'registered' | 'error';
type NetworkQuality = 'unknown' | 'checking' | 'good' | 'poor';

interface VoiceState {
  activeCall: Call | null;
  callInvite: CallInvite | null;
  callState: CallState;
  voiceAvailable: boolean;
  registrationStatus: RegistrationStatus;
  registrationError: string | null;
  networkQuality: NetworkQuality;
  setActiveCall: (call: Call) => void;
  clearCall: () => void;
  setCallInvite: (invite: CallInvite) => void;
  clearCallInvite: () => void;
  setCallState: (state: CallState) => void;
  setVoiceAvailable: (available: boolean) => void;
  setRegistrationStatus: (status: RegistrationStatus, error?: string) => void;
  setNetworkQuality: (quality: NetworkQuality) => void;
}

export const useVoiceStore = create<VoiceState>((set) => ({
  activeCall: null,
  callInvite: null,
  callState: 'idle',
  voiceAvailable: false,
  registrationStatus: 'idle',
  registrationError: null,
  networkQuality: 'unknown',
  setActiveCall: (call) => set({ activeCall: call, callState: 'connecting' }),
  clearCall: () => set({ activeCall: null, callState: 'idle' }),
  setCallInvite: (invite) => set({ callInvite: invite }),
  clearCallInvite: () => set({ callInvite: null }),
  setCallState: (state) => set({ callState: state }),
  setVoiceAvailable: (available) => set({ voiceAvailable: available }),
  setRegistrationStatus: (status, error) => set({ registrationStatus: status, registrationError: error || null }),
  setNetworkQuality: (quality) => set({ networkQuality: quality }),
}));
