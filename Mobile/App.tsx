import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ExecutiveSignOffScreen } from './src/screens/ExecutiveSignOffScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { SmeTaskQueueScreen } from './src/screens/SmeTaskQueueScreen';
import { VaultExpiryAlertsScreen } from './src/screens/VaultExpiryAlertsScreen';

const Tab = createBottomTabNavigator();

function ProtectedNavigator() {
  const { user, accessToken, loading, signOut } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0F172A" />
      </View>
    );
  }

  if (!accessToken || !user) {
    return <LoginScreen />;
  }

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#0F172A' },
        headerTintColor: '#FFFFFF',
        tabBarActiveTintColor: '#1D4ED8',
        tabBarInactiveTintColor: '#64748B',
        headerRight: () => (
          <Pressable onPress={signOut} style={{ marginRight: 14 }}>
            <Text style={{ color: '#E2E8F0', fontSize: 12, fontWeight: '600' }}>Sign Out</Text>
          </Pressable>
        ),
      }}
    >
      <Tab.Screen name="SME Queue" component={SmeTaskQueueScreen} />
      <Tab.Screen name="Sign-Off" component={ExecutiveSignOffScreen} />
      <Tab.Screen name="Vault Alerts" component={VaultExpiryAlertsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <StatusBar style="dark" />
        <ProtectedNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
