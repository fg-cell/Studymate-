import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { InputField } from '@/components/ui/InputField';
import { LockCard } from '@/components/ui/LockCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { generateStudyMaterial, generateStudySet, type GeneratedMaterialKind } from '@/services/ai';
import { useSubscription } from '@/services/subscription';
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { QuizQuestion, StudySet } from '@/types';
import { validateStudyText } from '@/validation';

function Flashcards({ cards }: { cards: StudySet['flashcards'] }) {
  const { colors } = useAppTheme();
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  return (
    <View style={styles.subSection}>
      <AppText variant="subtitle">Flashcards</AppText>
      {cards.map((card, index) => {
        const open = Boolean(revealed[index]);
        return (
          <PressableScale
            key={`${card.question}-${index}`}
            onPress={() => setRevealed((current) => ({ ...current, [index]: !current[index] }))}
            accessibilityRole="button"
            accessibilityLabel={open ? `Hide answer: ${card.question}` : `Show answer: ${card.question}`}
            scaleTo={0.98}
            style={[styles.flashcard, { backgroundColor: colors.surfaceSoft, borderColor: colors.border }]}>
            <AppText variant="label" color={colors.textMuted}>
              Card {index + 1}
            </AppText>
            <AppText variant="subtitle">{card.question}</AppText>
            {open ? (
              <AppText variant="body" color={colors.textSecondary}>
                {card.answer}
              </AppText>
            ) : (
              <AppText variant="caption" color={colors.primary}>
                Tap to reveal the answer
              </AppText>
            )}
          </PressableScale>
        );
      })}
    </View>
  );
}

