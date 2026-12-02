import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useAuth } from '@/auth/context';
import { OceanButton, OceanCard, OceanHeader } from '@/components/ocean-ui';
import { StateMessage } from '@/components/state-message';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { getSpecies, type Species } from '@/species/api';

export default function SpeciesProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getSpecies(id), [id]);
  const { state, retry } = useLoad(load);

  return (
    <ThemedView style={styles.screen}>
      {state.status === 'success' && <Stack.Screen options={{ title: state.data.common_name }} />}
      <ScrollView contentContainerStyle={styles.content}>
        {Platform.OS === 'web' && (
          <Link href="/species" accessibilityRole="link">
            <ThemedText type="link">← All species</ThemedText>
          </Link>
        )}
        {state.status === 'loading' && <StateMessage kind="loading" message="Loading profile…" />}
        {state.status === 'error' && (
          <StateMessage kind="error" message={state.message} onRetry={retry} />
        )}
        {state.status === 'success' && <Profile species={state.data} />}
      </ScrollView>
    </ThemedView>
  );
}

function Profile({ species }: { species: Species }) {
  return (
    <ThemedView style={styles.profile}>
      <ThemedText type="subtitle" accessibilityRole="header">
        {species.common_name}
      </ThemedText>
      <Section title="How to identify it" body={species.identification_details} />
      <Section title="Where it lives" body={species.habitat} />
      <Section title="Conservation" body={species.conservation_information} />
      <SightingComposer species={species} />
    </ThemedView>
  );
}

/*
 * UI-only prototype plan:
 * - Validate the date and notes in the client before submitting.
 * - POST { species_id, sighting_date, notes } to /sightings.
 * - Replace the local confirmation with API loading, success, and Problem Details states.
 * - Require an authenticated session before allowing a sighting to be saved.
 */
function SightingComposer({ species }: { species: Species }) {
  const { session } = useAuth();
  const theme = useTheme();
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [savedPreview, setSavedPreview] = useState(false);

  if (!session) {
    return (
      <OceanCard style={styles.sightingCard}>
        <OceanHeader
          eyebrow="SAVE A DISCOVERY"
          title="Record a sighting"
          subtitle={`Sign in to save your ${species.common_name} discovery to My Sightings.`}
        />
        <Link href="/" asChild>
          <OceanButton label="Sign in to continue" onPress={() => undefined} />
        </Link>
      </OceanCard>
    );
  }

  return (
    <OceanCard selected style={styles.sightingCard}>
      <OceanHeader
        eyebrow="SAVE A DISCOVERY"
        title="Record a sighting"
        subtitle={`Add the date and a note about this ${species.common_name}.`}
      />
      <View style={styles.formFields}>
        <TextInput
          accessibilityLabel="Sighting date"
          placeholder="Sighting date (YYYY-MM-DD)"
          placeholderTextColor={theme.textSecondary}
          value={date}
          onChangeText={setDate}
          style={[styles.input, { color: theme.text, borderColor: theme.textSecondary }]}
        />
        <TextInput
          accessibilityLabel="Sighting notes"
          placeholder="What did you notice? (optional)"
          placeholderTextColor={theme.textSecondary}
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          style={[styles.input, styles.notesInput, { color: theme.text, borderColor: theme.textSecondary }]}
        />
      </View>
      <OceanButton
        label={savedPreview ? 'Sighting saved in preview' : 'Save sighting'}
        onPress={() => setSavedPreview(true)}
        disabled={savedPreview}
      />
      {savedPreview && (
        <ThemedText themeColor="textSecondary">
          UI preview complete. The API save will be connected next.
        </ThemedText>
      )}
    </OceanCard>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.section}>
      <ThemedText type="smallBold" accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText style={styles.sectionBody}>{body}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.three,
    gap: Spacing.three,
    paddingTop: Platform.select({ web: Spacing.six + Spacing.three }) ?? Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  profile: { width: '100%', minWidth: 0, gap: Spacing.three },
  section: { width: '100%', minWidth: 0, padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  sectionBody: { flexShrink: 1 },
  sightingCard: { gap: Spacing.two },
  formFields: { gap: Spacing.two },
  input: { width: '100%', minHeight: 48, borderWidth: 1, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  notesInput: { minHeight: 112, textAlignVertical: 'top' },
});
