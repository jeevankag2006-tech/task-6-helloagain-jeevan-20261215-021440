// Hello Again: sign up, log in and log out, with the account kept on the phone. Which screens exist depends
// on whether someone is logged in, the way React Navigation suggests building it.
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerStyle: { backgroundColor: '#ffffff' },
  headerTintColor: '#24223a',
  contentStyle: { backgroundColor: '#f3f2f9' },
};

function Screens() {
  const { user, ready } = useAuth();

  // TODO 6: two changes. First, while ready is false (the app is still reading the phone's secure storage),
  // give back a View with styles.wait and <ActivityIndicator size="large" color="#4b3fb0" /> in it, instead
  // of the screens. Then let user decide which screens exist. When user is set, the stack holds only a
  // Welcome screen: name "Welcome", component WelcomeScreen, title 'Hello Again'. When it is null, it holds
  // only the LogIn and SignUp screens below. In JSX: {user ? (Welcome) : (<>LogIn and SignUp</>)}.
  if (!ready) { return <View style={styles.wait}><ActivityIndicator size="large" color="#4b3fb0" /></View>; }
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {user ? (<Stack.Screen name="Welcome" component={WelcomeScreen} options={{title: 'Hello Again'}} />) : (<>
      <Stack.Screen name="LogIn" component={LoginScreen} options={{ title: 'Log in' }} />
      <Stack.Screen name="SignUp" component={SignUpScreen} options={{ title: 'Sign up' }} />
      </>)}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <Screens />
        </NavigationContainer>
      </AuthProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  wait: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f2f9' },
});
