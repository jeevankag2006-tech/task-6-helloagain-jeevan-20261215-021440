// The Sign up screen: an email address and a password, both checked on the phone before the account is made.
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../AuthContext';
import PasswordField from '../components/PasswordField';
import TextField from '../components/TextField';
import { checkEmail, checkPassword, MIN_LENGTH } from '../logic/rules';
import { problemText } from '../problem';
import { form } from './formStyles';

export default function SignUpScreen({ navigation }) {
  const { signUp, hasAccount } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    // TODO 7: first setProblem(''). Then, inside try: check both boxes, found = { email: checkEmail(email),
    // password: checkPassword(password, email) }, and setErrors(found) so each message shows under its box.
    // If either message is not '', stop there with return. Otherwise setBusy(true) and await signUp(email,
    // password): App.js then shows the Welcome screen by itself. In catch, setProblem(problemText(err)), so
    // a failure is never silent; in finally, setBusy(false). Last, give the email box below
    // keyboardType="email-address", autoCapitalize="none" and autoComplete="email", as the Log in screen
    // does, and the password box autoComplete="new-password".
    setProblem('');
    if (busy) return;
    try { const found = {email:checkEmail(email),password:checkPassword(password,email)}; setErrors(found); if (found.email || found.password) return; setBusy(true); await signUp(email,password); } catch (err) { setProblem(problemText(err)); } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={form.safe} edges={['bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={form.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={form.page} keyboardShouldPersistTaps="handled">
          <Text style={form.lead}>
            Make an account on this phone. Hello Again keeps your email address and a hash of your password,
            never the password itself.
          </Text>
          {hasAccount ? (
            <View style={form.note}>
              <Text style={form.noteText}>This phone already has an account. A new one takes its place.</Text>
            </View>
          ) : null}
          <TextField
            label="Email address"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errors.email}
          />
          <PasswordField
            label="Password"
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            error={errors.password}
            onSubmitEditing={submit}
          />
          <Text style={form.hint}>
            At least {MIN_LENGTH} characters. A short sentence that you can remember works well.
          </Text>
          {problem ? <Text style={form.problem} accessibilityLiveRegion="polite">{problem}</Text> : null}
          <Pressable onPress={submit} disabled={busy} accessibilityRole="button"
            style={({ pressed }) => [form.main, busy && form.off, pressed && form.pressed]}>
            {busy ? <ActivityIndicator color="#ffffff" /> : <Text style={form.mainText}>Create account</Text>}
          </Pressable>
          <Pressable onPress={() => navigation.navigate('LogIn')} accessibilityRole="button"
            style={({ pressed }) => [form.second, pressed && form.pressed]}>
            <Text style={form.secondText}>I have an account: log in</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
