import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type ComponentType } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { PdfErrorBoundary } from '@/components/PdfErrorBoundary';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/services/auth';
import { localFileExists } from '@/services/fileStorage';
import { listFiles } from '@/services/library';
import { shareLocalFile } from '@/services/libraryActions';
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { StudyFile } from '@/types';

type PdfProps = {
  source: { uri: string };
  style: object;
  onError?: (error: unknown) => void;
  onLoadComplete?: (pages: number) => void;
  enableAntialiasing?: boolean;
  trustAllCerts?: boolean;
  renderActivityIndicator?: () => React.ReactElement;
};

type PdfLoadResult = { Component: ComponentType<PdfProps> | null; error: string };

function loadPdfComponent(): PdfLoadResult {
  try {
    // Loaded only in a development/production build (not Expo Go).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-pdf') as { default?: ComponentType<PdfProps> };
    if (!mod.default) throw new Error('No PDF component');
    return { Component: mod.default, error: '' };
  } catch {
    return { Component: null, error: 'The PDF viewer is not available in this build.' };
  }
}

function NativePdfView({ uri }: { uri: string }) {
  const { colors } = useAppTheme();
  const toast = useToast();
  const [pdf] = useState<PdfLoadResult>(loadPdfComponent);

  if (pdf.error) {
    return (
      <Card>
        <AppText variant="body" color={colors.textSecondary} align="center">
          {pdf.error}
        </AppText>
      </Card>
    );
  }

  const PdfComponent = pdf.Component;
  if (!PdfComponent) {
    return (
      <Card>
        <AppText variant="body" color={colors.textSecondary} align="center">
          Loading PDF viewer…
        </AppText>
      </Card>
    );
  }

  return (
    <PdfErrorBoundary
      fallbackText="This PDF could not be shown. The file may be corrupt or damaged."
      onError={() => toast.show('Could not open this PDF. The file may be corrupt.', 'error')}>
      <View style={[styles.pdfFrame, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <PdfComponent
          source={{ uri }}
          style={styles.pdf}
          enableAntialiasing
          onError={() => toast.show('Could not open this PDF. The file may be corrupt.', 'error')}
        />
      </View>
    </PdfErrorBoundary>
  );
}

export default function ViewerScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';

  const [file, setFile] = useState<StudyFile | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [message, setMessage] = useState('');
  const displayMessage = !id ? 'No file was selected.' : message;

  useEffect(() => {
    let active = true;
    if (!id) return;
    listFiles(user?.uid ?? null)
      .then((files) => {
        if (!active) return;
        const found = files.find((entry) => entry.id === id) ?? null;
        setFile(found);
        if (!found) setMessage('This file is not in your library.');
        else if (!localFileExists(found.localUri)) {
          setMessage('This file is stored in the cloud. Download it from the Library first.');
        }
      })
      .catch(() => {
        if (active) setMessage('Could not read this file.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user?.uid]);

  const onShare = async () => {
    if (!file) return;
    try {
      await shareLocalFile(file);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not share this file.', 'error');
    }
  };

  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  const canShowPdf =
    Platform.OS !== 'web' && !isExpoGo && file?.kind === 'pdf' && Boolean(file.localUri) && localFileExists(file.localUri);

  return (
    <Screen tabInset={false}>
      <PageHeader title={file?.name ?? 'File viewer'} subtitle={file?.kind === 'pdf' ? 'PDF' : 'Document'} />

      {loading ? (
        <Card>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Loading file…
          </AppText>
        </Card>
      ) : !file ? (
        <Card style={styles.gap}>
          <AppText variant="body" color={colors.textSecondary} align="center">
            {displayMessage || 'This file is not available.'}
          </AppText>
          <Button title="Back to library" variant="secondary" onPress={() => router.replace('/library')} />
        </Card>
      ) : file.kind !== 'pdf' ? (
        <Card style={styles.gap}>
          <AppText variant="heading" align="center">
            In-app preview for this type is not available
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Share the file to open it with another app on your device.
          </AppText>
          <Button title="Share or open with…" icon="share-outline" onPress={onShare} />
        </Card>
      ) : Platform.OS === 'web' ? (
        <Card style={styles.gap}>
          <AppText variant="heading" align="center">
            PDF viewing is in the mobile app
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Open StudyMate on Android or iOS to read this PDF inside the app.
          </AppText>
          <Button title="Back to library" variant="secondary" onPress={() => router.replace('/library')} />
        </Card>
      ) : isExpoGo ? (
        <Card style={styles.gap}>
          <AppText variant="heading" align="center">
            PDF viewing needs a development build
          </AppText>
          <AppText variant="body" color={colors.textSecondary} align="center">
            Expo Go cannot run react-native-pdf. Build the app with a development build to read PDFs here. You can
            still share the file.
          </AppText>
          <Button title="Share file" icon="share-outline" variant="secondary" onPress={onShare} />
        </Card>
      ) : !localFileExists(file.localUri) ? (
        <Card style={styles.gap}>
          <AppText variant="body" color={colors.textSecondary} align="center">
            {displayMessage || 'This file is not on this device yet.'}
          </AppText>
          <Button title="Back to library" variant="secondary" onPress={() => router.replace('/library')} />
        </Card>
      ) : canShowPdf && file.localUri ? (
        <View style={styles.pdfArea}>
          <NativePdfView uri={file.localUri} />
          <Button title="Share file" icon="share-outline" variant="secondary" onPress={onShare} />
        </View>
      ) : (
        <Card style={styles.gap}>
          <AppText variant="body" color={colors.textSecondary} align="center">
            {displayMessage || 'This file cannot be opened right now.'}
          </AppText>
          <Button title="Back to library" variant="secondary" onPress={() => router.replace('/library')} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: {
    gap: Spacing.md,
  },
  pdfArea: {
    gap: Spacing.md,
  },
  pdfFrame: {
    height: 560,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  pdf: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
});
