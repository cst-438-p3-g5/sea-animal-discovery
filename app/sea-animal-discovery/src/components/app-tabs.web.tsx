import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet } from 'react-native';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  return (
    <Tabs>
      <ThemedView type="backgroundElement" style={styles.navShell}>
        <ThemedText type="smallBold" themeColor="primary" style={styles.brand}>SEA ANIMAL DISCOVERY</ThemedText>
        <TabList style={styles.tabList}>
          <TabTrigger name="home" href="/" style={styles.tabTrigger}>
            <ThemedText type="smallBold">Discover</ThemedText>
          </TabTrigger>
          <TabTrigger name="species" href="/species" style={styles.tabTrigger}>
            <ThemedText type="smallBold">Species</ThemedText>
          </TabTrigger>
          <TabTrigger name="explore" href="/explore" style={styles.tabTrigger}>
            <ThemedText type="smallBold">Explore</ThemedText>
          </TabTrigger>
        </TabList>
      </ThemedView>
      <TabSlot style={styles.slot} />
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
