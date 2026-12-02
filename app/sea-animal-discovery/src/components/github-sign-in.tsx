import { CodeChallengeMethod, makeRedirectUri, ResponseType, useAuthRequest } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { exchangeGithubCode } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton } from './ocean-ui';
import { ThemedText } from './themed-text';

WebBrowser.maybeCompleteAuthSession();

const discovery = { authorizationEndpoint: 'https://github.com/login/oauth/authorize' };
const clientId = process.env.EXPO_PUBLIC_GITHUB_CLIENT_ID ?? '';
const redirectUri = makeRedirectUri({
  native: process.env.EXPO_PUBLIC_GITHUB_NATIVE_REDIRECT_URI ?? 'seaanimaldiscovery:/oauthredirect',
  scheme: 'seaanimaldiscovery',
  path: 'oauthredirect',
});

export function GithubSignIn() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [state, setState] = useState(() => Crypto.randomUUID());
  const [request, , promptAsync] = useAuthRequest({
    clientId,
    redirectUri,
    state,
    responseType: ResponseType.Code,
    scopes: ['read:user', 'user:email'],
    usePKCE: true,
    codeChallengeMethod: CodeChallengeMethod.S256,
  }, discovery);

  async function signIn() {
    if (!request?.codeVerifier || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await promptAsync();
      if (result.type === 'success' && result.params.code) {
        auth.signIn(await exchangeGithubCode(result.params.code, request.codeVerifier, redirectUri));
      } else {
        setMessage(result.type === 'error' ? 'GitHub sign-in failed. Please try again.' : 'Sign-in was cancelled.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
      setState(Crypto.randomUUID());
    }
  }

  if (auth.session) return null;

  return (
    <View style={styles.container}>
      <OceanButton
        label={busy ? 'Signing in…' : 'Continue with GitHub'}
        disabled={!clientId || !request || busy}
        onPress={signIn}
      />
      {!clientId && <ThemedText style={styles.centered}>GitHub sign-in has not been configured.</ThemedText>}
      {!!message && <ThemedText accessibilityLiveRegion="polite" style={styles.centered}>{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', gap: 12, width: '100%', maxWidth: 420 },
  centered: { textAlign: 'center' },
});
