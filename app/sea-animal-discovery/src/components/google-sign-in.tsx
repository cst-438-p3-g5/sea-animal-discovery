import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { exchangeGoogleNativeCode } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton } from './ocean-ui';
import { ThemedText } from './themed-text';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';

export function GoogleSignIn() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (webClientId) {
      GoogleSignin.configure({ webClientId, offlineAccess: true });
    }
  }, []);

  async function signIn() {
    if (busy || !webClientId) return;
    setBusy(true);
    setMessage('');
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const result = await GoogleSignin.signIn();
      if (isSuccessResponse(result)) {
        if (!result.data.serverAuthCode) {
          throw new Error('Google did not return a server authorization code.');
        }
        auth.signIn(await exchangeGoogleNativeCode(result.data.serverAuthCode));
      } else {
        setMessage('Sign-in was cancelled.');
      }
    } catch (error) {
      if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) {
        setMessage('Sign-in was cancelled.');
      } else {
        setMessage(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (auth.session) return null;

  return (
    <View style={styles.container}>
      <OceanButton
        label={busy ? 'Signing in…' : 'Continue with Google'}
        disabled={!webClientId || busy}
        onPress={signIn}
      />
      {!webClientId && <ThemedText style={styles.centered}>Google sign-in has not been configured.</ThemedText>}
      {!!message && <ThemedText accessibilityLiveRegion="polite" style={styles.centered}>{message}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', gap: 12, width: '100%', maxWidth: 420 },
  centered: { textAlign: 'center' },
});
