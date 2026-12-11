import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SmeTaskItem } from '../types/rfp';

const INITIAL_TASKS: SmeTaskItem[] = [
  {
    id: 't-1',
    projectTitle: 'Global Logistics Cold-Chain RFP',
    referenceCode: '3.2',
    requirementSummary: 'Minimum 500 cold storage trucks with telemetry audit logs.',
    dueDate: '2026-12-16',
    confidenceScore: 42,
    flaggedByAddendum: true,
    stage: 'SmeDraftCompletion',
  },
  {
    id: 't-2',
    projectTitle: 'FinServe Cloud Migration Tender',
    referenceCode: '4.2',
    requirementSummary: 'Validate 99.95% uptime SLA and AES-256 / TLS 1.3 controls.',
    dueDate: '2026-12-18',
    confidenceScore: 84,
    flaggedByAddendum: false,
    stage: 'ComplianceLegalSignOff',
  },
];

export function SmeTaskQueueScreen() {
  const [tasks, setTasks] = useState<SmeTaskItem[]>(INITIAL_TASKS);

  const approveTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, stage: 'ExecutiveApprovalGate', flaggedByAddendum: false } : t
      )
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>SME Review & Escalation Queue</Text>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.ref}>Section {item.referenceCode}</Text>
              <Text style={styles.due}>Due {item.dueDate}</Text>
            </View>
            <Text style={styles.project}>{item.projectTitle}</Text>
            <Text style={styles.body}>{item.requirementSummary}</Text>
            <View style={styles.footer}>
              <Text style={styles.meta}>
                Confidence {item.confidenceScore}% · {item.stage}
              </Text>
              <Pressable style={styles.button} onPress={() => approveTask(item.id)}>
                <Text style={styles.buttonText}>Approve Step</Text>
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC', padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  list: { gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  ref: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },
  due: { fontSize: 12, color: '#B45309' },
  project: { fontSize: 15, fontWeight: '600', color: '#0F172A', marginBottom: 4 },
  body: { fontSize: 13, color: '#475569', lineHeight: 19, marginBottom: 10 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meta: { fontSize: 12, color: '#64748B' },
  button: { backgroundColor: '#0F172A', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  buttonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
});
