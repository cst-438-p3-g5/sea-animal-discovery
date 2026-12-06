import { Link } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { apiRequest } from '@/auth/api';
import { useAuth } from '@/auth/context';
import { OceanBackground, OceanButton, OceanCard, OceanHeader } from '@/components/ocean-ui';
import { StateMessage } from '@/components/state-message';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { createAdminApi, type AdminUser } from '@/admin/api-client';
import type { Sighting } from '@/sighting/api-client';

export default function AdminScreen() {
  const { session } = useAuth();
  const token = session?.access_token;

  return (
    <OceanBackground>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <OceanCard style={styles.hero}>
            <OceanHeader
              eyebrow="ADMINISTRATION"
              title="Manage users"
              subtitle="Review user accounts and their sightings. Admin access is verified by the API."
              align="center"
            />
          </OceanCard>
          {token ? (
            <AdminManagement key={token} token={token} />
          ) : (
            <OceanCard style={styles.emptyCard}>
              <ThemedText type="default" style={styles.cardTitle}>Sign in with an administrator account</ThemedText>
              <Link href="/" asChild>
                <OceanButton label="Go to sign in" onPress={() => undefined} variant="secondary" />
              </Link>
            </OceanCard>
          )}
        </View>
      </ScrollView>
    </OceanBackground>
  );
}

function AdminManagement({ token }: { token: string }) {
  const adminApi = useMemo(
    () => createAdminApi((path, init) => apiRequest(path, token, init)),
    [token],
  );
  const loadUsers = useCallback(() => adminApi.listUsers(), [adminApi]);
  const { state: userState, retry: retryUsers } = useLoad(loadUsers);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [reloadSightings, setReloadSightings] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const selectedUser = userState.status === 'success'
    ? userState.data.find((user) => user.id === selectedUserId)
    : undefined;

  function selectUser(userId: string) {
    setMessage('');
    setSelectedUserId((current) => current === userId ? null : userId);
  }

  function confirmDeleteSighting(userId: string, sighting: Sighting) {
    const confirm = () => { void deleteSighting(userId, sighting); };
    const detail = `Delete the ${sighting.species_id} sighting from ${sighting.sighting_date}?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete sighting?\n\n${detail}`)) confirm();
      return;
    }
    Alert.alert('Delete sighting?', detail, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: confirm },
    ]);
  }

  async function deleteSighting(userId: string, sighting: Sighting) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await adminApi.deleteUserSighting(userId, sighting.id);
      setMessage('Sighting deleted.');
      setReloadSightings((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete this sighting.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDeleteUser(user: AdminUser) {
    const confirm = () => { void deleteUser(user); };
    const detail = `Permanently delete ${user.display_name} (${user.email}) and all of their sightings?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Delete user?\n\n${detail}`)) confirm();
      return;
    }
    Alert.alert('Delete user?', detail, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete user', style: 'destructive', onPress: confirm },
    ]);
  }

  async function deleteUser(user: AdminUser) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await adminApi.deleteUser(user.id);
      setSelectedUserId(null);
      setMessage('User and associated sightings deleted.');
      retryUsers();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to delete this user.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {message ? <ThemedText accessibilityRole="alert" style={styles.message}>{message}</ThemedText> : null}
      {userState.status === 'loading' ? (
        <StateMessage kind="loading" message="Loading users…" />
      ) : userState.status === 'error' ? (
        <StateMessage kind="error" message={userState.message} onRetry={retryUsers} />
      ) : userState.data.length === 0 ? (
        <StateMessage kind="empty" message="There are no user accounts to manage." />
      ) : (
        <View style={styles.section}>
          <ThemedText type="default" style={styles.sectionTitle}>Users ({userState.data.length})</ThemedText>
          {userState.data.map((user) => {
            const selected = selectedUserId === user.id;
            return (
              <OceanCard key={user.id} style={styles.card}>
                <View style={styles.userDetails}>
                  <ThemedText type="smallBold">{user.display_name}</ThemedText>
                  <ThemedText themeColor="textSecondary">{user.email} · {user.role}</ThemedText>
                </View>
                <View style={styles.actions}>
                  <OceanButton
                    label={selected ? 'Hide sightings' : 'View sightings'}
                    compact
                    variant="secondary"
                    disabled={busy}
                    onPress={() => selectUser(user.id)}
                  />
                  <OceanButton
                    label="Delete user"
                    compact
                    variant="danger"
                    disabled={busy}
                    onPress={() => confirmDeleteUser(user)}
                  />
                </View>
              </OceanCard>
            );
          })}
        </View>
      )}

      {selectedUser ? (
        <UserSightingsPanel
          key={`${selectedUser.id}:${reloadSightings}`}
          adminApi={adminApi}
          busy={busy}
          onDelete={confirmDeleteSighting}
          user={selectedUser}
        />
      ) : null}
    </>
  );
}

function UserSightingsPanel({
  adminApi,
  busy,
  onDelete,
  user,
}: {
  adminApi: ReturnType<typeof createAdminApi>;
  busy: boolean;
  onDelete: (userId: string, sighting: Sighting) => void;
  user: AdminUser;
}) {
  const loadSightings = useCallback(() => adminApi.listUserSightings(user.id), [adminApi, user.id]);
  const { state, retry } = useLoad(loadSightings);

  return (
    <View style={styles.section}>
      <ThemedText type="default" style={styles.sectionTitle}>Sightings for {user.display_name}</ThemedText>
      {state.status === 'loading' ? (
        <StateMessage kind="loading" message="Loading this user's sightings…" />
      ) : state.status === 'error' ? (
        <StateMessage kind="error" message={state.message} onRetry={retry} />
      ) : state.data.length === 0 ? (
        <StateMessage kind="empty" message="This user has no sightings." />
      ) : state.data.map((sighting) => (
        <OceanCard key={sighting.id} style={styles.card}>
          <View style={styles.userDetails}>
            <ThemedText type="smallBold">{sighting.species_id}</ThemedText>
            <ThemedText themeColor="textSecondary">{sighting.sighting_date}</ThemedText>
            {sighting.notes ? <ThemedText>{sighting.notes}</ThemedText> : null}
          </View>
          <OceanButton
            label="Delete sighting"
            compact
            variant="danger"
            disabled={busy}
            onPress={() => onDelete(user.id, sighting)}
          />
        </OceanCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  contentContainer: {
    alignItems: 'center',
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
  },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  hero: { width: '100%', alignItems: 'center' },
  section: { width: '100%', gap: Spacing.two },
  sectionTitle: { fontWeight: '700' },
  card: { width: '100%', gap: Spacing.two },
  emptyCard: { width: '100%', alignItems: 'center', gap: Spacing.two },
  cardTitle: { fontWeight: '700', textAlign: 'center' },
  userDetails: { gap: Spacing.one },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  message: { color: '#62D4DF' },
});
