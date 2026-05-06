import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  useWindowDimensions,
} from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { useIncomingCall } from '../hooks/useIncomingCall';
import { RootStackParamList } from '../types';
import { colors, fontSize, spacing } from '../theme';

export default function IncomingCallScreen() {
  const { width } = useWindowDimensions();
  const route = useRoute<RouteProp<RootStackParamList, 'IncomingCall'>>();
  const { callerName } = route.params;

  const { accept, reject } = useIncomingCall();

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Text style={styles.label}>Incoming Call...</Text>
          <Text style={styles.caller}>{callerName}</Text>
        </View>

        <View style={[styles.actions, { width: width * 0.8 }]}>
          <TouchableOpacity style={styles.rejectBtn} onPress={reject}>
            <Text style={styles.btnText}>Decline</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.acceptBtn} onPress={accept}>
            <Text style={styles.btnText}>Accept</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.huge,
  },
  label: {
    color: colors.textSecondary,
    fontSize: fontSize.lg,
    marginBottom: 10,
    letterSpacing: 1,
  },
  caller: {
    color: colors.surface,
    fontSize: fontSize.xxl,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.huge,
  },
  acceptBtn: {
    width: 140,
    height: 70,
    backgroundColor: colors.success,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  rejectBtn: {
    width: 140,
    height: 70,
    backgroundColor: colors.danger,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  btnText: {
    color: colors.surface,
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
});
