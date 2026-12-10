import { StyleSheet, TextInput, View } from 'react-native';
import { useState } from 'react';

import { deleteAccount, MAX_DISPLAY_NAME, updateProfile, validateDisplayName, type User } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction } from './confirm-action';
import { OceanButton, OceanCard } from './ocean-ui';
import { ThemedText } from './themed-text';

export function AuthStatus() {
  const auth = useAuth();
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');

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
    confirmAction(
      'Delete account?',
      'Your profile and personal sightings will be permanently deleted.',
      'Delete account',
      () => void removeAccount(),
    );
  }

  function startEditing() {
    if (!auth.session) return;
    setDisplayName(auth.session.user.display_name);
    setMessage('');
    setEditing(true);
  }

  async function saveProfile() {
    if (!auth.session || busy) return;
    const invalid = validateDisplayName(displayName);
    if (invalid) {
      setMessage(invalid);
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      auth.updateUser(await updateProfile(auth.session.access_token, displayName));
      setEditing(false);
      setMessage('Profile saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save your profile.');
    } finally {
      setBusy(false);
    }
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
        {editing ? (
          <TextInput
            accessibilityLabel="Display name"
            autoComplete="name"
            editable={!busy}
            maxLength={MAX_DISPLAY_NAME + 10}
            onChangeText={setDisplayName}
            onSubmitEditing={() => void saveProfile()}
            style={[styles.input, { color: theme.text, borderColor: theme.textSecondary, backgroundColor: theme.background }]}
            value={displayName}
          />
        ) : (
          <ThemedText>{auth.session.user.display_name}</ThemedText>
        )}
      </View>
      <View style={styles.actions}>
        {editing ? (
          <>
            <OceanButton label="Save profile" compact disabled={busy} onPress={() => void saveProfile()} />
            <OceanButton
              label="Cancel"
              variant="secondary"
              compact
              disabled={busy}
              onPress={() => { setEditing(false); setMessage(''); }}
            />
          </>
        ) : (
          <OceanButton label="Edit profile" variant="ghost" compact disabled={busy} onPress={startEditing} />
        )}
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
  input: { minWidth: 220, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' },
  message: { width: '100%' },
});
