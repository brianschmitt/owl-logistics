import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Call, AudioDevice } from '@twilio/voice-react-native-sdk';
import { useVoiceStore } from '../stores/voiceStore';
import { voice } from '../services/voiceService';

export function useActiveCall() {
  const navigation = useNavigation();
  const activeCall = useVoiceStore((s) => s.activeCall);
  const clearCall = useVoiceStore((s) => s.clearCall);

  const [callState, setCallState] = useState('Connecting...');
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);

  const callRef = useRef<Call | null>(activeCall);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasNavigatedBack = useRef(false);

  useEffect(() => {
    callRef.current = activeCall;
  }, [activeCall]);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const exitCallScreen = useCallback((reason?: string) => {
    if (hasNavigatedBack.current) return;
    hasNavigatedBack.current = true;
    stopTimer();
    clearCall();
    if (reason) setCallState(reason);
    setTimeout(() => {
      if (navigation.canGoBack()) navigation.goBack();
    }, 1500);
  }, [navigation, clearCall, stopTimer]);

  useEffect(() => {
    const call = callRef.current;
    if (!call) {
      navigation.goBack();
      return;
    }

    const initialState = call.getState();
    if (initialState === Call.State.Disconnected) {
      exitCallScreen('Call Ended');
      return;
    } else if (initialState === Call.State.Connected) {
      setCallState('Connected');
      startTimer();
    }

    const onConnected = () => { setCallState('Connected'); startTimer(); };
    const onDisconnect = (error?: any) => {
      exitCallScreen(error ? `Call Failed: ${error.message || 'Busy'}` : 'Call Ended');
    };
    const onConnectFailure = (error: any) => {
      exitCallScreen(`Failed: ${error.message || 'Busy'}`);
    };
    const onReconnecting = () => setCallState('Reconnecting...');
    const onReconnected = () => setCallState('Connected');

    call.on(Call.Event.Connected, onConnected);
    call.on(Call.Event.Disconnected, onDisconnect);
    call.on(Call.Event.ConnectFailure, onConnectFailure);
    call.on(Call.Event.Reconnecting, onReconnecting);
    call.on(Call.Event.Reconnected, onReconnected);

    return () => {
      stopTimer();
      try {
        call.off(Call.Event.Connected);
        call.off(Call.Event.Disconnected);
        call.off(Call.Event.ConnectFailure);
        call.off(Call.Event.Reconnecting);
        call.off(Call.Event.Reconnected);
      } catch (e) {}
    };
  }, [exitCallScreen, startTimer, stopTimer]);

  const mute = useCallback(() => {
    const call = callRef.current;
    if (call) {
      const newState = !isMuted;
      call.mute(newState);
      setIsMuted(newState);
    }
  }, [isMuted]);

  const toggleSpeaker = useCallback(async () => {
    try {
      const { audioDevices } = await voice.getAudioDevices();
      const targetType = isSpeaker ? AudioDevice.Type.Earpiece : AudioDevice.Type.Speaker;
      const device = audioDevices.find((d) => d.type === targetType);
      if (device) {
        await device.select();
        setIsSpeaker(!isSpeaker);
      }
    } catch (e) {
      console.error('Audio Switch Error', e);
    }
  }, [isSpeaker]);

  const hangup = useCallback(() => {
    const call = callRef.current;
    if (call) {
      call.disconnect();
    } else {
      exitCallScreen();
    }
  }, [exitCallScreen]);

  const sendDigits = useCallback((digits: string) => {
    callRef.current?.sendDigits(digits);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return {
    callState,
    duration,
    formattedDuration: formatTime(duration),
    isMuted,
    isSpeaker,
    mute,
    toggleSpeaker,
    hangup,
    sendDigits,
  };
}
