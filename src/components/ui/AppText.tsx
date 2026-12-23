import { Text, type TextProps, type TextStyle } from 'react-native';

import { Typography, useAppTheme } from '@/theme';

type Variant = keyof typeof Typography;

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  weight?: TextStyle['fontWeight'];
};

export function AppText({ variant = 'body', color, align, weight, style, ...rest }: Props) {
  const { colors } = useAppTheme();
  return (
    <Text
      {...rest}
      style={[
        Typography[variant],
        { color: color ?? colors.text, textAlign: align },
        weight ? { fontWeight: weight } : undefined,
        style,
      ]}
    />
  );
}
