import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

const discoverySteps = [
  {
    number: '01',
    title: 'Browse',
    description: 'Start with the species catalog and find an animal that catches your eye.',
  },
  {
    number: '02',
    title: 'Learn',
    description: 'Open a profile to learn about identification, habitat, and conservation.',
  },
  {
    number: '03',
    title: 'Keep exploring',
    description: 'Use what you learn to compare species and discover something new.',
  },
];

export default function ExploreScreen() {
  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <ThemedView type="backgroundElement" style={styles.hero}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            YOUR OCEAN GUIDE
          </ThemedText>
          <ThemedText type="subtitle" accessibilityRole="header">
            Make every discovery count.
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.heroText}>
            Sea Animal Discovery turns curiosity into a simple path from first sighting to a
            better understanding of ocean life.
          </ThemedText>
          <Link href="/species" asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Browse the species catalog"
              style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}>
              <ThemedView type="backgroundSelected" style={styles.primaryActionSurface}>
                <ThemedText type="smallBold">Browse the catalog →</ThemedText>
              </ThemedView>
            </Pressable>
          </Link>
        </ThemedView>

        <View style={styles.section}>
          <ThemedText type="default" style={styles.sectionTitle}>
            A simple way to explore
          </ThemedText>
          {discoverySteps.map((step) => (
            <ThemedView key={step.number} type="backgroundElement" style={styles.stepCard}>
              <ThemedText type="smallBold" themeColor="textSecondary">{step.number}</ThemedText>
              <View style={styles.stepCopy}>
                <ThemedText type="default" style={styles.stepTitle}>{step.title}</ThemedText>
                <ThemedText themeColor="textSecondary">{step.description}</ThemedText>
              </View>
            </ThemedView>
          ))}
        </View>
      </View>
    </ScrollView>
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
  hero: { padding: Spacing.four, borderRadius: Spacing.four, gap: Spacing.two },
  heroText: { fontSize: 17, lineHeight: 25 },
  primaryAction: {
    alignSelf: 'flex-start',
  },
  primaryActionSurface: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
  },
  section: { gap: Spacing.two },
  sectionTitle: { fontWeight: '700', marginBottom: Spacing.one },
  stepCard: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three },
  stepCopy: { flex: 1, gap: Spacing.one },
  stepTitle: { fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
