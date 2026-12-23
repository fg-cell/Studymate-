import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { ListRow } from '@/components/ui/ListRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { deleteCollectionItemAll, loadCollection } from '@/services/collections';
import { Spacing } from '@/theme';
import type { Note } from '@/types';
import { formatDate } from '@/utils/format';

export default function NotesScreen() {
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const next = await loadCollection<Note>(uid, 'notes');
    setNotes(next);
    setLoading(false);
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => setLoading(false));
    }, [load])
  );

  const onDelete = (note: Note) => {
    Alert.alert('Delete note?', `${note.title} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteCollectionItemAll(uid, 'notes', note.id)
            .then(() => load())
            .then(() => toast.show('Note deleted.', 'success'))
            .catch(() => toast.show('Could not delete this note.', 'error'));
        },
      },
    ]);
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return notes;
    return notes.filter(
      (note) => note.title.toLowerCase().includes(needle) || note.body.toLowerCase().includes(needle)
    );
  }, [notes, query]);

  return (
    <View style={styles.root}>
      <Screen tabInset>
        <PageHeader title="Notes" subtitle={loading ? 'Loading…' : `${notes.length} note${notes.length === 1 ? '' : 's'}`} />

        <SearchBar value={query} onChangeText={setQuery} placeholder="Search notes" />

        <View style={styles.list}>
          {loading ? (
            <Card>
              <AppText variant="body" align="center">
                Loading notes…
              </AppText>
            </Card>
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon="reader-outline"
                title={notes.length === 0 ? 'No notes yet' : 'No notes match your search'}
                message={
                  notes.length === 0
                    ? 'Create a note from a template: Cornell, Lecture, Lab, Essay plan, Revision or Meeting.'
                    : 'Try a different word.'
                }
                actionTitle={notes.length === 0 ? 'New note' : undefined}
                onAction={notes.length === 0 ? () => router.push('/notes/edit') : undefined}
              />
            </Card>
          ) : (
            filtered.map((note) => (
              <Card key={note.id} style={styles.itemCard}>
                <ListRow
                  title={note.title}
                  subtitle={note.body.split('\n').find((line) => line.trim().length > 0) || 'Empty note'}
                  meta={`Updated ${formatDate(note.updatedAt)}`}
                  icon="reader-outline"
                  onPress={() => router.push({ pathname: '/notes/edit', params: { id: note.id } })}
                />
                <View style={styles.actions}>
                  <Chip
                    label="Edit"
                    icon="create-outline"
                    onPress={() => router.push({ pathname: '/notes/edit', params: { id: note.id } })}
                  />
                  <Chip label="Delete" icon="trash-outline" onPress={() => onDelete(note)} />
                </View>
              </Card>
            ))
          )}
        </View>
        <View style={styles.bottomSpace} />
      </Screen>
      <Fab onPress={() => router.push('/notes/edit')} accessibilityLabel="New note" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: {
    marginTop: Spacing.lg,
    gap: Spacing.md,
  },
  itemCard: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  bottomSpace: {
    height: Spacing.xxl,
  },
});
