// The screen for whoever is logged in. Done for you: it shows who that is, and has Log out and Delete
// account buttons.
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../AuthContext';
import { ACCENT, form } from './formStyles';

export default function WelcomeScreen() {
  const { user, logOut, removeAccount } = useAuth();

  function askToDelete() {
    Alert.alert(
      'Delete your account?',
      'This deletes your account from this phone. It cannot be undone, but you can sign up again.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => removeAccount() },
      ],
    );
  }

  return (
    <SafeAreaView style={form.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={form.page}>
        <View style={styles.hello}>
          <Text style={styles.wave} accessibilityRole="header">Hello again</Text>
          <Text style={styles.who}>You are logged in as</Text>
          <Text style={styles.email}>{user}</Text>
        </View>
        <View style={form.card}>
          <Text style={form.cardTitle} accessibilityRole="header">What this phone keeps</Text>
          <Text style={form.cardText}>
            Your email address, a salt (16 random bytes) and the hash of your password, in the phone's secure
            storage. Never the password itself, so nobody can read it back, not even this app.
          </Text>
        </View>
        <Pressable onPress={logOut} accessibilityRole="button"
          style={({ pressed }) => [form.second, pressed && form.pressed]}>
          <Text style={form.secondText}>Log out</Text>
        </Pressable>
        <Pressable onPress={askToDelete} accessibilityRole="button"
          style={({ pressed }) => [form.danger, pressed && form.pressed]}>
          <Text style={form.dangerText}>Delete account</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hello: { padding: 20, gap: 4, borderRadius: 18, backgroundColor: ACCENT },
  wave: { fontSize: 28, fontWeight: '800', color: '#ffffff' },
  who: { marginTop: 6, fontSize: 15, color: '#dcd8ff' },
  email: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
});
