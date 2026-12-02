import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { OceanBackground, OceanButton, OceanCard, OceanHeader } from '@/components/ocean-ui';
import { ThemedText } from '@/components/themed-text';

/*
 * UI-only prototype plan:
 * - Replace previewSightings with GET /sightings/me.
 * - The record button will navigate to a species picker, then POST /sightings.
 * - Edit and delete will call PATCH and DELETE /sightings/{id}.
 * - The API must enforce ownership so users only see and change their own records.
 */
const previewSightings = [
  {
    id: 'preview-1',
    species: 'Ochre sea star',
    date: 'November 28, 2026',
    habitat: 'Rocky intertidal pool',
    notes: 'Found three clustered beneath a shaded ledge.',
  },
  {
    id: 'preview-2',
    species: 'Aggregating anemone',
    date: 'November 16, 2026',
    habitat: 'Mid intertidal rocks',
    notes: 'A dense carpet of clones near the trail overlook.',
  },
];

export default function SightingsScreen() {
  const { session } = useAuth();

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
            <View style={styles.section}>
              <View style={styles.sectionHeading}>
                <ThemedText type="default" style={styles.sectionTitle}>Recent sightings</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">2 saved</ThemedText>
              </View>
              {previewSightings.map((sighting) => (
                <SightingCard key={sighting.id} {...sighting} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </OceanBackground>
  );
}

function SightingCard({
  species,
  date,
  habitat,
  notes,
}: (typeof previewSightings)[number]) {
  return (
    <OceanCard style={styles.sightingCard}>
      <View style={styles.sightingHeader}>
        <View style={styles.sightingCopy}>
          <ThemedText type="smallBold" themeColor="primary">SIGHTING</ThemedText>
          <ThemedText type="default" style={styles.cardTitle}>{species}</ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">{date}</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">{habitat}</ThemedText>
      <ThemedText>{notes}</ThemedText>
      <View style={styles.cardActions}>
        {/* TODO(API): Open an edit form and save changes with PATCH /sightings/{id}. */}
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${species} sighting`} style={styles.textAction}>
          <ThemedText type="linkPrimary">Edit</ThemedText>
        </Pressable>
        {/* TODO(API): Confirm, then delete this record with DELETE /sightings/{id}. */}
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${species} sighting`} style={styles.textAction}>
          <ThemedText type="linkPrimary">Delete</ThemedText>
        </Pressable>
      </View>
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
  cardActions: { flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.one },
  textAction: { minWidth: 48, minHeight: 44, justifyContent: 'center' },
});
