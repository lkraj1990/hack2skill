import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { signIn, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else {
        await register(email.trim(), fullName.trim(), password, 'SubjectMatterExpert');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TenderForge Enterprise</Text>
      <Text style={styles.subtitle}>
        {mode === 'login' ? 'Sign in with your organization JWT credentials' : 'Create SME account'}
      </Text>

      {error && <Text style={styles.error}>{error}</Text>}

      {mode === 'register' && (
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={fullName}
          onChangeText={setFullName}
        />
      )}

      <TextInput
        style={styles.input}
        placeholder="Work Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder="Password (min 10 chars)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.button} disabled={submitting} onPress={handleSubmit}>
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>{mode === 'login' ? 'Sign In' : 'Register'}</Text>
        )}
      </Pressable>

      <Pressable
        style={styles.toggle}
        onPress={() => setMode((prev) => (prev === 'login' ? 'register' : 'login'))}
      >
        <Text style={styles.toggleText}>
          {mode === 'login' ? 'New SME? Create Account' : 'Already registered? Sign In'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#F8FAFC' },
  title: { fontSize: 24, fontWeight: '700', color: '#0F172A' },
  subtitle: { fontSize: 14, color: '#475569', marginTop: 4, marginBottom: 20 },
  error: { color: '#DC2626', fontSize: 13, marginBottom: 12 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  toggle: { marginTop: 16, alignItems: 'center' },
  toggleText: { color: '#1D4ED8', fontSize: 13, fontWeight: '600' },
});
