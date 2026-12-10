import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { pollGithubDeviceFlow, startGithubDeviceFlow } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton, OceanCard } from './ocean-ui';
import { ThemedText } from './themed-text';

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export function GithubSignIn() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [userCode, setUserCode] = useState('');

  async function signIn() {
    if (busy) return;
    setBusy(true);
    setMessage('');
    setUserCode('');
    try {
      const authorization = await startGithubDeviceFlow();
      setUserCode(authorization.user_code);
      setMessage(`Enter the code at ${authorization.verification_uri}.`);
      void WebBrowser.openBrowserAsync(authorization.verification_uri);

      let interval = Math.max(authorization.interval, 5) * 1000;
      const expiresAt = Date.now() + authorization.expires_in * 1000;
      while (Date.now() < expiresAt) {
        await sleep(interval);
        const result = await pollGithubDeviceFlow(authorization.device_code);
        if (result.status === 'authorized' && result.session) {
          auth.signIn(result.session);
          return;
        }
        if (result.status === 'slow_down') interval += 5000;
      }
      setMessage('The GitHub sign-in code expired. Please try again.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'GitHub sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (auth.session) return null;

  return (
    <View style={styles.container}>
      <OceanButton
        label={busy ? 'Waiting for GitHub…' : 'Continue with GitHub'}
        disabled={busy}
        onPress={() => void signIn()}
      />
      {!!userCode && (
        <OceanCard style={styles.instructions}>
          <ThemedText type="smallBold" themeColor="primary">GITHUB VERIFICATION CODE</ThemedText>
          <ThemedText style={styles.code}>{userCode}</ThemedText>
          <ThemedText style={styles.centered}>{message}</ThemedText>
        </OceanCard>
      )}
      {!!message && !userCode && <ThemedText accessibilityLiveRegion="polite" style={styles.centered}>{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', gap: 12, width: '100%', maxWidth: 420 },
  instructions: { alignItems: 'center', gap: 8 },
  code: { fontSize: 26, fontWeight: '800', letterSpacing: 2 },
  centered: { textAlign: 'center' },
});
