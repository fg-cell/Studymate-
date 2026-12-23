import { router } from 'expo-router';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useAppTheme } from '@/theme';

export default function NotFoundScreen() {
  const { colors } = useAppTheme();
  return (
    <Screen tabInset={false}>
      <Card style={{ gap: 12 }}>
        <AppText variant="heading" align="center">
          This page does not exist
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center">
          The link may be old, or the page may have moved.
        </AppText>
        <Button title="Go home" onPress={() => router.replace('/')} />
      </Card>
    </Screen>
  );
}
