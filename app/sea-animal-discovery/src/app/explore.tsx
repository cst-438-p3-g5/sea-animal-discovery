import { Link } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { OceanBackground, OceanCard, OceanButton, OceanHeader } from '@/components/ocean-ui';
import { ThemedText } from '@/components/themed-text';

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
    <OceanBackground>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <OceanCard style={styles.hero}>
            <OceanHeader
              eyebrow="YOUR OCEAN GUIDE"
              title="Make every discovery count."
              subtitle="Sea Animal Discovery turns curiosity into a simple path from first sighting to a better understanding of ocean life."
            />
            <Link href="/species" asChild>
              <OceanButton label="Browse the catalog →" onPress={() => undefined} />
            </Link>
          </OceanCard>

          <View style={styles.section}>
            <ThemedText type="default" style={styles.sectionTitle}>
              A simple way to explore
            </ThemedText>
            {discoverySteps.map((step) => (
              <OceanCard key={step.number} style={styles.stepCard}>
                <ThemedText type="smallBold" themeColor="textSecondary">{step.number}</ThemedText>
                <View style={styles.stepCopy}>
                  <ThemedText type="default" style={styles.stepTitle}>{step.title}</ThemedText>
                  <ThemedText themeColor="textSecondary">{step.description}</ThemedText>
                </View>
              </OceanCard>
            ))}
          </View>
        </View>
      </ScrollView>
    </OceanBackground>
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
  section: { gap: Spacing.two },
  sectionTitle: { fontWeight: '700', marginBottom: Spacing.one },
  stepCard: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderRadius: Spacing.three },
  stepCopy: { flex: 1, gap: Spacing.one },
  stepTitle: { fontWeight: '700' },
});
