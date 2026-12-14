// The Log in screen: the email address and the password, checked against the account kept on this phone.
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../AuthContext';
import PasswordField from '../components/PasswordField';
import TextField from '../components/TextField';
import { problemText } from '../problem';
import { form } from './formStyles';

export default function LoginScreen({ navigation }) {
  const { logIn, hasAccount } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    // TODO 8: first setProblem(''). If the email box (trimmed) or the password box is empty, show 'Enter
    // your email address and your password.' and stop. Otherwise setBusy(true), and inside try: const
    // message = await logIn(email, password). '' means it worked, and App.js shows the Welcome screen by
    // itself; any other text is the reason, for setProblem. As in TODO 7: problemText in catch, and
    // setBusy(false) in finally.
    setProblem('');
    if (busy) return;
    if (!email.trim() || !password) { setProblem('Enter your email address and your password.'); return; }
    setBusy(true);
    try { const message = await logIn(email,password); setProblem(message); } catch (err) { setProblem(problemText(err)); } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={form.safe} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={form.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={form.page} keyboardShouldPersistTaps="handled">
          <Text style={form.big} accessibilityRole="header">Welcome back</Text>
          <Text style={form.lead}>Log in with the email address and the password you chose.</Text>
          <TextField
            label="Email address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <PasswordField
            label="Password"
            value={password}
            onChangeText={setPassword}
            autoComplete="current-password"
            onSubmitEditing={submit}
          />
          {problem ? <Text style={form.problem} accessibilityLiveRegion="polite">{problem}</Text> : null}
          <Pressable onPress={submit} disabled={busy} accessibilityRole="button"
            style={({ pressed }) => [form.main, busy && form.off, pressed && form.pressed]}>
            {busy ? <ActivityIndicator color="#ffffff" /> : <Text style={form.mainText}>Log in</Text>}
          </Pressable>
          <View style={form.card}>
            <Text style={form.cardTitle} accessibilityRole="header">
              {hasAccount ? 'Someone new?' : 'New here?'}
            </Text>
            <Text style={form.cardText}>
              {hasAccount
                ? 'This phone keeps one account. Signing up again puts a new one in its place.'
                : 'There is no account on this phone yet. It takes a few seconds to make one.'}
            </Text>
            <Pressable onPress={() => navigation.navigate('SignUp')} accessibilityRole="button"
              style={({ pressed }) => [form.second, pressed && form.pressed]}>
              <Text style={form.secondText}>Sign up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
