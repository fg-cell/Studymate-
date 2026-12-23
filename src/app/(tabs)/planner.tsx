import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { InputField } from '@/components/ui/InputField';
import { ListRow } from '@/components/ui/ListRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { deleteCollectionItemAll, loadCollection, saveCollectionItem } from '@/services/collections';
import { loadNotificationPrefs } from '@/services/notificationPrefs';
import { cancelReminder, syncItemReminder } from '@/services/notifications';
import { Spacing, useAppTheme } from '@/theme';
import type { NotificationPrefs, PlannerItem, PlannerItemType } from '@/types';
import { formatDateTime } from '@/utils/format';
import { createId } from '@/utils/id';
import { validatePlannerDate, validatePlannerTitle } from '@/validation';

function defaultDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function PlannerScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const params = useLocalSearchParams<{ focus?: string }>();
  const focusId = typeof params.focus === 'string' ? params.focus : '';

  const [items, setItems] = useState<PlannerItem[]>([]);
  const [prefs, setPrefs] = useState<NotificationPrefs>({ enabled: false, assignments: true, exams: true });
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [course, setCourse] = useState('');
  const [type, setType] = useState<PlannerItemType>('assignment');
  const [dateText, setDateText] = useState(defaultDate());
  const [timeText, setTimeText] = useState('09:00');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [nextItems, nextPrefs] = await Promise.all([
      loadCollection<PlannerItem>(uid, 'planner'),
      loadNotificationPrefs(uid),
    ]);
    setItems(nextItems);
    setPrefs(nextPrefs);
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load])
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCourse('');
    setType('assignment');
    setDateText(defaultDate());
    setTimeText('09:00');
    setFormError('');
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (item: PlannerItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCourse(item.course);
    setType(item.type);
    const due = new Date(item.dueAt);
    const pad = (n: number) => String(n).padStart(2, '0');
    if (!Number.isNaN(due.getTime())) {
      setDateText(`${due.getFullYear()}-${pad(due.getMonth() + 1)}-${pad(due.getDate())}`);
      setTimeText(`${pad(due.getHours())}:${pad(due.getMinutes())}`);
    } else {
      setDateText(defaultDate());
      setTimeText('09:00');
    }
    setFormError('');
    setFormOpen(true);
  };

  const onSaveForm = async () => {
    setFormError('');
    const titleCheck = validatePlannerTitle(title);
    if (!titleCheck.ok) {
      setFormError(titleCheck.message);
      return;
    }
    const dateCheck = validatePlannerDate(dateText, timeText);
    if (!dateCheck.ok) {
      setFormError(dateCheck.message);
      return;
    }
    const due = new Date(`${dateText}T${timeText}:00`);
    if (Number.isNaN(due.getTime())) {
      setFormError('Enter a valid date and time.');
      return;
    }

    const existing = editingId ? items.find((item) => item.id === editingId) : undefined;
    const now = Date.now();
    let item: PlannerItem = {
      id: existing?.id ?? createId('plan'),
      title: title.trim(),
      type,
      course: course.trim(),
      dueAt: due.toISOString(),
      completed: existing?.completed ?? false,
      reminderId: existing?.reminderId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    setSaving(true);
    try {
      await saveCollectionItem(uid, 'planner', item);
      const result = await syncItemReminder(item, prefs);
      item = { ...item, reminderId: result.scheduled ? result.reminderId : undefined };
      await saveCollectionItem(uid, 'planner', item);
      await load();

      if (result.scheduled && result.scheduledFor) {
        toast.show(`Reminder set for ${formatDateTime(new Date(result.scheduledFor).toISOString())}.`, 'success');
      } else if (result.reason === 'permission-denied') {
        toast.show('Saved. Allow notifications in Settings to get reminders.', 'info');
      } else if (!prefs.enabled) {
        toast.show('Saved. Turn on notifications in Settings to get reminders.', 'info');
      } else {
        toast.show(existing ? 'Item updated.' : 'Item added.', 'success');
      }
      setFormOpen(false);
      resetForm();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this item.');
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (item: PlannerItem) => {
    // eslint-disable-next-line react-hooks/purity
    const next: PlannerItem = { ...item, completed: !item.completed, updatedAt: Date.now() };
    if (next.completed) {
      await cancelReminder(item.reminderId);
      next.reminderId = undefined;
    } else {
      const result = await syncItemReminder(next, prefs);
      next.reminderId = result.scheduled ? result.reminderId : undefined;
    }
    await saveCollectionItem(uid, 'planner', next);
    await load();
  };

  const onDelete = (item: PlannerItem) => {
    Alert.alert('Delete item?', `${item.title} will be removed from your planner.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          cancelReminder(item.reminderId)
            .then(() => deleteCollectionItemAll(uid, 'planner', item.id))
            .then(() => load())
            .then(() => toast.show('Item deleted.', 'success'))
            .catch(() => toast.show('Could not delete this item.', 'error'));
        },
      },
    ]);
  };

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
      }),
    [items]
  );

  return (
    <View style={styles.root}>
      <Screen>
        <PageHeader
          title="Planner"
          subtitle="Assignments, exams and reminders"
          showBack={false}
          right={
            <Button
              title="Notifications"
              variant="ghost"
              size="sm"
              fullWidth={false}
              icon={prefs.enabled ? 'notifications-outline' : 'notifications-off-outline'}
              onPress={() => router.push('/settings')}
            />
          }
        />

        {formOpen ? (
          <Card style={styles.formCard}>
            <AppText variant="heading">{editingId ? 'Edit item' : 'New item'}</AppText>
            <View style={styles.chipsRow}>
              <Chip label="Assignment" selected={type === 'assignment'} onPress={() => setType('assignment')} />
              <Chip label="Exam" selected={type === 'exam'} gold onPress={() => setType('exam')} />
            </View>
            <InputField label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Data structures quiz" />
            <InputField label="Course (optional)" value={course} onChangeText={setCourse} placeholder="e.g. CS 201" />
            <View style={styles.dateRow}>
              <InputField
                label={type === 'exam' ? 'Exam date' : 'Deadline date'}
                value={dateText}
                onChangeText={setDateText}
                placeholder="YYYY-MM-DD"
                containerStyle={styles.flex}
              />
              <InputField
                label="Time"
                value={timeText}
                onChangeText={setTimeText}
                placeholder="09:00"
                containerStyle={styles.timeField}
              />
            </View>
            <AppText variant="caption" color={colors.textMuted}>
              {type === 'assignment'
                ? 'A reminder fires one day before the deadline at 09:00.'
                : 'A reminder fires on the exam date at 09:00.'}
            </AppText>
            {formError ? (
              <AppText variant="caption" color={colors.danger}>
                {formError}
              </AppText>
            ) : null}
            <View style={styles.formActions}>
              <Button
                title={editingId ? 'Save changes' : 'Add to planner'}
                icon="checkmark-outline"
                loading={saving}
                onPress={onSaveForm}
                style={styles.flex}
              />
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                style={styles.flex}
              />
            </View>
          </Card>
        ) : null}

        <View style={styles.list}>
          {sorted.length === 0 ? (
            <Card>
              <EmptyState
                icon="calendar-outline"
                title="Your planner is clear"
                message="Add assignments and exams. StudyMate reminds you before each deadline."
                actionTitle="Add an item"
                onAction={openCreate}
              />
            </Card>
          ) : (
            sorted.map((item) => (
              <Card key={item.id} style={[styles.itemCard, focusId === item.id && { borderColor: colors.primary }]}>
                <ListRow
                  title={item.title}
                  subtitle={item.course || undefined}
                  meta={`${item.type === 'exam' ? 'Exam' : 'Assignment'} · ${formatDateTime(item.dueAt)}${
                    item.completed ? ' · Done' : item.reminderId ? ' · Reminder on' : ''
                  }`}
                  icon={item.type === 'exam' ? 'school-outline' : 'create-outline'}
                  iconBackground={item.type === 'exam' ? colors.goldSoft : colors.primarySoft}
                  iconColor={item.type === 'exam' ? colors.gold : colors.primary}
                  highlighted={focusId === item.id}
                  onPress={() => openEdit(item)}
                  trailing={
                    item.completed ? (
                      <AnimatedIcon name="checkmark-circle" size={20} color={colors.success} />
                    ) : (
                      <AnimatedIcon
                        name={item.reminderId ? 'notifications' : 'notifications-off-outline'}
                        size={18}
                        color={item.reminderId ? colors.primary : colors.textMuted}
                      />
                    )
                  }
                />
                <View style={styles.itemActions}>
                  <Chip
                    label={item.completed ? 'Reopen' : 'Mark done'}
                    icon={item.completed ? 'refresh-outline' : 'checkmark-outline'}
                    onPress={() => {
                      toggleComplete(item).catch(() => toast.show('Could not update this item.', 'error'));
                    }}
                  />
                  <Chip label="Edit" icon="create-outline" onPress={() => openEdit(item)} />
                  <Chip label="Delete" icon="trash-outline" onPress={() => onDelete(item)} />
                </View>
              </Card>
            ))
          )}
        </View>

        <View style={styles.section}>
          <AppText variant="heading">Study space</AppText>
          <ListRow
            title="Projects"
            subtitle="Track coursework with templates and deadlines"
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
        </View>
      </Screen>

      <Fab onPress={openCreate} accessibilityLabel="Add planner item" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  formCard: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dateRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  timeField: {
    width: 110,
  },
  formActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  list: {
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  itemCard: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  itemActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  section: {
    marginTop: Spacing.xxl,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
});
