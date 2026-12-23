import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { PROJECT_COLORS, dateFromOffset } from '@/data/templates';
import { ProjectForm, type ProjectFormValues } from '@/features/projects/ProjectForm';
import { useAuth } from '@/services/auth';
import { deleteCollectionItemAll, loadCollection, saveCollectionItem } from '@/services/collections';
import { Spacing, useAppTheme } from '@/theme';
import type { Project } from '@/types';
import { createId } from '@/utils/id';

function emptyProjectValues(): ProjectFormValues {
  return {
    name: '',
    description: '',
    plan: '',
    color: PROJECT_COLORS[0],
    deadline: dateFromOffset(14),
    templateId: undefined,
  };
}

export default function ProjectEditScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';

  const [existing, setExisting] = useState<Project | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return;
    loadCollection<Project>(uid, 'projects')
      .then((projects) => {
        if (!active) return;
        const found = projects.find((entry) => entry.id === id) ?? null;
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

  const onSubmit = async (values: ProjectFormValues) => {
    const now = Date.now();
    const project: Project = {
      id: existing?.id ?? createId('proj'),
      name: values.name,
      description: values.description,
      plan: values.plan,
      color: values.color,
      deadline: values.deadline,
      templateId: values.templateId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const result = await saveCollectionItem(uid, 'projects', project);
    toast.show(
      result.synced
        ? 'Project saved.'
        : uid
          ? 'Saved on this device. Cloud sync failed.'
          : 'Saved on this device.',
      result.synced ? 'success' : 'info'
    );
    router.back();
  };

  const onDelete = () => {
    if (!existing) return;
    Alert.alert('Delete project?', `${existing.name} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteCollectionItemAll(uid, 'projects', existing.id)
            .then(() => {
              toast.show('Project deleted.', 'success');
              router.back();
            })
            .catch(() => toast.show('Could not delete this project.', 'error'));
        },
      },
    ]);
  };

  const initialValues: ProjectFormValues = existing
    ? {
        name: existing.name,
        description: existing.description,
        plan: existing.plan,
        color: existing.color,
        deadline: existing.deadline,
        templateId: existing.templateId,
      }
    : emptyProjectValues();

  return (
    <Screen tabInset={false}>
      <PageHeader
        title={existing ? 'Edit project' : 'New project'}
        subtitle={existing ? 'Update details and plan' : 'Templates fill the form for you'}
      />

      {loading ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Loading project…
          </AppText>
        </Card>
      ) : notFound ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            This project was not found.
          </AppText>
        </Card>
      ) : (
        <View style={styles.formWrap}>
          <ProjectForm
            key={existing?.id ?? 'new'}
            initialValues={initialValues}
            showTemplates={!existing}
            submitLabel={existing ? 'Save changes' : 'Create project'}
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
