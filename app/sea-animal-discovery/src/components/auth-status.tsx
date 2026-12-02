import { Alert, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { deleteAccount, type User } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanButton, OceanCard } from './ocean-ui';
import { ThemedText } from './themed-text';

export function AuthStatus() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (!auth.session) return null;

  async function checkProfile() {
    setBusy(true);
    setMessage('');
    try {
      const profile = await auth.request<User>('/users/me');
      setMessage(`Authenticated as ${profile.display_name} (${profile.email}).`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load your profile.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete account?',
      'Your profile and personal sightings will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: removeAccount },
      ],
    );
  }

  async function removeAccount() {
    if (!auth.session) return;
    setBusy(true);
    setMessage('');
    try {
      await deleteAccount(auth.session.access_token);
      auth.signOut();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <OceanCard style={styles.container}>
      <View style={styles.identity}>
        <ThemedText type="smallBold" themeColor="primary">SIGNED IN</ThemedText>
        <ThemedText>{auth.session.user.display_name}</ThemedText>
      </View>
      <View style={styles.actions}>
        <OceanButton
          label={busy ? 'Loading…' : 'Check profile'}
          variant="ghost"
          compact
          disabled={busy}
          onPress={checkProfile}
        />
        <OceanButton
          label="Sign out"
          variant="secondary"
          compact
          disabled={busy}
          onPress={() => { auth.signOut(); setMessage(''); }}
        />
        <OceanButton
          label="Delete account"
          variant="danger"
          compact
          disabled={busy}
          onPress={confirmDelete}
        />
      </View>
      {!!message && <ThemedText accessibilityLiveRegion="polite" style={styles.message}>{message}</ThemedText>}
    </OceanCard>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 960, alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 12, paddingHorizontal: 16 },
  identity: { gap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' },
  message: { width: '100%' },
});
