import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { listSpecies, type Species } from '@/species/api';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export function HomeDashboard() {
  const { session } = useAuth();
  const { state } = useLoad(listSpecies);

  if (!session) return null;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <ThemedView type="backgroundElement" style={styles.hero}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            SEA ANIMAL DISCOVERY
          </ThemedText>
          <ThemedText type="subtitle" accessibilityRole="header">
            Welcome back, {session.user.display_name}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.intro}>
            Discover sea animals, learn about their habitats, and keep exploring the ocean.
          </ThemedText>
          <DashboardLink
            href="/species"
            title="Explore species"
            description="Browse the catalog and open a profile for any animal."
            prominent
          />
        </ThemedView>

        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <ThemedText type="default" style={styles.sectionTitle}>
              Featured species
            </ThemedText>
            <Link href="/species" asChild>
              <Pressable accessibilityRole="link" accessibilityLabel="See all species">
                <ThemedText type="linkPrimary">See all</ThemedText>
              </Pressable>
            </Link>
          </View>
          {state.status === 'success' && state.data.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.featuredList}>
              {state.data.slice(0, 3).map((species) => (
                <FeaturedSpeciesCard key={species.id} species={species} />
              ))}
            </ScrollView>
          )}
          {state.status === 'loading' && (
            <ThemedText themeColor="textSecondary">Loading featured species…</ThemedText>
          )}
          {state.status === 'error' && (
            <ThemedText themeColor="textSecondary">
              Browse the catalog to discover available species.
            </ThemedText>
          )}
        </View>

        <View style={styles.actions}>
          <DashboardLink
            href="/explore"
            title="Explore the app"
            description="Learn how to identify animals and understand their habitats."
          />
        </View>

        <ThemedView type="backgroundElement" style={styles.nextStep}>
          <ThemedText type="default" style={styles.nextStepTitle}>
            Start your discovery
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            Choose Browse species above to see the catalog and begin exploring.
          </ThemedText>
        </ThemedView>
      </View>
    </ScrollView>
  );
}

function DashboardLink({
  href,
  title,
  description,
  prominent = false,
}: {
  href: '/species' | '/explore';
  title: string;
  description: string;
  prominent?: boolean;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${title}. ${description}`}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <ThemedView
          type={prominent ? 'backgroundSelected' : 'backgroundElement'}
          style={[styles.actionCard, prominent && styles.prominentAction]}>
          <ThemedText type="default" style={styles.actionTitle}>
            {title}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{description}</ThemedText>
          <ThemedText type="linkPrimary">Open →</ThemedText>
        </ThemedView>
      </Pressable>
    </Link>
  );
}

function FeaturedSpeciesCard({ species }: { species: Species }) {
  return (
    <Link href={{ pathname: '/species/[id]', params: { id: species.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${species.common_name}. Open species profile.`}
        style={({ pressed }) => [styles.featuredCard, pressed && styles.pressed]}>
        <ThemedView type="backgroundElement" style={styles.featuredCardContent}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            FEATURED
          </ThemedText>
          <ThemedText type="default" style={styles.actionTitle} numberOfLines={2}>
            {species.common_name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={3}>
            {species.habitat}
          </ThemedText>
          <ThemedText type="linkPrimary">View profile →</ThemedText>
        </ThemedView>
      </Pressable>
    </Link>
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
  intro: { fontSize: 17, lineHeight: 25 },
  section: { gap: Spacing.two },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontWeight: '700' },
  featuredList: { gap: Spacing.two },
  featuredCard: { width: 220, borderRadius: Spacing.three },
  featuredCardContent: { minHeight: 190, padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  actions: { gap: Spacing.three },
  action: { borderRadius: Spacing.three },
  actionCard: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
  prominentAction: { marginTop: Spacing.one },
  actionTitle: { fontWeight: '700' },
  nextStep: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.one },
  nextStepTitle: { fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
