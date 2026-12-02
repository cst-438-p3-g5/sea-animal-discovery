import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { signInAsTestUser } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton } from './ocean-ui';
import { ThemedText } from './themed-text';
import { useTheme } from '@/hooks/use-theme';

const enabled = process.env.EXPO_PUBLIC_ENABLE_TEST_LOGIN === 'true';

export function TestUserSignIn() {
  const auth = useAuth();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  if (!enabled) return null;

  if (auth.session) return null;

  async function signIn() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      auth.signIn(await signInAsTestUser(username, password));
      setPassword('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to sign in as the test user.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <TextInput
        accessibilityLabel="Username"
        autoCapitalize="none"
        autoComplete="username"
        editable={!busy}
        onChangeText={setUsername}
        placeholder="Username"
        placeholderTextColor={theme.textSecondary}
        returnKeyType="next"
        style={[styles.input, { color: theme.text, borderColor: theme.textSecondary, backgroundColor: theme.background }]}
        value={username}
      />
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoComplete="current-password"
        editable={!busy}
        onChangeText={setPassword}
        onSubmitEditing={signIn}
        placeholder="Password"
        placeholderTextColor={theme.textSecondary}
        returnKeyType="done"
        secureTextEntry
        style={[styles.input, { color: theme.text, borderColor: theme.textSecondary, backgroundColor: theme.background }]}
        value={password}
      />
      <OceanButton label={busy ? 'Signing in…' : 'Sign in'} disabled={busy} onPress={signIn} />
      {!!message && <ThemedText accessibilityLiveRegion="polite" style={styles.heading}>{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', width: '100%', maxWidth: 420, gap: 12, alignItems: 'stretch' },
  heading: { textAlign: 'center' },
  input: {
    width: '100%',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: 'transparent',
  },
});
