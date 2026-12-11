import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ExecutiveBidSummary } from '../types/rfp';

export function ExecutiveSignOffScreen() {
  const [bids, setBids] = useState<ExecutiveBidSummary[]>([
    {
      id: 'b-1',
      title: 'Enterprise Cloud & Security Modernization RFP',
      buyer: 'Meridian Financial Group',
      dealValueUsd: 4200000,
      compliancePercent: 94,
      openGapCount: 1,
      readyForSignOff: true,
    },
  ]);

  const signOff = (id: string) => {
    setBids((prev) =>
      prev.map((b) => (b.id === id ? { ...b, readyForSignOff: false } : b))
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Executive Go / No-Go Sign-Off Gate</Text>
      {bids.map((bid) => (
        <View key={bid.id} style={styles.card}>
          <Text style={styles.title}>{bid.title}</Text>
          <Text style={styles.subtitle}>
            {bid.buyer} · ${(bid.dealValueUsd / 1000000).toFixed(2)}M
          </Text>
          <View style={styles.metrics}>
            <Text style={styles.metric}>Compliance: {bid.compliancePercent}%</Text>
            <Text style={styles.metric}>Open Gaps: {bid.openGapCount}</Text>
          </View>
          <Pressable
            style={[styles.cta, !bid.readyForSignOff && styles.ctaDone]}
            disabled={!bid.readyForSignOff}
            onPress={() => signOff(bid.id)}
          >
            <Text style={styles.ctaText}>
              {bid.readyForSignOff ? 'Authorize Final Bid Export' : 'Signed Off for Export'}
            </Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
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
    padding: 16,
  },
  title: { fontSize: 16, fontWeight: '600', color: '#0F172A', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#475569', marginBottom: 12 },
  metrics: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  metric: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  cta: { backgroundColor: '#1D4ED8', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  ctaDone: { backgroundColor: '#16A34A' },
  ctaText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
});
