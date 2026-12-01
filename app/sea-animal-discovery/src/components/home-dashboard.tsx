import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export function HomeDashboard() {
  const { session } = useAuth();

  if (!session) return null;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <ThemedText type="subtitle" accessibilityRole="header">
          Welcome back, {session.user.display_name}
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.intro}>
          Discover sea animals, learn about their habitats, and keep exploring the ocean.
        </ThemedText>

        <View style={styles.actions}>
          <DashboardLink
            href="/species"
            title="Browse species"
            description="Explore the catalog and open a profile for any animal."
          />
          <DashboardLink
            href="/explore"
            title="Explore the app"
            description="Learn how Sea Animal Discovery helps you find new species."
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
}: {
  href: '/species' | '/explore';
  title: string;
  description: string;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${title}. ${description}`}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <ThemedView type="backgroundElement" style={styles.actionCard}>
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

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  contentContainer: {
    alignItems: 'center',
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
  },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  intro: { fontSize: 17, lineHeight: 25 },
  actions: { gap: Spacing.three },
  action: { borderRadius: Spacing.three },
  actionCard: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
  actionTitle: { fontWeight: '700' },
  nextStep: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.one },
  nextStepTitle: { fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
