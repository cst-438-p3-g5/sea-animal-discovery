import { PropsWithChildren } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { Spacing, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export function OceanBackground({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const theme = useTheme();

  return (
    <ThemedView style={[styles.background, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[styles.glow, styles.glowTop, { backgroundColor: theme.backgroundElement }]} />
        <View style={[styles.glow, styles.glowBottom, { backgroundColor: theme.backgroundSelected }]} />
        <View style={[styles.bubble, styles.bubbleOne, { borderColor: theme.primary }]} />
        <View style={[styles.bubble, styles.bubbleTwo, { borderColor: theme.accent }]} />
        <View style={[styles.bubble, styles.bubbleThree, { borderColor: theme.primary }]} />
      </View>
      {children}
    </ThemedView>
  );
}

export function OceanCard({
  children,
  style,
  selected = false,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; selected?: boolean }>) {
  return (
    <ThemedView
      type={selected ? 'backgroundSelected' : 'backgroundElement'}
      style={[styles.card, style]}>
      {children}
    </ThemedView>
  );
}

export function OceanButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  compact?: boolean;
}) {
  const theme = useTheme();
  const isDanger = variant === 'danger';
  const surface: ThemeColor = variant === 'primary'
    ? 'primary'
    : variant === 'secondary'
      ? 'backgroundSelected'
      : 'background';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, compact && styles.compactButton, pressed && styles.pressed]}>
      <ThemedView
        type={surface}
        style={[styles.buttonSurface, variant === 'ghost' && styles.ghostButton, isDanger && styles.dangerButton]}>
        <ThemedText
          type="smallBold"
          style={{ color: variant === 'primary' || isDanger ? '#FFFFFF' : theme.primary }}>
          {label}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

export function OceanHeader({
  eyebrow,
  title,
  subtitle,
  align = 'left',
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  align?: 'left' | 'center';
}) {
  return (
    <View style={[styles.header, align === 'center' && styles.centerHeader]}>
      <ThemedText type="smallBold" themeColor="primary">
        {eyebrow}
      </ThemedText>
      <ThemedText type="subtitle" style={align === 'center' && styles.centerText}>
        {title}
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={align === 'center' && styles.centerText}>
        {subtitle}
      </ThemedText>
    </View>
  );
}

export function OceanMark() {
  const theme = useTheme();
  return (
    <View style={[styles.mark, { backgroundColor: theme.primary }]} accessibilityLabel="Sea Animal Discovery logo">
      <ThemedText style={styles.markText}>≈</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, overflow: 'hidden' },
  glow: { position: 'absolute', borderRadius: 999, opacity: 0.55 },
  glowTop: { width: 360, height: 360, top: -210, right: -110 },
  glowBottom: { width: 440, height: 440, bottom: -280, left: -180 },
  bubble: { position: 'absolute', borderWidth: 2, borderRadius: 999, opacity: 0.24 },
  bubbleOne: { width: 42, height: 42, top: '16%', right: '12%' },
  bubbleTwo: { width: 20, height: 20, top: '27%', left: '10%' },
  bubbleThree: { width: 64, height: 64, bottom: '12%', right: '8%' },
  card: { minWidth: 0, borderRadius: Spacing.four, padding: Spacing.four },
  button: { width: '100%', borderRadius: Spacing.four, overflow: 'hidden' },
  compactButton: { width: 'auto', minWidth: 96 },
  buttonSurface: { alignItems: 'center', justifyContent: 'center', minHeight: 48, paddingHorizontal: Spacing.four, borderRadius: Spacing.four },
  ghostButton: { borderWidth: 1, borderColor: '#5D9EAA' },
  dangerButton: { backgroundColor: '#B00020' },
  pressed: { opacity: 0.72 },
  header: { gap: Spacing.two },
  centerHeader: { width: '100%', alignItems: 'center' },
  centerText: { textAlign: 'center' },
  mark: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  markText: { color: '#FFFFFF', fontSize: 36, lineHeight: 40, fontWeight: '700' },
});
