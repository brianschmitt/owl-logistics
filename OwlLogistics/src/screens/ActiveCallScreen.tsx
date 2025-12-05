import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  Modal, Platform, Alert
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Call, AudioDevice } from '@twilio/voice-react-native-sdk';
import { getActiveCall, clearActiveCall, voice } from '../utils/voiceClient';
import { RootStackParamList } from '../types/types';
import { TwilioError } from '@twilio/voice-react-native-sdk/lib/typescript/error';

export default function ActiveCallScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'ActiveCall'>>();
  const { recipientName } = route.params;

  const [callState, setCallState] = useState<string>('Connecting...');
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);

  const callRef = useRef<Call | null>(getActiveCall());
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const hasNavigatedBack = useRef(false);

  const exitCallScreen = useCallback((reason?: string) => {
    if (hasNavigatedBack.current) return;
    hasNavigatedBack.current = true;

    stopTimer();
    clearActiveCall();

    if (reason) setCallState(reason);

    // Delay navigation slightly to let user see "Disconnected" state
    setTimeout(() => {
      if (navigation.canGoBack()) navigation.goBack();
    }, 1500);
  }, [navigation]);

  useEffect(() => {
    const call = callRef.current;

    if (!call) {
      navigation.goBack();
      return;
    }

    // If the call failed before this screen mounted, catch it here.
    const initialState = call.getState();
    if (initialState === Call.State.Disconnected) {
      exitCallScreen('Call Ended');
      return;
    } else if (initialState === Call.State.Connected) {
      setCallState('Connected');
      startTimer();
    }

    const onConnected = () => {
      setCallState('Connected');
      startTimer();
    };

    const onDisconnect = (error?: TwilioError) => {
      if (error) {
        console.log("Call Disconnected with Error:", error);
        exitCallScreen(`Call Failed: ${error.message || 'Busy'}`);
      } else {
        exitCallScreen('Call Ended');
      }
    };

    const onConnectFailure = (error: TwilioError) => {
      console.log("Connect Failure:", error);
      exitCallScreen(`Failed: ${error.message || 'Busy'}`);
    };

    const onReconnecting = (error: TwilioError) => {
      console.log("Reconnecting:", error);
      setCallState('Reconnecting...');
    };

    const onReconnected = () => setCallState('Connected');

    call.on(Call.Event.Connected, onConnected);
    call.on(Call.Event.Disconnected, onDisconnect);
    call.on(Call.Event.ConnectFailure, onConnectFailure);
    call.on(Call.Event.Reconnecting, onReconnecting);
    call.on(Call.Event.Reconnected, onReconnected);

    return () => {
      stopTimer();
      call.off(Call.Event.Connected);
      call.off(Call.Event.Disconnected);
      call.off(Call.Event.ConnectFailure);
      call.off(Call.Event.Reconnecting);
      call.off(Call.Event.Reconnected);
    };
  }, [exitCallScreen]);

  const startTimer = () => {
    if (timerRef.current) return;
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleMute = () => {
    const call = callRef.current;
    if (call) {
      const newState = !isMuted;
      call.mute(newState);
      setIsMuted(newState);
    }
  };

  const handleSpeaker = async () => {
    try {
      const { audioDevices } = await voice.getAudioDevices();
      const targetType = isSpeaker
        ? AudioDevice.Type.Earpiece
        : AudioDevice.Type.Speaker;

      const device = audioDevices.find(d => d.type === targetType);

      if (device) {
        await device.select();
        setIsSpeaker(!isSpeaker);
      }
    } catch (e) {
      console.error('Audio Switch Error', e);
    }
  };

  const handleHangup = () => {
    const call = callRef.current;
    if (call) {
      call.disconnect();
    } else {
      exitCallScreen();
    }
  };

  const handleDTMF = (digit: string) => {
    callRef.current?.sendDigits(digit);
  };

  const KeypadButton = ({ digit }: { digit: string }) => (
    <TouchableOpacity style={styles.keypadBtn} onPress={() => handleDTMF(digit)}>
      <Text style={styles.keypadText}>{digit}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.recipient}>{recipientName}</Text>
        <Text style={styles.status}>{callState}</Text>
        <Text style={styles.timer}>{formatTime(duration)}</Text>
      </View>

      <Modal visible={showKeypad} transparent={true} animationType="slide">
        <View style={styles.keypadContainer}>
          <View style={styles.keypadWrapper}>
             <View style={styles.keypadRow}>
                {['1', '2', '3'].map(d => <KeypadButton key={d} digit={d} />)}
             </View>
             <View style={styles.keypadRow}>
                {['4', '5', '6'].map(d => <KeypadButton key={d} digit={d} />)}
             </View>
             <View style={styles.keypadRow}>
                {['7', '8', '9'].map(d => <KeypadButton key={d} digit={d} />)}
             </View>
             <View style={styles.keypadRow}>
                {['*', '0', '#'].map(d => <KeypadButton key={d} digit={d} />)}
             </View>
             <TouchableOpacity style={styles.closeKeypad} onPress={() => setShowKeypad(false)}>
                <Text style={styles.closeKeypadText}>Hide Keypad</Text>
             </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.controls}>
        <View style={styles.controlRow}>
          <TouchableOpacity style={[styles.controlBtn, isMuted && styles.activeBtn]} onPress={handleMute}>
            <Text style={[styles.controlText, isMuted && styles.activeText]}>Mute</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlBtn} onPress={() => setShowKeypad(true)}>
            <Text style={styles.controlText}>Keypad</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.controlBtn, isSpeaker && styles.activeBtn]} onPress={handleSpeaker}>
            <Text style={[styles.controlText, isSpeaker && styles.activeText]}>Speaker</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.hangupBtn} onPress={handleHangup}>
          <Text style={styles.hangupText}>End Call</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#222' },
  header: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  recipient: { fontSize: 32, color: 'white', fontWeight: 'bold', marginBottom: 8 },
  status: { fontSize: 18, color: '#aaa', marginBottom: 8 },
  timer: { fontSize: 24, color: 'white', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },

  controls: { paddingBottom: 60, paddingHorizontal: 40 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  controlBtn: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: '#444', justifyContent: 'center', alignItems: 'center'
  },
  activeBtn: { backgroundColor: 'white' },
  controlText: { color: 'white', fontSize: 12 },
  activeText: { color: '#222' },

  hangupBtn: {
    height: 70, backgroundColor: '#E02626', borderRadius: 35,
    justifyContent: 'center', alignItems: 'center'
  },
  hangupText: { color: 'white', fontSize: 20, fontWeight: 'bold' },

  keypadContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  keypadWrapper: { backgroundColor: '#f2f2f2', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  keypadRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 15 },
  keypadBtn: {
    width: 70, height: 70, borderRadius: 35, backgroundColor: '#ddd',
    justifyContent: 'center', alignItems: 'center'
  },
  keypadText: { fontSize: 28, color: '#333' },
  closeKeypad: { alignItems: 'center', padding: 15 },
  closeKeypadText: { color: '#0263E0', fontSize: 18 }
});