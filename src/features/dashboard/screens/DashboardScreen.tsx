import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/AuthProvider';
import { LatestPostCard } from '@/features/posts/components/LatestPostCard';
import { useProfile } from '@/features/profile/useProfile';
import { Banner } from '@/shared/components/Banner';
import { Button } from '@/shared/components/Button';
import { COLORS, FONT_SIZE, RADIUS, SPACING } from '@/shared/theme';

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const { profile, isLoading, errorMessage } = useProfile();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wott Reserved Area</Text>
        <Button variant="secondary" title="Disconnetti" onPress={logout} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.welcomeCard}>
          <Text style={styles.title}>{"Benvenuto nell'area privata"}</Text>
          <Text style={styles.subtitle}>{user?.completeName}</Text>

          <View style={styles.profile}>
            {isLoading ? <ActivityIndicator color={COLORS.primary} /> : null}
            {errorMessage ? <Banner message={errorMessage} /> : null}
            {profile ? (
              <>
                <ProfileRow label="Email" value={profile.accessEmail} />
                <ProfileRow label={profile.isPerson ? 'Codice fiscale' : 'Codice fiscale / P. IVA'} value={profile.taxCode} />
                {profile.companyName ? <ProfileRow label="Ragione sociale" value={profile.companyName} /> : null}
              </>
            ) : null}
          </View>
        </View>

        <LatestPostCard />
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileRow({ label, value }: { label: string; value: string | null }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value ?? '-'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderColor: COLORS.borderLight,
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.02)',
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
    padding: SPACING.lg,
  },
  welcomeCard: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
    padding: 30,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.surface,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.03)',
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FONT_SIZE.md,
    color: COLORS.textMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  profile: {
    width: '100%',
    marginTop: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.borderLight,
  },
  rowLabel: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textMuted,
  },
  rowValue: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
});
