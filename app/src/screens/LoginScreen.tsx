import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';
import { DemoUser } from '../types';
import { colors, fontSize, spacing, radius } from '../theme';

export default function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const [selectedUser, setSelectedUser] = useState<DemoUser | null>(null);
  const [pin, setPin] = useState('');
  const users = authService.getUsers();

  const handleLogin = async () => {
    if (!selectedUser) return;
    const result = await login(selectedUser.id, pin);
    if (!result) {
      Alert.alert('Login Failed', 'Invalid PIN');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Owl Logistics</Text>
        <Text style={styles.subtitle}>Select a user</Text>
      </View>

      {users.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[styles.userCard, selectedUser?.id === item.id && styles.selectedCard]}
          onPress={() => { setSelectedUser(item); setPin(''); }}
        >
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userRole}>{item.role}</Text>
        </TouchableOpacity>
      ))}

      {selectedUser && (
        <View style={styles.form}>
          <Text style={styles.label}>PIN</Text>
          <TextInput
            style={styles.input}
            value={pin}
            onChangeText={setPin}
            secureTextEntry
            keyboardType="numeric"
            placeholder="Enter PIN"
            onSubmitEditing={handleLogin}
          />
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    justifyContent: 'center',
  },
  headerContainer: { alignItems: 'center', marginBottom: spacing.xxxl },
  title: { fontSize: fontSize.xxl, fontWeight: 'bold', color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.md, color: colors.textSecondary },
  userCard: {
    padding: spacing.lg,
    backgroundColor: colors.inputBg,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: { borderColor: colors.primary },
  userName: { fontSize: fontSize.lg, fontWeight: '600', color: colors.text },
  userRole: { fontSize: fontSize.body, color: colors.textSecondary, textTransform: 'capitalize' },
  form: { marginTop: spacing.xl },
  label: { fontSize: fontSize.body, fontWeight: '600', color: colors.textTertiary, marginBottom: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
    fontSize: fontSize.lg,
    backgroundColor: colors.inputBg,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  buttonText: { color: colors.surface, fontSize: fontSize.md, fontWeight: 'bold' },
});
