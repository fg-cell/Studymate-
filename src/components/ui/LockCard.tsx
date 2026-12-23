import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';

export const PLUS_BENEFITS = [
  'AI study sets: summary, flashcards and quizzes',
  'Study PDF and slide generation',
  'Long-document analysis',
  'Advanced quizzes and smarter flashcards',
  'Cloud sync for your library',
] as const;

type Props = {
  title?: string;
  message?: string;
};

export function LockCard({ title = 'StudyMate Plus', message = 'Unlock AI study tools with StudyMate Plus.' }: Props) {
  const { colors } = useAppTheme();

  return (
    <Card tone="gold" style={styles.card}>
      <View style={styles.headerRow}>
        <View style={[styles.lockBubble, { backgroundColor: colors.goldStrong }]}>
          <AnimatedIcon name="lock-closed" size={20} color="#1B1405" motion="breathe" />
        </View>
        <View style={styles.headerText}>
          <AppText variant="heading" color={colors.gold}>
            {title}
          </AppText>
          <AppText variant="body" color={colors.textSecondary}>
            {message}
          </AppText>
        </View>
      </View>

      <View style={styles.benefits}>
        {PLUS_BENEFITS.map((benefit) => (
          <View key={benefit} style={styles.benefitRow}>
            <AnimatedIcon name="checkmark-circle" size={18} color={colors.goldStrong} />
            <AppText variant="body" style={styles.benefitText}>
              {benefit}
            </AppText>
          </View>
        ))}
      </View>

      <Button title="See Plus plans" variant="gold" icon="diamond" onPress={() => router.push('/subscription')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  lockBubble: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  benefits: {
    gap: Spacing.sm,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  benefitText: {
    flex: 1,
  },
});
