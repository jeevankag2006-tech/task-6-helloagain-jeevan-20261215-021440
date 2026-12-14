// The look shared by the three screens. Done for you.
import { StyleSheet } from 'react-native';

export const INK = '#24223a';
export const ACCENT = '#4b3fb0';

export const form = StyleSheet.create({
  safe: { flex: 1 },
  page: { padding: 20, gap: 16 },
  big: { fontSize: 26, fontWeight: '800', color: INK },
  lead: { fontSize: 16, lineHeight: 23, color: '#4a4760' },
  hint: { fontSize: 14, lineHeight: 20, color: '#5d5a73' },
  problem: {
    padding: 12, borderRadius: 12, fontSize: 15, lineHeight: 21, color: '#8c1d18', backgroundColor: '#fbe9e7',
  },
  main: {
    minHeight: 52, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  mainText: { fontSize: 17, fontWeight: '700', color: '#ffffff' },
  second: {
    minHeight: 48, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: ACCENT, backgroundColor: '#ffffff',
  },
  secondText: { fontSize: 16, fontWeight: '700', color: ACCENT },
  danger: {
    minHeight: 48, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#b3261e',
  },
  dangerText: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  card: { padding: 16, gap: 10, borderRadius: 16, backgroundColor: '#ffffff' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: INK },
  cardText: { fontSize: 15, lineHeight: 22, color: '#4a4760' },
  note: { padding: 12, borderRadius: 12, backgroundColor: '#fff4d6' },
  noteText: { fontSize: 15, lineHeight: 21, color: '#5c4400' },
  pressed: { opacity: 0.7 },
  off: { opacity: 0.6 },
});
