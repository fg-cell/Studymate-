import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { InputField } from '@/components/ui/InputField';
import { PressableScale } from '@/components/ui/PressableScale';
import { PROJECT_COLORS, PROJECT_TEMPLATES, applyProjectTemplate } from '@/data/templates';
import { Radius, Spacing, useAppTheme } from '@/theme';
import { isValidDateString, validateProjectName } from '@/validation';

export type ProjectFormValues = {
  name: string;
  description: string;
  plan: string;
  color: string;
  deadline: string;
  templateId?: string;
};

type Props = {
  initialValues: ProjectFormValues;
  showTemplates?: boolean;
  submitLabel?: string;
  onSubmit: (values: ProjectFormValues) => Promise<void> | void;
  onDelete?: () => void;
};

export function ProjectForm({
  initialValues,
  showTemplates = false,
  submitLabel = 'Save project',
  onSubmit,
  onDelete,
}: Props) {
  const { colors } = useAppTheme();
  const [name, setName] = useState(initialValues.name);
  const [description, setDescription] = useState(initialValues.description);
  const [plan, setPlan] = useState(initialValues.plan);
  const [deadline, setDeadline] = useState(initialValues.deadline);
  const [color, setColor] = useState(initialValues.color);
  const [templateId, setTemplateId] = useState(initialValues.templateId);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onApplyTemplate = (id: string) => {
    const template = PROJECT_TEMPLATES.find((entry) => entry.id === id);
    if (!template) return;
    const applied = applyProjectTemplate(template);
    setName(applied.name);
    setDescription(applied.description);
    setPlan(applied.plan);
    setDeadline(applied.deadline);
    setColor(applied.color);
    setTemplateId(applied.templateId);
    setError('');
  };

  const onSave = async () => {
    setError('');
    const nameCheck = validateProjectName(name);
    if (!nameCheck.ok) {
      setError(nameCheck.message);
      return;
    }
    if (!isValidDateString(deadline)) {
      setError('Enter the deadline as YYYY-MM-DD.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        plan,
        color,
        deadline,
        templateId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this project.');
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
            {PROJECT_TEMPLATES.map((template) => (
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

      <InputField
        label="Project name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Biology coursework"
      />
      <InputField
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="One line about this project"
      />
      <InputField
        label="Plan"
        value={plan}
        onChangeText={setPlan}
        placeholder="Steps, tasks and milestones"
        multiline
        style={styles.planInput}
      />
      <InputField
        label="Deadline"
        value={deadline}
        onChangeText={setDeadline}
        placeholder="YYYY-MM-DD"
        hint="Format: YYYY-MM-DD"
      />

      <View style={styles.block}>
        <AppText variant="label" color={colors.textSecondary}>
          Colour
        </AppText>
        <View style={styles.dotsRow}>
          {PROJECT_COLORS.map((option) => {
            const selected = color === option;
            return (
              <PressableScale
                key={option}
                onPress={() => setColor(option)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Colour ${option}`}
                scaleTo={0.85}
                tilt={-5}
                style={[
                  styles.dot,
                  { backgroundColor: option, borderColor: selected ? colors.text : 'transparent' },
                ]}>
                {selected ? <AnimatedIcon name="checkmark" size={16} color="#FFFFFF" motion="pop" /> : null}
              </PressableScale>
            );
          })}
        </View>
      </View>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
          <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
          <AppText variant="caption" color={colors.danger} style={styles.flex}>
            {error}
          </AppText>
        </View>
      ) : null}

      <Button title={submitLabel} icon="checkmark-outline" loading={busy} onPress={onSave} />
      {onDelete ? <Button title="Delete project" variant="danger" icon="trash-outline" onPress={onDelete} /> : null}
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
  planInput: {
    minHeight: 130,
  },
  dotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  dot: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
});
