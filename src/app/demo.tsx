import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { PROJECT_COLORS, dateFromOffset } from '@/data/templates';
import { NoteForm } from '@/features/notes/NoteForm';
import { ProjectForm } from '@/features/projects/ProjectForm';
import { Spacing, useAppTheme } from '@/theme';

type DemoMode = 'project' | 'note';

export default function DemoScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const [mode, setMode] = useState<DemoMode>('project');

  const onDemoCreate = async () => {
    toast.show('Preview only. Nothing was saved.', 'info');
    router.back();
  };

  return (
    <Screen tabInset={false}>
      <PageHeader title="Template preview" subtitle="No account needed" />

      <Card tone="primary" style={styles.intro}>
        <AppText variant="subtitle">Try the templates</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Pick a template chip to see how StudyMate fills a project or note. This preview does not sign you in and
          nothing is saved.
        </AppText>
      </Card>

      <View style={styles.switcher}>
        <Chip label="Project form" selected={mode === 'project'} onPress={() => setMode('project')} />
        <Chip label="Note form" selected={mode === 'note'} onPress={() => setMode('note')} />
      </View>

      {mode === 'project' ? (
        <ProjectForm
          key="demo-project"
          initialValues={{
            name: '',
            description: '',
            plan: '',
            color: PROJECT_COLORS[0],
            deadline: dateFromOffset(14),
            templateId: undefined,
          }}
          showTemplates
          submitLabel="Create"
          onSubmit={onDemoCreate}
        />
      ) : (
        <NoteForm
          key="demo-note"
          initialValues={{ title: '', body: '', templateId: undefined }}
          showTemplates
          submitLabel="Create"
          onSubmit={onDemoCreate}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  switcher: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
});
