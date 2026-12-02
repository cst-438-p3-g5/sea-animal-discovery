import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { OceanButton, OceanCard } from '@/components/ocean-ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props =
  | { kind: 'loading'; message?: string }
  | { kind: 'empty'; message: string }
  | { kind: 'error'; message: string; onRetry: () => void };

/** One clear message for the loading, empty, and error states of a screen. */
export function StateMessage(props: Props) {
  const theme = useTheme();

  if (props.kind === 'loading') {
    return (
      <OceanCard style={styles.container}>
        <ActivityIndicator size="large" color={theme.text} />
        <ThemedText themeColor="textSecondary">{props.message ?? 'Loading…'}</ThemedText>
      </OceanCard>
    );
  }

  if (props.kind === 'empty') {
    return (
      <OceanCard style={styles.container}>
        <ThemedText type="subtitle" style={styles.centerText}>
          Nothing here yet
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.centerText}>
          {props.message}
        </ThemedText>
      </OceanCard>
    );
  }

  return (
    <OceanCard style={styles.container}>
      <ThemedText type="subtitle" style={styles.centerText}>
        Something went wrong
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.centerText}>
        {props.message}
      </ThemedText>
      <OceanButton label="Try again" variant="secondary" onPress={props.onRetry} />
    </OceanCard>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  centerText: { textAlign: 'center' },
});
