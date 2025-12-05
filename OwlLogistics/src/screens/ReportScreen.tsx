import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, RefreshControl } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types/types';
import { reportService, ComplianceReport } from '../services/reportService';

const StatusRow = ({ label, value, isGood }: { label: string, value: string | number, isGood?: boolean }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={[
      styles.value,
      isGood === true && styles.good,
      isGood === false && styles.bad
    ]}>{value}</Text>
  </View>
);

export default function ReportScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'Report'>>();
  const { orderId } = route.params;
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await reportService.getOrderComplianceReport(orderId);
      console.log('Fetched report:', data);
      setReport(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  if (loading && !report) return <ActivityIndicator style={styles.center} />;

  if (!report) return <Text style={styles.center}>No Data</Text>;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchReport} />}
    >
      <View style={styles.card}>
        <Text style={styles.header}>Compliance Scorecard</Text>

        <View style={styles.divider} />

        <StatusRow
          label="Compliance Status"
          value={report.is_compliant ? "PASS" : "FAIL"}
          isGood={report.is_compliant}
        />

        <StatusRow
          label="Delivery Window"
          value={`${formatDate(report.window_start)} - ${formatDate(report.window_end)}`}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.header}>Interaction Details</Text>
        <View style={styles.divider} />

        <StatusRow
          label="Driver Call Attempts"
          value={report.call_attempts}
        />

        <StatusRow
          label="Was Call Placed?"
          value={report.actual_calls_placed > 0 ? "YES" : "NO"}
          isGood={report.actual_calls_placed > 0}
        />

        <StatusRow
          label="Did Customer Answer?"
          value={report.customer_answered ? "YES" : "NO"}
          isGood={report.customer_answered}
        />

        <StatusRow
          label="Total Talk Time"
          value={formatTime(report.total_talk_time_seconds)}
        />
      </View>

      <Text style={styles.hint}>Pull to refresh latest stats</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 20 },
  center: { flex: 1, textAlign: 'center', marginTop: 50 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 20, marginBottom: 20 },
  header: { fontSize: 18, fontWeight: 'bold', color: '#121C2D', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#E1E3EA', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  label: { fontSize: 14, color: '#8891AA' },
  value: { fontSize: 14, fontWeight: '600', color: '#121C2D' },
  good: { color: '#34C759' },
  bad: { color: '#FF3B30' },
  hint: { textAlign: 'center', color: '#8891AA', fontSize: 12, marginBottom: 30 }
});