import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListRow } from '@/components/ui/ListRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { loadCollection, saveCollectionItem } from '@/services/collections';
import { DEFAULT_NOTIFICATION_PREFS, loadNotificationPrefs, saveNotificationPrefs } from '@/services/notificationPrefs';
import {
  cancelReminder,
  ensureNotificationPermission,
  notificationsSupported,
  rescheduleAllReminders,
} from '@/services/notifications';
import { useSubscription } from '@/services/subscription';
import { Spacing, useAppTheme } from '@/theme';
import type { NotificationPrefs, PlannerItem } from '@/types';

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const { state: subscription, isPlus } = useSubscription();
  const uid = user?.uid ?? null;

  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [items, setItems] = useState<PlannerItem[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadNotificationPrefs(uid), loadCollection<PlannerItem>(uid, 'planner')])
      .then(([nextPrefs, nextItems]) => {
        if (!active) return;
        setPrefs(nextPrefs);
        setItems(nextItems);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [uid]);

  const persistItems = async (nextItems: PlannerItem[]) => {
    setItems(nextItems);
    for (const item of nextItems) {
      await saveCollectionItem(uid, 'planner', item);
    }
  };

  const applyPrefs = async (next: NotificationPrefs) => {
    setBusy(true);
    try {
      if (next.enabled) {
        const granted = await ensureNotificationPermission();
        if (!granted) {
          toast.show('Notifications are blocked. Allow them for StudyMate in your device settings.', 'error');
          return;
        }
      }

      const updated = next.enabled
        ? await rescheduleAllReminders(items, next)
        : await Promise.all(
            items.map(async (item) => {
              await cancelReminder(item.reminderId);
              return { ...item, reminderId: undefined };
            })
          );

      await saveNotificationPrefs(uid, next);
      setPrefs(next);
      await persistItems(updated);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not update notification settings.', 'error');
    } finally {
      setBusy(false);
    }
  };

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

  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen tabInset={false}>
      <PageHeader title="Settings" subtitle="Notifications, subscription and account" />

      <View style={styles.section}>
        <AppText variant="heading">Notifications</AppText>
        <Card style={styles.card}>
          <ToggleRow
            icon="notifications-outline"
            title="Study reminders"
            subtitle={
              notificationsSupported
                ? 'Local reminders on this device. No push service is used.'
                : 'Local reminders are available in the Android and iOS app.'
            }
            value={prefs.enabled}
            onValueChange={(value) => {
              applyPrefs({ ...prefs, enabled: value }).catch(() => undefined);
            }}
            disabled={!notificationsSupported || busy}
          />
          <ToggleRow
            icon="create-outline"
            title="Assignments"
            subtitle="Remind me one day before the deadline at 09:00"
            value={prefs.assignments}
            onValueChange={(value) => {
              applyPrefs({ ...prefs, assignments: value }).catch(() => undefined);
            }}
            disabled={!prefs.enabled || !notificationsSupported || busy}
          />
          <ToggleRow
            icon="school-outline"
            title="Exams"
            subtitle="Remind me on the exam date at 09:00"
            value={prefs.exams}
            onValueChange={(value) => {
              applyPrefs({ ...prefs, exams: value }).catch(() => undefined);
            }}
            disabled={!prefs.enabled || !notificationsSupported || busy}
          />
          <AppText variant="caption" color={colors.textMuted}>
            Tapping a reminder opens the planner and highlights the item. Android 13+ asks for notification
            permission the first time you turn reminders on.
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <AppText variant="heading">Subscription</AppText>
        <ListRow
          title="StudyMate Plus"
          subtitle={`Plan: ${isPlus ? 'Plus' : subscription.plan} · ${
            isPlus ? 'active' : subscription.loading ? 'checking…' : 'not active'
          }`}
          icon="diamond-outline"
          iconColor={colors.gold}
          iconBackground={colors.goldSoft}
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/subscription')}
        />
      </View>

      <View style={styles.section}>
        <AppText variant="heading">About</AppText>
        <Card style={styles.aboutCard}>
          <View style={styles.aboutRow}>
            <AppText variant="subtitle">StudyMate</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Version {version}
            </AppText>
          </View>
          <AppText variant="body" color={colors.textSecondary}>
            One place to capture, store and study your course material, with AI that turns notes into summaries,
            flashcards and quizzes.
          </AppText>
        </Card>
      </View>

      <View style={styles.section}>
        <AppText variant="heading">Account</AppText>
        <ListRow
          title="Signed in account"
          subtitle={user?.email ?? 'Not signed in'}
          icon="person-circle-outline"
        />
        <View style={styles.signOut}>
          <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={onSignOut} disabled={!user} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  card: {
    gap: Spacing.sm,
  },
  aboutCard: {
    gap: Spacing.sm,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  signOut: {
    marginTop: Spacing.xs,
  },
});
