import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';

import { useAuth } from '@/auth/context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { listSpecies, type Species } from '@/species/api';
import { OceanCard } from './ocean-ui';
import { ThemedText } from './themed-text';

export function HomeDashboard() {
  const { session } = useAuth();
  const { state } = useLoad(listSpecies);
  const featuredSpecies = state.status === 'success' ? state.data.slice(0, 3) : [];
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    if (featuredSpecies.length < 2) return;

    const rotation = setInterval(() => {
      setFeaturedIndex((current) => (current + 1) % featuredSpecies.length);
    }, 5000);

    return () => clearInterval(rotation);
  }, [featuredSpecies.length]);

  if (!session) return null;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <OceanCard style={styles.hero}>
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
        </OceanCard>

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
          {featuredSpecies.length > 0 && (
            <FeaturedSpeciesCarousel
              species={featuredSpecies}
              activeIndex={featuredIndex % featuredSpecies.length}
              onPrevious={() => setFeaturedIndex((current) => (
                (current - 1 + featuredSpecies.length) % featuredSpecies.length
              ))}
              onNext={() => setFeaturedIndex((current) => (
                (current + 1) % featuredSpecies.length
              ))}
              onSelect={setFeaturedIndex}
            />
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
            href="/species"
            title="Record a sighting"
            description="Choose a species, then save the date and notes from its profile."
          />
          <DashboardLink
            href="/sightings"
            title="My sightings"
            description="Review your saved discoveries and keep your records accurate."
          />
        </View>

        <OceanCard style={styles.nextStep}>
          <ThemedText type="default" style={styles.nextStepTitle}>
            Start your discovery
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            Choose Browse species above to see the catalog and begin exploring.
          </ThemedText>
        </OceanCard>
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
  href: '/species' | '/sightings';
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
        <OceanCard selected={prominent} style={[styles.actionCard, prominent && styles.prominentAction]}>
          <ThemedText type="default" style={styles.actionTitle}>
            {title}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{description}</ThemedText>
          <ThemedText type="linkPrimary">Open →</ThemedText>
        </OceanCard>
      </Pressable>
    </Link>
  );
}

function FeaturedSpeciesCarousel({
  species,
  activeIndex,
  onPrevious,
  onNext,
  onSelect,
}: {
  species: Species[];
  activeIndex: number;
  onPrevious: () => void;
  onNext: () => void;
  onSelect: (index: number) => void;
}) {
  const activeSpecies = species[activeIndex];

  return (
    <View style={styles.featuredCarousel}>
      <FeaturedSpeciesCard species={activeSpecies} />
      {species.length > 1 && (
        <View style={styles.carouselControls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show previous featured species"
            onPress={onPrevious}
            style={styles.carouselButton}>
            <ThemedText type="smallBold" themeColor="primary">←</ThemedText>
          </Pressable>
          <View style={styles.carouselPages}>
            {species.map((item, index) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Show ${item.common_name}`}
                accessibilityState={{ selected: index === activeIndex }}
                onPress={() => onSelect(index)}
                style={styles.pageButton}>
                <View style={[styles.pageDot, index === activeIndex && styles.activePageDot]} />
              </Pressable>
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show next featured species"
            onPress={onNext}
            style={styles.carouselButton}>
            <ThemedText type="smallBold" themeColor="primary">→</ThemedText>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function FeaturedSpeciesCard({ species }: { species: Species }) {
  return (
    <Link href={{ pathname: '/species/[id]', params: { id: species.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${species.common_name}. Open species profile.`}
        style={({ pressed }) => [styles.featuredCard, pressed && styles.pressed]}>
        <OceanCard style={styles.featuredCardContent}>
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
        </OceanCard>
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
  featuredCarousel: { width: '100%', minWidth: 0, gap: Spacing.one },
  featuredCard: { width: '100%', minWidth: 0, borderRadius: Spacing.three },
  featuredCardContent: { minHeight: 190, padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.two },
  carouselControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  carouselButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  carouselPages: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  pageButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  pageDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#8ABCC4' },
  activePageDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#087E8B' },
  actions: { gap: Spacing.three },
  action: { borderRadius: Spacing.three },
  actionCard: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
  prominentAction: { marginTop: Spacing.one },
  actionTitle: { fontWeight: '700' },
  nextStep: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.one },
  nextStepTitle: { fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
