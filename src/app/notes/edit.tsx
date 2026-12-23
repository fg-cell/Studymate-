import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { NoteForm, type NoteFormValues } from '@/features/notes/NoteForm';
import { useAuth } from '@/services/auth';
import { deleteCollectionItemAll, loadCollection, saveCollectionItem } from '@/services/collections';
import { Spacing, useAppTheme } from '@/theme';
import type { Note } from '@/types';
import { createId } from '@/utils/id';

const EMPTY_NOTE: NoteFormValues = { title: '', body: '', templateId: undefined };

export default function NoteEditScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';

  const [existing, setExisting] = useState<Note | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return;
    loadCollection<Note>(uid, 'notes')
      .then((notes) => {
        if (!active) return;
        const found = notes.find((entry) => entry.id === id) ?? null;
        setExisting(found);
        setNotFound(!found);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, uid]);

  const onSubmit = async (values: NoteFormValues) => {
    const now = Date.now();
    const note: Note = {
      id: existing?.id ?? createId('note'),
      title: values.title,
      body: values.body,
      templateId: values.templateId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const result = await saveCollectionItem(uid, 'notes', note);
    toast.show(
      result.synced
        ? 'Note saved.'
        : uid
          ? 'Saved on this device. Cloud sync failed.'
          : 'Saved on this device.',
      result.synced ? 'success' : 'info'
    );
    router.back();
  };

  const onDelete = () => {
    if (!existing) return;
    Alert.alert('Delete note?', `${existing.title} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteCollectionItemAll(uid, 'notes', existing.id)
            .then(() => {
              toast.show('Note deleted.', 'success');
              router.back();
            })
            .catch(() => toast.show('Could not delete this note.', 'error'));
        },
      },
    ]);
  };

  const initialValues: NoteFormValues = existing
    ? { title: existing.title, body: existing.body, templateId: existing.templateId }
    : EMPTY_NOTE;

  return (
    <Screen tabInset={false}>
      <PageHeader
        title={existing ? 'Edit note' : 'New note'}
        subtitle={existing ? 'Update your note' : 'Choose a template to start quickly'}
      />

      {loading ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Loading note…
          </AppText>
        </Card>
      ) : notFound ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            This note was not found.
          </AppText>
        </Card>
      ) : (
        <View style={styles.formWrap}>
          <NoteForm
            key={existing?.id ?? 'new'}
            initialValues={initialValues}
            showTemplates={!existing}
            submitLabel={existing ? 'Save changes' : 'Create note'}
            onSubmit={onSubmit}
            onDelete={existing ? onDelete : undefined}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  formWrap: {
    paddingBottom: Spacing.xxl,
  },
});
