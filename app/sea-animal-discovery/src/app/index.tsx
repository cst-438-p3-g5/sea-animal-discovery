import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GithubSignIn } from '@/components/github-sign-in';
import { GoogleSignIn } from '@/components/google-sign-in';
import { AuthStatus } from '@/components/auth-status';
import { HomeDashboard } from '@/components/home-dashboard';
import { TestUserSignIn } from '@/components/test-user-sign-in';
import { OceanBackground, OceanCard, OceanHeader, OceanMark } from '@/components/ocean-ui';
import { useAuth } from '@/auth/context';

export default function HomeScreen() {
  const { session } = useAuth();

  return (
    <OceanBackground>
      <SafeAreaView style={styles.safeArea}>
        {session ? (
          <View style={styles.signedInContent}>
            <View style={styles.accountBar}>
              <AuthStatus />
            </View>
            <HomeDashboard />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.signInScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.signInContent}>
              <OceanMark />
              <OceanHeader
                eyebrow="SEA ANIMAL DISCOVERY"
                title="Dive into a world beneath the waves."
                subtitle="Explore species, learn their stories, and build a deeper connection with ocean life."
                align="center"
              />
              <OceanCard style={styles.signInCard}>
                <View style={styles.signInHeading}>
                  <OceanHeader
                    eyebrow="WELCOME ABOARD"
                    title="Choose your way in"
                    subtitle="Sign in to save your discoveries and continue exploring."
                    align="center"
                  />
                </View>
                <View style={styles.providers}>
                  <GithubSignIn />
                  <GoogleSignIn />
                  <TestUserSignIn />
                </View>
              </OceanCard>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </OceanBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  signedInContent: { flex: 1, gap: 16 },
  accountBar: { paddingHorizontal: 24, paddingTop: 12 },
  signInScroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  signInContent: { width: '100%', maxWidth: 560, alignSelf: 'center', alignItems: 'center', gap: 24, paddingVertical: 32 },
  signInCard: { width: '100%', alignItems: 'center', gap: 24 },
  signInHeading: { width: '100%', gap: 8 },
  providers: { width: '100%', alignItems: 'center', gap: 14 },
});
