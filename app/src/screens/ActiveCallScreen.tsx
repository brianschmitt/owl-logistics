import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  Modal, Platform,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useActiveCall } from '../hooks/useActiveCall';
import { RootStackParamList } from '../types';
import { colors, fontSize, spacing, radius } from '../theme';

export default function ActiveCallScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'ActiveCall'>>();
  const { recipientName } = route.params;
  const [showKeypad, setShowKeypad] = useState(false);

  const {
    callState,
    formattedDuration,
    isMuted,
    isSpeaker,
    mute,
    toggleSpeaker,
    hangup,
    sendDigits,
  } = useActiveCall();

  const KeypadButton = ({ digit }: { digit: string }) => (
    <TouchableOpacity style={styles.keypadBtn} onPress={() => sendDigits(digit)}>
      <Text style={styles.keypadText}>{digit}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.recipient}>{recipientName}</Text>
        <Text style={styles.status}>{callState}</Text>
        <Text style={styles.timer}>{formattedDuration}</Text>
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
          <TouchableOpacity style={[styles.controlBtn, isMuted && styles.activeBtn]} onPress={mute}>
            <Text style={[styles.controlText, isMuted && styles.activeText]}>Mute</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlBtn} onPress={() => setShowKeypad(true)}>
            <Text style={styles.controlText}>Keypad</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.controlBtn, isSpeaker && styles.activeBtn]} onPress={toggleSpeaker}>
            <Text style={[styles.controlText, isSpeaker && styles.activeText]}>Speaker</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.hangupBtn} onPress={hangup}>
          <Text style={styles.hangupText}>End Call</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark },
  header: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: spacing.huge },
  recipient: { fontSize: fontSize.xxl, color: colors.surface, fontWeight: 'bold', marginBottom: spacing.sm },
  status: { fontSize: fontSize.lg, color: colors.textSecondary, marginBottom: spacing.sm },
  timer: { fontSize: fontSize.xl, color: colors.surface, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },

  controls: { paddingBottom: 60, paddingHorizontal: 40 },
  controlRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 40 },
  controlBtn: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: '#444', justifyContent: 'center', alignItems: 'center'
  },
  activeBtn: { backgroundColor: colors.surface },
  controlText: { color: colors.surface, fontSize: fontSize.sm },
  activeText: { color: colors.dark },

  hangupBtn: {
    height: 70, backgroundColor: colors.danger, borderRadius: 35,
    justifyContent: 'center', alignItems: 'center'
  },
  hangupText: { color: colors.surface, fontSize: fontSize.xl, fontWeight: 'bold' },

  keypadContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  keypadWrapper: { backgroundColor: colors.background, padding: spacing.xl, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  keypadRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: spacing.lg },
  keypadBtn: {
    width: 70, height: 70, borderRadius: 35, backgroundColor: colors.border,
    justifyContent: 'center', alignItems: 'center'
  },
  keypadText: { fontSize: 28, color: colors.textTertiary },
  closeKeypad: { alignItems: 'center', padding: spacing.lg },
  closeKeypadText: { color: colors.primary, fontSize: fontSize.lg }
});
