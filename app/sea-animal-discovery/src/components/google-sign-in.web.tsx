import { CodeChallengeMethod, ResponseType, useAuthRequest } from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { exchangeGoogleCode } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton } from './ocean-ui';
import { ThemedText } from './themed-text';

WebBrowser.maybeCompleteAuthSession();

const discovery = { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' };
const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const redirectUri = process.env.EXPO_PUBLIC_GOOGLE_WEB_REDIRECT_URI ?? 'http://localhost:8081';

export function GoogleSignIn() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [state, setState] = useState(() => Crypto.randomUUID());
  const [request, , promptAsync] = useAuthRequest({
    clientId, redirectUri, state,
    responseType: ResponseType.Code,
    scopes: ['openid', 'profile', 'email'],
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
        auth.signIn(await exchangeGoogleCode(result.params.code, request.codeVerifier, redirectUri));
      } else {
        setMessage(result.type === 'error' ? 'Google sign-in failed. Please try again.' : 'Sign-in was cancelled.');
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
        label={busy ? 'Signing in…' : 'Continue with Google'}
        disabled={!clientId || !request || busy}
        onPress={signIn}
      />
      {!clientId && <ThemedText style={styles.centered}>Google sign-in has not been configured.</ThemedText>}
      {!!message && <ThemedText accessibilityLiveRegion="polite" style={styles.centered}>{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, width: '100%', maxWidth: 420 },
  centered: { textAlign: 'center' },
});
