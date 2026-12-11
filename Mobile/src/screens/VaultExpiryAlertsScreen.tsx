import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { ExpiryAlertItem } from '../types/rfp';

const ALERTS: ExpiryAlertItem[] = [
  { id: 'a-1', documentName: 'Tax_Clearance_22.pdf', category: 'Financial', daysRemaining: 5, thresholdBucket: '7d' },
  { id: 'a-2', documentName: 'ISO_27001_Cert_2024.pdf', category: 'Certificate', daysRemaining: 18, thresholdBucket: '30d' },
  { id: 'a-3', documentName: 'SOC2_TypeII_2025.pdf', category: 'Certificate', daysRemaining: 49, thresholdBucket: '60d' },
];

export function VaultExpiryAlertsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Certificate Expiry Alerts (60 / 30 / 7 Days)</Text>
      <FlatList
        data={ALERTS}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.doc}>{item.documentName}</Text>
            <Text style={styles.detail}>
              {item.category} · {item.daysRemaining} days left ({item.thresholdBucket} window)
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 10,
  },
  doc: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  detail: { fontSize: 13, color: '#B45309', marginTop: 4 },
});
