import { Link } from 'expo-router';
import { FlatList, Platform, Pressable, StyleSheet, TextInput } from 'react-native';
import { useState } from 'react';

import { StateMessage } from '@/components/state-message';
import { OceanBackground, OceanCard, OceanHeader } from '@/components/ocean-ui';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { listSpecies, type Species } from '@/species/api';
import { useTheme } from '@/hooks/use-theme';

export default function SpeciesCatalogScreen() {
  const theme = useTheme();
  const { state, retry } = useLoad(listSpecies);
  const [query, setQuery] = useState('');

  const visibleSpecies = state.status === 'success'
    ? state.data.filter((species) =>
      `${species.common_name} ${species.habitat} ${species.identification_details}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()))
    : [];

  return (
    <OceanBackground>
      {state.status === 'loading' && <StateMessage kind="loading" message="Loading species…" />}
      {state.status === 'error' && (
        <StateMessage kind="error" message={state.message} onRetry={retry} />
      )}
      {state.status === 'success' && state.data.length === 0 && (
        <StateMessage kind="empty" message="No species have been added to the catalog." />
      )}
      {state.status === 'success' && state.data.length > 0 && (
        <FlatList
          data={visibleSpecies}
          keyExtractor={(species) => species.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <OceanCard style={styles.header}>
              <OceanHeader
                eyebrow="THE CATALOG"
                title="Meet the species"
                subtitle={`${state.data.length} species to discover. Search by name, habitat, or identification detail.`}
                align="center"
              />
              <TextInput
                accessibilityLabel="Search species"
                placeholder="Search by name or habitat"
                placeholderTextColor={theme.textSecondary}
                value={query}
                onChangeText={setQuery}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </OceanCard>
          }
          ListEmptyComponent={
            <OceanCard style={styles.noResults}>
              <ThemedText type="default" style={styles.name}>No species found</ThemedText>
              <ThemedText themeColor="textSecondary">
                Try a different name, habitat, or identification term.
              </ThemedText>
            </OceanCard>
          }
          renderItem={({ item }) => <SpeciesRow species={item} textColor={theme.textSecondary} />}
        />
      )}
    </OceanBackground>
  );
}

function SpeciesRow({ species, textColor }: { species: Species; textColor: string }) {
  return (
    <Link href={{ pathname: '/species/[id]', params: { id: species.id } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${species.common_name}. Open profile.`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <OceanCard style={styles.card}>
          <ThemedText type="default" style={styles.name}>
            {species.common_name}
          </ThemedText>
          <ThemedText type="small" style={{ color: textColor }} numberOfLines={2}>
            {species.habitat}
          </ThemedText>
        </OceanCard>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  list: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.two,
    paddingTop: Platform.select({ web: Spacing.six + Spacing.three }) ?? Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: { alignItems: 'center', gap: Spacing.one, paddingBottom: Spacing.two },
  searchInput: {
    width: '100%',
    maxWidth: 520,
    borderWidth: 1,
    borderColor: '#8a8d91',
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginTop: Spacing.two,
    fontSize: 16,
  },
  row: { width: '100%', minWidth: 0 },
  card: { width: '100%', minWidth: 0, padding: Spacing.three, borderRadius: Spacing.three, gap: Spacing.one },
  noResults: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.one },
  name: { fontWeight: 700 },
  pressed: { opacity: 0.7 },
});