function Quiz({ questions }: { questions: QuizQuestion[] }) {
  const { colors } = useAppTheme();
  const [answers, setAnswers] = useState<Record<number, number>>({});

  return (
    <View style={styles.subSection}>
      <AppText variant="subtitle">Quiz</AppText>
      {questions.map((question, index) => {
        const chosen = answers[index];
        const answered = chosen !== undefined;
        return (
          <View key={`${question.question}-${index}`} style={[styles.quizCard, { backgroundColor: colors.surfaceSoft, borderColor: colors.border }]}>
            <AppText variant="subtitle">
              {index + 1}. {question.question}
            </AppText>
            <View style={styles.options}>
              {question.options.map((option, optionIndex) => {
                const isCorrect = optionIndex === question.answerIndex;
                const isChosen = chosen === optionIndex;
                const showCorrect = answered && isCorrect;
                const showWrong = answered && isChosen && !isCorrect;
                return (
                  <PressableScale
                    key={`${option}-${optionIndex}`}
                    onPress={() => {
                      if (!answered) setAnswers((current) => ({ ...current, [index]: optionIndex }));
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: answered }}
                    accessibilityLabel={option}
                    scaleTo={0.98}
                    style={[
                      styles.option,
                      {
                        backgroundColor: showCorrect ? colors.successSoft : showWrong ? colors.dangerSoft : colors.surface,
                        borderColor: showCorrect ? colors.success : showWrong ? colors.danger : colors.border,
                      },
                    ]}>
                    <AnimatedIcon
                      name={showCorrect ? 'checkmark-circle' : showWrong ? 'close-circle' : 'ellipse-outline'}
                      size={16}
                      color={showCorrect ? colors.success : showWrong ? colors.danger : colors.textMuted}
                    />
                    <AppText variant="body" style={styles.flex}>
                      {option}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>
            {answered ? (
              <AppText variant="caption" color={chosen === question.answerIndex ? colors.success : colors.danger}>
                {chosen === question.answerIndex ? 'Correct.' : `Not quite. The answer is "${question.options[question.answerIndex]}".`}
                {question.explanation ? ` ${question.explanation}` : ''}
              </AppText>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function ToolsScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { isPlus, state: subscription } = useSubscription();

  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [studySet, setStudySet] = useState<StudySet | null>(null);
  const [materialKind, setMaterialKind] = useState<GeneratedMaterialKind | null>(null);
  const [materialError, setMaterialError] = useState('');

  if (!isPlus) {
    return (
      <Screen>
        <PageHeader title="AI Tools" subtitle="Study sets from your notes" showBack={false} />
        <LockCard
          message={
            subscription.loading
              ? 'Checking your subscription…'
              : 'AI study tools are part of StudyMate Plus. Upgrade to generate summaries, flashcards and quizzes.'
          }
        />
        <Card style={styles.infoCard}>
          <AppText variant="caption" color={colors.textSecondary} align="center">
            Plus is verified on your account by the server. A local test flag never unlocks Plus.
          </AppText>
        </Card>
      </Screen>
    );
  }

  const onGenerate = async () => {
    setError('');
    const check = validateStudyText(text);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setBusy(true);
    setStudySet(null);
    try {
      const result = await generateStudySet(text);
      setStudySet(result);
      toast.show('Study set ready.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate a study set.');
    } finally {
      setBusy(false);
    }
  };

  const onGenerateMaterial = async (kind: GeneratedMaterialKind) => {
    setMaterialError('');
    const check = validateStudyText(text);
    if (!check.ok) {
      setMaterialError(check.message);
      return;
    }
    setMaterialKind(kind);
    try {
      const url = await generateStudyMaterial(kind, text);
      await WebBrowser.openBrowserAsync(url);
    } catch (err) {
      setMaterialError(err instanceof Error ? err.message : 'Could not create the file.');
    } finally {
      setMaterialKind(null);
    }
  };

  return (
    <Screen>
      <PageHeader title="AI Tools" subtitle="Turn your notes into study material" showBack={false} />

      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="heading">Your notes</AppText>
          <View style={[styles.plusPill, { backgroundColor: colors.goldSoft }]}>
            <AnimatedIcon name="diamond" size={12} color={colors.gold} />
            <AppText variant="caption" color={colors.gold} weight="700">
              Plus
            </AppText>
          </View>
        </View>
        <InputField
          placeholder="Paste your lecture notes or a topic summary here…"
          value={text}
          onChangeText={setText}
          multiline
          style={styles.textArea}
          hint={`${text.trim().length} / 20,000 characters`}
        />
        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
            <AppText variant="caption" color={colors.danger} style={styles.flex}>
              {error}
            </AppText>
          </View>
        ) : null}
        <Button
          title={busy ? 'Generating study set…' : 'Generate study set'}
          icon="sparkles-outline"
          loading={busy}
          onPress={onGenerate}
        />
        <AppText variant="caption" color={colors.textMuted}>
          StudyMate sends your notes to the secure generateStudySet Cloud Function (Baidu Qianfan ERNIE). The function
          must be deployed and your account must have an active Plus subscription.
        </AppText>
      </Card>

      {busy ? (
        <Card style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
          <AppText variant="body" color={colors.textSecondary}>
            Building your summary, flashcards and quiz…
          </AppText>
        </Card>
      ) : null}

      {studySet ? (
        <Card style={styles.card}>
          <AppText variant="heading">Study set</AppText>
          {studySet.summary ? (
            <View style={styles.subSection}>
              <AppText variant="subtitle">Summary</AppText>
              <AppText variant="body" color={colors.textSecondary}>
                {studySet.summary}
              </AppText>
            </View>
          ) : null}
          {studySet.flashcards.length > 0 ? <Flashcards cards={studySet.flashcards} /> : null}
          {studySet.quiz.length > 0 ? <Quiz questions={studySet.quiz} /> : null}
        </Card>
      ) : null}

      <Card style={styles.card}>
        <AppText variant="heading">Generate files</AppText>
        <AppText variant="body" color={colors.textSecondary}>
          Create a real PDF or PowerPoint file from your notes. This needs the generateStudyMaterial Cloud Function.
        </AppText>
        {materialError ? (
          <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}>
            <AnimatedIcon name="alert-circle-outline" size={18} color={colors.danger} />
            <AppText variant="caption" color={colors.danger} style={styles.flex}>
              {materialError}
            </AppText>
          </View>
        ) : null}
        <View style={styles.materialRow}>
          <Button
            title={materialKind === 'pdf' ? 'Building PDF…' : 'Study PDF'}
            icon="document-text-outline"
            variant="secondary"
            loading={materialKind === 'pdf'}
            disabled={materialKind !== null}
            onPress={() => onGenerateMaterial('pdf')}
            style={styles.flex}
          />
          <Button
            title={materialKind === 'slides' ? 'Building slides…' : 'Slides (PPTX)'}
            icon="easel-outline"
            variant="secondary"
            loading={materialKind === 'slides'}
            disabled={materialKind !== null}
            onPress={() => onGenerateMaterial('slides')}
            style={styles.flex}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  infoCard: {
    marginTop: Spacing.lg,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  plusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
  },
  textArea: {
    minHeight: 150,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.sm,
  },
  loadingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  subSection: {
    gap: Spacing.sm,
  },
  flashcard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  quizCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  options: {
    gap: Spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  materialRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
});
