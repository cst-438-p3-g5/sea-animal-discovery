import { useState } from 'react';
import { Pressable, StyleSheet, TextInput } from 'react-native';

import { useAuth } from '@/auth/context';
import { Spacing } from '@/constants/theme';
import { createSightingApi, validateSightingInput, type SightingInput } from '@/sighting/api-client';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export function SightingForm({ speciesId }: { speciesId: string }) {
  const auth = useAuth();
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!auth.session) {
    return (
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Record a sighting</ThemedText>
        <ThemedText themeColor="textSecondary">Sign in to record this species.</ThemedText>
      </ThemedView>
    );
  }

  async function submit() {
    if (busy) return;
    const input: SightingInput = { species_id: speciesId, sighting_date: date, notes };
    const validation = validateSightingInput(input);
    setErrors(validation);
    setMessage('');
    if (Object.keys(validation).length > 0) return;

    setBusy(true);
    try {
      await createSightingApi(auth.request).createSighting(input);
      setDate('');
      setNotes('');
      setMessage('Sighting saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save the sighting.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold" accessibilityRole="header">Record a sighting</ThemedText>
      <ThemedText themeColor="textSecondary">Dates must use YYYY-MM-DD.</ThemedText>
      <TextInput
        accessibilityLabel="Sighting date"
        editable={!busy}
        onChangeText={setDate}
        placeholder="Sighting date (YYYY-MM-DD)"
        placeholderTextColor="#666"
        style={styles.input}
        value={date}
      />
      {!!errors.sighting_date && <ErrorText message={errors.sighting_date} />}
      <TextInput
        accessibilityLabel="Notes"
        editable={!busy}
        maxLength={500}
        multiline
        onChangeText={setNotes}
        placeholder="Notes (optional)"
        placeholderTextColor="#666"
        style={[styles.input, styles.notes]}
        value={notes}
      />
      {!!errors.notes && <ErrorText message={errors.notes} />}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={submit}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <ThemedText type="smallBold">{busy ? 'Saving…' : 'Save sighting'}</ThemedText>
      </Pressable>
      {!!message && <ThemedText accessibilityLiveRegion="polite">{message}</ThemedText>}
    </ThemedView>
  );
}

function ErrorText({ message }: { message: string }) {
  return <ThemedText accessibilityRole="alert" style={styles.error}>{message}</ThemedText>;
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 6,
    paddingHorizontal: 12,
    color: '#111',
    backgroundColor: '#fff',
  },
  notes: { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    paddingHorizontal: 16,
    backgroundColor: '#d8e7ff',
  },
  error: { color: '#b00020' },
  pressed: { opacity: 0.7 },
});
