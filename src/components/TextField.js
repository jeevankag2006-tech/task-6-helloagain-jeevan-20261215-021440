// A labelled box to type in, with its message under it. Done for you. Every prop it does not use itself,
// such as keyboardType or autoComplete, goes on to the TextInput.
import { StyleSheet, Text, TextInput, View } from 'react-native';

export default function TextField({ label, error, style, ...input }) {
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={[styles.input, error ? styles.inputError : null, style]} {...input} />
      {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  block: { gap: 6 },
  label: { fontSize: 15, fontWeight: '600', color: '#24223a' },
  input: {
    minHeight: 50, paddingHorizontal: 14, fontSize: 16, color: '#1c1a2e', backgroundColor: '#ffffff',
    borderWidth: 1, borderColor: '#c9c6dc', borderRadius: 12,
  },
  inputError: { borderColor: '#b3261e', borderWidth: 2 },
  error: { fontSize: 14, color: '#b3261e' },
});
const styles = fieldStyles;
