// A password box with a Show and Hide button, and its message under it.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { fieldStyles } from './TextField';

export default function PasswordField({ label, value, onChangeText, error, autoComplete, onSubmitEditing }) {
  // TODO 5: keep visible (false) in state, and make the button turn it over: setVisible((v) => !v). The box
  // hides the letters while visible is false: secureTextEntry={!visible}. Tell screen readers what the
  // button will do: accessibilityLabel is 'Show password' while hidden and 'Hide password' while shown.
  // Passwords are typed as they are, so the box also needs autoCapitalize="none" and autoCorrect={false}.
  const [visible, setVisible] = useState(false);

  return (
    <View style={fieldStyles.block}>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          autoComplete={autoComplete}
          accessibilityLabel={label}
          style={[fieldStyles.input, styles.input, error ? fieldStyles.inputError : null]}
        />
        <Pressable onPress={() => setVisible((v) => !v)} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
          <Text style={styles.toggleText}>{visible ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      {error ? <Text style={fieldStyles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1 },
  toggle: {
    minWidth: 64, minHeight: 50, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center',
    justifyContent: 'center', backgroundColor: '#ecebf6',
  },
  pressed: { opacity: 0.7 },
  toggleText: { fontSize: 15, fontWeight: '700', color: '#4b3fb0' },
});
