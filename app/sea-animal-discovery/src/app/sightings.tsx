import { Link } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { apiRequest } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { OceanBackground, OceanButton, OceanCard, OceanHeader } from '@/components/ocean-ui';
import { StateMessage } from '@/components/state-message';
import { ThemedText } from '@/components/themed-text';
import { useLoad } from '@/hooks/use-load';
import { listSpecies } from '@/species/api';
import { createSightingApi, type Sighting, validateSightingInput } from '@/sighting/api-client';

type DisplaySighting = Sighting & { species_name: string };

export default function SightingsScreen() {
  const { session } = useAuth();
  const token = session?.access_token;
  const load = useCallback(async (): Promise<DisplaySighting[]> => {
    if (!token) return [];
    const [sightings, species] = await Promise.all([
      createSightingApi((path, init) => apiRequest(path, token, init)).listMySightings(),
      listSpecies(),
    ]);
    return sightings.map((sighting) => ({
      ...sighting,
      species_name: species.find((item) => item.id === sighting.species_id)?.common_name
        ?? sighting.species_id,
    }));
  }, [token]);
  const { state, retry } = useLoad(load);

  return (
    <OceanBackground>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <OceanCard style={styles.hero}>
            <OceanHeader
              eyebrow="YOUR DISCOVERIES"
              title="My sightings"
              subtitle="Keep a personal record of the sea animals you discover along the shore."
              align="center"
            />
            <Link href="/species" asChild>
              <OceanButton label="Record a sighting →" onPress={() => undefined} />
            </Link>
          </OceanCard>

          {!session ? (
            <OceanCard style={styles.emptyCard}>
              <ThemedText type="default" style={styles.cardTitle}>Sign in to save discoveries</ThemedText>
              <ThemedText themeColor="textSecondary">
                Your sightings will be linked to your account so you can revisit them later.
              </ThemedText>
              <Link href="/" asChild>
                <OceanButton label="Go to sign in" onPress={() => undefined} variant="secondary" />
              </Link>
            </OceanCard>
          ) : (
            <SightingsContent state={state} onRetry={retry} token={session.access_token} />
          )}
        </View>
      </ScrollView>
    </OceanBackground>
  );
}

function SightingsContent({
  state,
  onRetry,
  token,
}: {
  state: ReturnType<typeof useLoad<DisplaySighting[]>>['state'];
  onRetry: () => void;
  token: string;
}) {
  if (state.status === 'loading') {
    return <StateMessage kind="loading" message="Loading your sightings…" />;
  }
  if (state.status === 'error') {
    return <StateMessage kind="error" message={state.message} onRetry={onRetry} />;
  }
  if (state.data.length === 0) {
    return (
      <OceanCard style={styles.emptyCard}>
        <ThemedText type="default" style={styles.cardTitle}>No sightings yet</ThemedText>
        <ThemedText themeColor="textSecondary">
          Choose a species to record your first discovery.
        </ThemedText>
      </OceanCard>
    );
  }
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <ThemedText type="default" style={styles.sectionTitle}>Recent sightings</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {state.data.length} saved
        </ThemedText>
      </View>
      {state.data.map((sighting) => (
        <SightingCard key={sighting.id} sighting={sighting} token={token} onChanged={onRetry} />
      ))}
    </View>
  );
}

function SightingCard({
  sighting,
  token,
  onChanged,
}: {
  sighting: DisplaySighting;
  token: string;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(sighting.sighting_date);
  const [notes, setNotes] = useState(sighting.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function startEditing() {
    setDate(sighting.sighting_date);
    setNotes(sighting.notes ?? '');
    setError('');
    setEditing(true);
  }

  async function saveChanges() {
    if (busy) return;
    const validation = validateSightingInput({
      species_id: sighting.species_id,
      sighting_date: date,
      notes,
    });
    const validationMessage = validation.sighting_date ?? validation.notes;
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setBusy(true);
    setError('');
    try {
      await createSightingApi((path, init) => apiRequest(path, token, init)).updateSighting(sighting.id, {
        sighting_date: date,
        notes,
      });
      setEditing(false);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update this sighting.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    const message = `Remove your ${sighting.species_name} sighting permanently?`;

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete sighting?\n\n${message}`)) {
        void deleteSighting();
      }
      return;
    }

    Alert.alert(
      'Delete sighting?',
      message,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void deleteSighting() },
      ],
    );
  }

  async function deleteSighting() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await createSightingApi((path, init) => apiRequest(path, token, init)).deleteSighting(sighting.id);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to delete this sighting.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <OceanCard style={styles.sightingCard}>
      <View style={styles.sightingHeader}>
        <View style={styles.sightingCopy}>
          <ThemedText type="smallBold" themeColor="primary">SIGHTING</ThemedText>
          <ThemedText type="default" style={styles.cardTitle}>{sighting.species_name}</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">{sighting.sighting_date}</ThemedText>
      </View>
      {editing ? (
        <View style={styles.editFields}>
          <TextInput
            accessibilityLabel={`Date for ${sighting.species_name} sighting`}
            editable={!busy}
            onChangeText={setDate}
            style={styles.input}
            value={date}
          />
          <TextInput
            accessibilityLabel={`Notes for ${sighting.species_name} sighting`}
            editable={!busy}
            maxLength={500}
            multiline
            onChangeText={setNotes}
            style={[styles.input, styles.notesInput]}
            value={notes}
          />
          {!!error && <ThemedText accessibilityRole="alert" style={styles.error}>{error}</ThemedText>}
          <View style={styles.actions}>
            <OceanButton label="Save" compact disabled={busy} onPress={() => void saveChanges()} />
            <OceanButton
              label="Cancel"
              compact
              variant="ghost"
              disabled={busy}
              onPress={() => setEditing(false)}
            />
          </View>
        </View>
      ) : (
        <>
          {!!sighting.notes && <ThemedText>{sighting.notes}</ThemedText>}
          {!!error && <ThemedText accessibilityRole="alert" style={styles.error}>{error}</ThemedText>}
          <View style={styles.actions}>
            <OceanButton label="Edit" compact variant="ghost" disabled={busy} onPress={startEditing} />
            <OceanButton label="Delete" compact variant="danger" disabled={busy} onPress={confirmDelete} />
          </View>
        </>
      )}
    </OceanCard>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  contentContainer: {
    alignItems: 'center',
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
  },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  hero: { width: '100%', alignItems: 'center', gap: Spacing.two },
  section: { width: '100%', gap: Spacing.two },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontWeight: '700' },
  emptyCard: { width: '100%', gap: Spacing.two },
  sightingCard: { width: '100%', gap: Spacing.two },
  sightingHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  sightingCopy: { flex: 1, minWidth: 0, gap: Spacing.one },
  cardTitle: { fontWeight: '700' },
  editFields: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#5D9EAA',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    color: '#E8FBFF',
  },
  notesInput: { minHeight: 96, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  error: { color: '#FFB4AB' },
});
