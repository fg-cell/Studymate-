import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { AppText } from './AppText';
import { Button } from './Button';

type Props = {
  icon: IconName;
  title: string;
  message: string;
  actionTitle?: string;
  onAction?: () => void;
};

export function EmptyState({ icon, title, message, actionTitle, onAction }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.bubble, { backgroundColor: colors.primarySoft }]}>
        <AnimatedIcon name={icon} size={30} color={colors.primary} motion="breathe" />
      </View>
      <AppText variant="heading" align="center">
        {title}
      </AppText>
      <AppText variant="body" color={colors.textSecondary} align="center">
        {message}
      </AppText>
      {actionTitle && onAction ? (
        <View style={styles.action}>
          <Button title={actionTitle} onPress={onAction} variant="secondary" fullWidth={false} size="sm" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  bubble: {
    width: 68,
    height: 68,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  action: {
    marginTop: Spacing.md,
  },
});
