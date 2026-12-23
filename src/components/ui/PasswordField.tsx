import { useState } from 'react';
import type { TextInputProps } from 'react-native';

import { useAppTheme } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { InputField } from './InputField';
import { PressableScale } from './PressableScale';

type Props = Omit<TextInputProps, 'secureTextEntry'> & {
  label?: string;
  error?: string;
};

export function PasswordField({ label, error, ...rest }: Props) {
  const { colors } = useAppTheme();
  const [visible, setVisible] = useState(false);

  return (
    <InputField
      {...rest}
      label={label}
      error={error}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      textContentType="password"
      right={
        <PressableScale
          onPress={() => setVisible((current) => !current)}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          scaleTo={0.85}
          style={{ padding: 4 }}>
          <AnimatedIcon name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
        </PressableScale>
      }
    />
  );
}
