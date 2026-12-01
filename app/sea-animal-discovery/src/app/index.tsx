import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GithubSignIn } from '@/components/github-sign-in';
import { GoogleSignIn } from '@/components/google-sign-in';
import { AuthStatus } from '@/components/auth-status';
import { HomeDashboard } from '@/components/home-dashboard';
import { TestUserSignIn } from '@/components/test-user-sign-in';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/auth/context';

export default function HomeScreen() {
  const { session } = useAuth();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {session ? (
          <View style={styles.signedInContent}>
            <HomeDashboard />
            <AuthStatus />
          </View>
        ) : (
          <View style={styles.content}>
            <ThemedText type="title" style={styles.title}>Sea Animal Discovery</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.tagline}>
              Discover the life beneath the waves.
            </ThemedText>
            <GithubSignIn />
            <GoogleSignIn />
            <TestUserSignIn />
          </View>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  signedInContent: { flex: 1, gap: 16 },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 24 },
  title: { textAlign: 'center' },
  tagline: { textAlign: 'center' },
});
