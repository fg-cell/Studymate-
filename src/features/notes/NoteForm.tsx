import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { InputField } from '@/components/ui/InputField';
import { NOTE_TEMPLATES, applyNoteTemplate } from '@/data/templates';
import { Radius, Spacing, useAppTheme } from '@/theme';
import { validateNoteTitle } from '@/validation';

export type NoteFormValues = {
  title: string;
  body: string;
  templateId?: string;
};

type Props = {
  initialValues: NoteFormValues;
  showTemplates?: boolean;
  submitLabel?: string;
  onSubmit: (values: NoteFormValues) => Promise<void> | void;
  onDelete?: () => void;
};

export function NoteForm({
  initialValues,
  showTemplates = false,
  submitLabel = 'Save note',
  onSubmit,
  onDelete,
}: Props) {
  const { colors } = useAppTheme();
  const [title, setTitle] = useState(initialValues.title);
  const [body, setBody] = useState(initialValues.body);
  const [templateId, setTemplateId] = useState(initialValues.templateId);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onApplyTemplate = (id: string) => {
    const template = NOTE_TEMPLATES.find((entry) => entry.id === id);
    if (!template) return;
    const applied = applyNoteTemplate(template);
    setTitle(applied.title);
    setBody(applied.body);
    setTemplateId(applied.templateId);
    setError('');
  };

  const onSave = async () => {
    setError('');
    const titleCheck = validateNoteTitle(title);
    if (!titleCheck.ok) {
      setError(titleCheck.message);
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), body, templateId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this note.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.card}>
      {showTemplates ? (
        <View style={styles.block}>
          <AppText variant="label" color={colors.textSecondary}>
            Start from a template
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {NOTE_TEMPLATES.map((template) => (
              <Chip
                key={template.id}
                label={template.label}
                selected={templateId === template.id}
                onPress={() => onApplyTemplate(template.id)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <InputField label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Lecture 4: Cell division" />
      <InputField
        label="Note"
        value={body}
        onChangeText={setBody}
        placeholder="Write your note here…"
        multiline
        style={styles.bodyInput}
      />

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
          <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
          <AppText variant="caption" color={colors.danger} style={styles.flex}>
            {error}
          </AppText>
        </View>
      ) : null}

      <Button title={submitLabel} icon="checkmark-outline" loading={busy} onPress={onSave} />
      {onDelete ? <Button title="Delete note" variant="danger" icon="trash-outline" onPress={onDelete} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
  },
  flex: { flex: 1 },
  block: {
    gap: Spacing.sm,
  },
  chipRow: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  bodyInput: {
    minHeight: 240,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
});
