import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListRow } from '@/components/ui/ListRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useAuth } from '@/services/auth';
import { loadProfile } from '@/services/profile';
import { useSubscription } from '@/services/subscription';
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { Profile } from '@/types';
import { initialOf } from '@/utils/format';

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const { user, signOut, configured } = useAuth();
  const { state: subscription, isPlus } = useSubscription();
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<Profile | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadProfile(uid)
        .then((next) => {
          if (active) setProfile(next);
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, [uid])
  );

  const displayName = profile?.displayName?.trim() || user?.displayName?.trim() || 'Student';
  const avatarUri = profile?.photoUri || user?.photoURL || '';
  const details = [
    { label: 'University', value: profile?.university },
    { label: 'Department', value: profile?.department },
    { label: 'Level', value: profile?.level },
    { label: 'Semester', value: profile?.semester },
  ];

  const onSignOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again to use your account.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          signOut()
            .then(() => router.replace('/sign-in'))
            .catch(() => undefined);
        },
      },
    ]);
  };

  return (
    <Screen>
      <PageHeader title="Profile" subtitle="Your account and settings" showBack={false} />

      <Card style={styles.profileCard}>
        <View style={styles.identityRow}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
              <AppText variant="title" color={colors.onPrimary} weight="800">
                {initialOf(displayName)}
              </AppText>
            </View>
          )}
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {displayName}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {user?.email ?? 'Not signed in'}
            </AppText>
            {isPlus ? (
              <View style={[styles.plusBadge, { backgroundColor: colors.goldSoft, borderColor: colors.goldStrong + '66' }]}>
                <AnimatedIcon name="diamond" size={12} color={colors.gold} motion="breathe" />
                <AppText variant="caption" color={colors.gold} weight="700">
                  StudyMate Plus
                </AppText>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.details}>
          {details.map((entry) => (
            <View key={entry.label} style={styles.detailRow}>
              <AppText variant="caption" color={colors.textMuted}>
                {entry.label}
              </AppText>
              <AppText variant="body" color={entry.value ? colors.text : colors.textMuted}>
                {entry.value || 'Not set'}
              </AppText>
            </View>
          ))}
        </View>

        <Button
          title="Edit profile"
          icon="create-outline"
          variant="secondary"
          onPress={() => router.push('/profile-edit')}
        />
      </Card>

      <View style={styles.section}>
        <AppText variant="heading">Subscription</AppText>
        <Card tone={isPlus ? 'gold' : 'default'} style={styles.subCard}>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <AppText variant="subtitle" color={isPlus ? colors.gold : colors.text}>
                {isPlus ? 'StudyMate Plus is active' : 'Free plan'}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {isPlus
                  ? 'Plan: Plus · verified on your account'
                  : `Plan: ${subscription.plan} · AI tools and cloud features need Plus`}
              </AppText>
            </View>
            <AnimatedIcon name="diamond" size={22} color={isPlus ? colors.gold : colors.textMuted} motion="breathe" />
          </View>
          <Button
            title={isPlus ? 'View subscription' : 'Upgrade to StudyMate Plus'}
            variant={isPlus ? 'secondary' : 'gold'}
            icon="diamond-outline"
            onPress={() => router.push('/subscription')}
          />
        </Card>
      </View>

      <View style={styles.section}>
        <AppText variant="heading">More</AppText>
        <ListRow
          title="Settings"
          subtitle="Notifications, about and account"
          icon="settings-outline"
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/settings')}
        />
        <ListRow
          title="Account state"
          subtitle={user ? `Signed in${configured ? ' · cloud account connected' : ' · cloud not configured'}` : 'Signed out'}
          icon="shield-checkmark-outline"
        />
      </View>

      <View style={styles.section}>
        <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={onSignOut} disabled={!user} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  profileCard: {
    gap: Spacing.lg,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatarImage: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
  },
  avatarFallback: {
    width: 72,
    height: 72,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    alignSelf: 'flex-start',
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    marginTop: Spacing.xs,
  },
  details: {
    gap: Spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  section: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  subCard: {
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
