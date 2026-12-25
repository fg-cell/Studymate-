import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedIcon, type IconName } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRow } from '@/components/ui/ListRow';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { loadCollection } from '@/services/collections';
import { listFiles } from '@/services/library';
import { pickAndSaveFile } from '@/services/libraryActions';
import { loadProfile } from '@/services/profile';
import { useSubscription } from '@/services/subscription';
import { Radius, Shadows, Spacing, useAppTheme } from '@/theme';
import type { Note, PlannerItem, Profile, Project, StudyFile } from '@/types';
import { formatDate, formatDateTime, greetingForHour, kindLabel } from '@/utils/format';

type QuickAction = {
  label: string;
  caption: string;
  icon: IconName;
  gold?: boolean;
  onPress: () => void;
};

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const { isPlus } = useSubscription();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [files, setFiles] = useState<StudyFile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [planner, setPlanner] = useState<PlannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [now] = useState(() => new Date());

  const uid = user?.uid ?? null;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        loadProfile(uid),
        listFiles(uid),
        loadCollection<Project>(uid, 'projects'),
        loadCollection<Note>(uid, 'notes'),
        loadCollection<PlannerItem>(uid, 'planner'),
      ])
        .then(([nextProfile, nextFiles, nextProjects, nextNotes, nextPlanner]) => {
          if (!active) return;
          setProfile(nextProfile);
          setFiles(nextFiles);
          setProjects(nextProjects);
          setNotes(nextNotes);
          setPlanner(nextPlanner);
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [uid])
  );

  const onUpload = async () => {
    setUploading(true);
    const outcome = await pickAndSaveFile(uid);
    setUploading(false);
    if (outcome.status === 'added') {
      toast.show(`${outcome.file.name} saved to your library.`, 'success');
    } else if (outcome.status === 'error') {
      toast.show(outcome.message, 'error');
    }
  };

  const name =
    profile?.displayName?.trim() ||
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    'Student';
  const avatarUri = profile?.photoUri || user?.photoURL || '';
  const hour = now.getHours();
  const today = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  const upcoming = planner
    .filter((item) => !item.completed && new Date(item.dueAt).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
  const recentFiles = files.slice(0, 3);

  const quickActions: QuickAction[] = [
    {
      label: 'Scan',
      caption: 'Document',
      icon: 'scan-outline',
      onPress: () => router.push('/scan'),
    },
    {
      label: 'Upload',
      caption: 'Any file',
      icon: 'cloud-upload-outline',
      onPress: onUpload,
    },
    {
      label: 'Upgrade',
      caption: 'Go Pro',
      icon: 'diamond-outline',
      gold: true,
      onPress: () => router.push('/subscription'),
    },
  ];

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <AppText variant="caption" color={colors.textMuted}>
            {today}
          </AppText>
          <AppText variant="title">
            {greetingForHour(hour)}, {name}
          </AppText>
        </View>
        <PressableScale
          onPress={() => router.push('/profile')}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          scaleTo={0.9}
          tilt={-3}
          style={[
            styles.avatar,
            { backgroundColor: isPlus ? colors.goldStrong : colors.primary },
          ]}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" />
          ) : (
            <AnimatedIcon
              name={isPlus ? 'diamond' : 'person'}
              size={20}
              color={isPlus ? '#1B1405' : colors.onPrimary}
              motion={isPlus ? 'breathe' : 'none'}
            />
          )}
        </PressableScale>
      </View>

      <View style={styles.statusRow}>
        <View
          style={[
            styles.pill,
            { backgroundColor: isPlus ? colors.goldSoft : colors.surface, borderColor: isPlus ? colors.goldStrong + '66' : colors.border },
          ]}>
          <AnimatedIcon
            name={isPlus ? 'diamond' : 'shield-checkmark-outline'}
            size={13}
            color={isPlus ? colors.gold : colors.textSecondary}
          />
          <AppText variant="caption" color={isPlus ? colors.gold : colors.textSecondary} weight="700">
            {isPlus ? 'StudyMate Plus' : 'Free plan'}
          </AppText>
        </View>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1} style={styles.flex}>
          {user ? user.email : 'Signed out'}
        </AppText>
      </View>

      <View style={styles.actionsRow}>
        {quickActions.map((action) => (
          <PressableScale
            key={action.label}
            onPress={action.onPress}
            disabled={action.label === 'Upload' && uploading}
            accessibilityRole="button"
            accessibilityLabel={`${action.label} ${action.caption}`}
            scaleTo={0.95}
            tilt={-1.2}
            style={[
              styles.actionCard,
              Shadows.card,
              {
                backgroundColor: action.gold ? colors.goldSoft : colors.surface,
                borderColor: action.gold ? colors.goldStrong + '55' : colors.border,
                opacity: action.label === 'Upload' && uploading ? 0.6 : 1,
              },
            ]}>
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: action.gold ? colors.goldStrong : colors.primarySoft },
              ]}>
              <AnimatedIcon
                name={action.icon}
                size={22}
                color={action.gold ? '#1B1405' : colors.primary}
                motion={action.label === 'Scan' ? 'float' : action.label === 'Upgrade' ? 'breathe' : 'lift'}
                active
              />
            </View>
            <AppText variant="subtitle" weight="700">
              {action.label}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {action.caption}
            </AppText>
          </PressableScale>
        ))}
      </View>

      <View style={styles.section}>
        <AppText variant="heading">Overview</AppText>
        <View style={styles.statsGrid}>
          <PressableScale
            onPress={() => router.push('/planner')}
            accessibilityRole="button"
            accessibilityLabel={`${upcoming.length} upcoming. Open planner`}
            scaleTo={0.96}
            style={[styles.statCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="calendar-outline" size={18} color={colors.primary} />
            <AppText variant="title">{upcoming.length}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Upcoming
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => router.push('/projects')}
            accessibilityRole="button"
            accessibilityLabel={`${projects.length} projects. Open projects`}
            scaleTo={0.96}
            style={[styles.statCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="folder-open-outline" size={18} color={colors.primary} />
            <AppText variant="title">{projects.length}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Projects
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => router.push('/notes')}
            accessibilityRole="button"
            accessibilityLabel={`${notes.length} notes. Open notes`}
            scaleTo={0.96}
            style={[styles.statCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="document-text-outline" size={18} color={colors.primary} />
            <AppText variant="title">{notes.length}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Notes
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => router.push('/library')}
            accessibilityRole="button"
            accessibilityLabel={`${files.length} files. Open library`}
            scaleTo={0.96}
            style={[styles.statCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="library-outline" size={18} color={colors.primary} />
            <AppText variant="title">{files.length}</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Files
            </AppText>
          </PressableScale>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="heading">Next up</AppText>
          <Button title="Planner" variant="ghost" size="sm" fullWidth={false} onPress={() => router.push('/planner')} />
        </View>
        {loading ? (
          <View style={styles.listGap}>
            <Skeleton height={64} />
            <Skeleton height={64} />
          </View>
        ) : upcoming.length === 0 ? (
          <Card>
            <EmptyState
              icon="calendar-outline"
              title="Nothing due yet"
              message="Add an assignment or exam in the planner, and StudyMate reminds you on time."
              actionTitle="Open planner"
              onAction={() => router.push('/planner')}
            />
          </Card>
        ) : (
          <View style={styles.listGap}>
            {upcoming.slice(0, 3).map((item) => (
              <ListRow
                key={item.id}
                title={item.title}
                subtitle={item.course || undefined}
                meta={`${item.type === 'exam' ? 'Exam' : 'Assignment'} · ${formatDateTime(item.dueAt)}`}
                icon={item.type === 'exam' ? 'school-outline' : 'create-outline'}
                iconBackground={item.type === 'exam' ? colors.goldSoft : colors.primarySoft}
                iconColor={item.type === 'exam' ? colors.gold : colors.primary}
                onPress={() => router.push('/planner')}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText variant="heading">Recent files</AppText>
          <Button title="Library" variant="ghost" size="sm" fullWidth={false} onPress={() => router.push('/library')} />
        </View>
        {loading ? (
          <Skeleton height={64} />
        ) : recentFiles.length === 0 ? (
          <Card>
            <EmptyState
              icon="library-outline"
              title="Your library is empty"
              message="Scan a page with the camera or upload a file to keep it here."
              actionTitle="Scan a document"
              onAction={() => router.push('/scan')}
            />
          </Card>
        ) : (
          <View style={styles.listGap}>
            {recentFiles.map((file) => (
              <ListRow
                key={file.id}
                title={file.name}
                meta={`${kindLabel(file.mimeType, file.name)} · ${formatDate(file.createdAt)}`}
                icon={file.kind === 'pdf' ? 'document-text-outline' : 'document-attach-outline'}
                onPress={() => router.push({ pathname: '/viewer', params: { id: file.id } })}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <AppText variant="heading">Study space</AppText>
        <ListRow
          title="Projects"
          subtitle="Plan coursework with templates and deadlines"
          icon="folder-open-outline"
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/projects')}
        />
        <ListRow
          title="Notes"
          subtitle="Cornell, lecture, lab and revision notes"
          icon="reader-outline"
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/notes')}
        />
        <ListRow
          title="AI Chat"
          subtitle="Chat with DeepSeek or Qianfan, Plus only"
          icon="chatbubbles-outline"
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/chat')}
        />
        <ListRow
          title="Profile and settings"
          subtitle="Account, notifications and subscription"
          icon="settings-outline"
          trailing={<AnimatedIcon name="chevron-forward" size={18} color={colors.textMuted} />}
          onPress={() => router.push('/settings')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
  actionCard: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  section: {
    marginTop: Spacing.xxl,
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  statCard: {
    width: '47%',
    flexGrow: 1,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  listGap: {
    gap: Spacing.sm,
  },
});
