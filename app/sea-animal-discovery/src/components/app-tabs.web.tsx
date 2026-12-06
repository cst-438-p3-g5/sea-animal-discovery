import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { useTheme } from '@/hooks/use-theme';

export default function AppTabs() {
  const theme = useTheme();

  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList style={[styles.navShell, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="smallBold" themeColor="primary" style={styles.brand}>SEA ANIMAL DISCOVERY</ThemedText>
        <TabTrigger name="index" href="/" style={styles.tabTrigger}>
          <ThemedText type="smallBold">Discover</ThemedText>
        </TabTrigger>
        <TabTrigger name="species" href="/species" style={styles.tabTrigger}>
          <ThemedText type="smallBold">Species</ThemedText>
        </TabTrigger>
        <TabTrigger name="sightings" href="/sightings" style={styles.tabTrigger}>
          <ThemedText type="smallBold">My Sightings</ThemedText>
        </TabTrigger>
        <TabTrigger name="admin" href="/admin" style={styles.tabTrigger}>
          <ThemedText type="smallBold">Admin</ThemedText>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  navShell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#5D9EAA',
    gap: 24,
  },
  brand: { letterSpacing: 1.2 },
  tabList: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabTrigger: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  slot: { flex: 1 },
});
