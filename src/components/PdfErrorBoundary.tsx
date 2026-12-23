import { Component, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';

type Props = {
  children: ReactNode;
  fallbackText: string;
  onError?: () => void;
};

type State = { failed: boolean };

/** Keeps a broken or corrupt PDF from crashing the whole app. */
export class PdfErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) {
      return (
        <View style={styles.fallback}>
          <AppText variant="body" align="center">
            {this.props.fallbackText}
          </AppText>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
