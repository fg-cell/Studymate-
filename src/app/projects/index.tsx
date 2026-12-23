import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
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
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { Project } from '@/types';
import { formatDateOnly } from '@/utils/format';

export default function ProjectsScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [projects, setProjects] = useState<Project[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const next = await loadCollection<Project>(uid, 'projects');
    setProjects(next);
    setLoading(false);
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => setLoading(false));
    }, [load])
  );

  const onDelete = (project: Project) => {
    Alert.alert('Delete project?', `${project.name} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteCollectionItemAll(uid, 'projects', project.id)
            .then(() => load())
            .then(() => toast.show('Project deleted.', 'success'))
            .catch(() => toast.show('Could not delete this project.', 'error'));
        },
      },
    ]);
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(needle) || project.plan.toLowerCase().includes(needle)
    );
  }, [projects, query]);

  return (
    <View style={styles.root}>
      <Screen tabInset>
        <PageHeader
          title="Projects"
          subtitle={loading ? 'Loading…' : `${projects.length} project${projects.length === 1 ? '' : 's'}`}
        />

        <SearchBar value={query} onChangeText={setQuery} placeholder="Search projects" />

        <View style={styles.list}>
          {loading ? (
            <Card>
              <AppText variant="body" color={colors.textSecondary} align="center">
                Loading projects…
              </AppText>
            </Card>
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon="folder-open-outline"
                title={projects.length === 0 ? 'No projects yet' : 'No projects match your search'}
                message={
                  projects.length === 0
                    ? 'Start from a template such as Course, Lab report or Final year, and StudyMate fills the plan for you.'
                    : 'Try a different word.'
                }
                actionTitle={projects.length === 0 ? 'New project' : undefined}
                onAction={projects.length === 0 ? () => router.push('/projects/edit') : undefined}
              />
            </Card>
          ) : (
            filtered.map((project) => (
              <Card key={project.id} style={styles.itemCard}>
                <ListRow
                  title={project.name}
                  subtitle={project.description || project.plan.split('\n')[0] || undefined}
                  meta={`Deadline ${formatDateOnly(project.deadline)}`}
                  leading={
                    <View style={[styles.colorDot, { backgroundColor: project.color }]}>
                      <AnimatedIcon name="folder" size={16} color="#FFFFFF" />
                    </View>
                  }
                  onPress={() => router.push({ pathname: '/projects/edit', params: { id: project.id } })}
                />
                <View style={styles.actions}>
                  <Chip
                    label="Edit"
                    icon="create-outline"
                    onPress={() => router.push({ pathname: '/projects/edit', params: { id: project.id } })}
                  />
                  <Chip label="Delete" icon="trash-outline" onPress={() => onDelete(project)} />
                </View>
              </Card>
            ))
          )}
        </View>
        <View style={styles.bottomSpace} />
      </Screen>
      <Fab onPress={() => router.push('/projects/edit')} accessibilityLabel="New project" />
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
  colorDot: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  bottomSpace: {
    height: Spacing.xxl,
  },
});
