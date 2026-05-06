import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { colors, fontSize, spacing } from '../theme';
import { getBackendUrl } from '../services/backendConfig';
import { getAuthToken } from '../services/authService';

interface EventItem {
  index: number;
  eventType: string;
  identity: string;
  payload: any;
  timestamp: string;
}

export default function EventLogScreen() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [status, setStatus] = useState('connecting...');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchEvents();
    pollRef.current = setInterval(fetchEvents, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const fetchEvents = async () => {
    try {
      const headers: Record<string, string> = {};
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${getBackendUrl()}/get-events`, { headers });
      if (!res.ok) throw new Error(`${res.status}`);
      const data = await res.json();
      setEvents(data.events || []);
      setStatus('live (polling)');
    } catch (err: any) {
      setStatus(`error: ${err.message}`);
    }
  };

  const getEventColor = (type: string) => {
    if (type.includes('call')) return '#34C759';
    if (type.includes('conversation') || type.includes('message')) return '#0263E0';
    if (type.includes('token')) return '#8891AA';
    return '#4B5671';
  };

  const renderItem = ({ item }: { item: EventItem }) => (
    <View style={styles.eventRow}>
      <View style={[styles.dot, { backgroundColor: getEventColor(item.eventType) }]} />
      <View style={styles.eventContent}>
        <Text style={styles.eventType}>{item.eventType}</Text>
        <Text style={styles.eventMeta}>
          {item.identity} · {new Date(item.timestamp).toLocaleTimeString()}
        </Text>
        {item.payload && Object.keys(item.payload).length > 0 && (
          <Text style={styles.eventPayload}>{JSON.stringify(item.payload)}</Text>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Event Log</Text>
        <Text style={styles.status}>{status}</Text>
      </View>
      <FlatList
        data={events}
        keyExtractor={(item) => String(item.index)}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={styles.empty}>No events yet. Make a call or send a message.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  status: { fontSize: fontSize.sm, color: colors.textSecondary },
  eventRow: {
    flexDirection: 'row',
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
    marginRight: spacing.md,
  },
  eventContent: { flex: 1 },
  eventType: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  eventMeta: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  eventPayload: { fontSize: fontSize.xs, color: colors.textTertiary, marginTop: spacing.xs, fontFamily: 'monospace' },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.huge, padding: spacing.lg },
});
