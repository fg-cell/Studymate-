import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { isFirebaseConfigured } from '@/config/env';
import { useAuth } from '@/services/auth';
import { bytesToBase64, readUriBytes } from '@/services/fileStorage';
import { cloudErrorMessage, uploadFileToCloud } from '@/services/library';
import { shareLocalFile } from '@/services/libraryActions';
import { saveScanAsPdf } from '@/services/pdf';
import { Radius, Spacing, useAppTheme } from '@/theme';
import type { StudyFile } from '@/types';
import { createId } from '@/utils/id';

type ScanPage = { id: string; uri: string; mimeType: string };

export default function ScanScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [pages, setPages] = useState<ScanPage[]>([]);
  const [saving, setSaving] = useState(false);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [result, setResult] = useState<StudyFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | undefined>(undefined);

  const addPages = (assets: ImagePicker.ImagePickerAsset[]) => {
    const newPages: ScanPage[] = assets.map((asset) => ({
      id: createId('page'),
      uri: asset.uri,
      mimeType: asset.mimeType || 'image/jpeg',
    }));
    setPages((current) => [...current, ...newPages]);
  };

  const capturePage = async () => {
    setResult(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setCameraDenied(true);
        toast.show('Camera permission denied. Choose photos instead.', 'error');
        return;
      }
      const outcome = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.75,
      });
      if (!outcome.canceled && outcome.assets?.length) {
        addPages(outcome.assets);
      }
    } catch {
      setCameraDenied(true);
      toast.show('Camera is not available here. Choose photos instead.', 'error');
    }
  };

  const choosePhotos = async () => {
    setResult(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.show('Photo permission denied. Allow photo access to add pages.', 'error');
        return;
      }
      const outcome = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        quality: 0.75,
      });
      if (!outcome.canceled && outcome.assets?.length) {
        addPages(outcome.assets);
      }
    } catch {
      toast.show('Could not open your photos.', 'error');
    }
  };

  const removePage = (id: string) => {
    setPages((current) => current.filter((page) => page.id !== id));
  };

  const savePdf = async () => {
    if (pages.length === 0) {
      toast.show('Add at least one page first.', 'error');
      return;
    }
    setSaving(true);
    try {
      // ArrayBuffer + base64-js only. The SDK 58 File class has no .base64().
      const dataUris: string[] = [];
      for (const page of pages) {
        const bytes = await readUriBytes(page.uri);
        dataUris.push(`data:${page.mimeType};base64,${bytesToBase64(bytes)}`);
      }
      const file = await saveScanAsPdf(uid, dataUris);
      setResult(file);
      setResultUrl(undefined);
      setPages([]);
      setCameraDenied(false);
      toast.show('PDF saved to your library.', 'success');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not create the PDF.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onShare = async () => {
    if (!result) return;
    try {
      await shareLocalFile(result);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not share this file.', 'error');
    }
  };

  const onUpload = async () => {
    if (!result) return;
    if (!uid || !isFirebaseConfigured) {
      toast.show('Sign in to upload the PDF to your cloud account.', 'error');
      return;
    }
    setUploading(true);
    try {
      const updated = await uploadFileToCloud(uid, result);
      setResult(updated);
      toast.show('PDF uploaded to your cloud account.', 'success');
    } catch (error) {
      toast.show(cloudErrorMessage(error), 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen tabInset={false}>
      <PageHeader title="Scan a document" subtitle="One photo per page, then save as PDF" />

      <Card tone="primary" style={styles.note}>
        <View style={styles.noteRow}>
          <AnimatedIcon name="information-circle-outline" size={18} color={colors.primary} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
            Camera scan in Expo Go captures the full frame and saves it as PDF. Automatic edge detection and
            perspective correction need a native scanner build.
          </AppText>
        </View>
      </Card>

      {result ? (
        <Card tone="gold" style={styles.resultCard}>
          <View style={styles.resultHeader}>
            <View style={[styles.resultIcon, { backgroundColor: colors.goldStrong }]}>
              <AnimatedIcon name="checkmark" size={20} color="#1B1405" motion="pop" />
            </View>
            <View style={styles.flex}>
              <AppText variant="heading">PDF saved</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {result.name} · {result.pageCount ?? 1} page{(result.pageCount ?? 1) === 1 ? '' : 's'}
              </AppText>
            </View>
          </View>
          {resultUrl ? (
            <AppText variant="caption" color={colors.primary} selectable>
              {resultUrl}
            </AppText>
          ) : null}
          <View style={styles.resultActions}>
            <Button title="Open PDF" icon="document-text-outline" variant="secondary" onPress={() => router.push({ pathname: '/viewer', params: { id: result.id } })} />
            <Button title="Share" icon="share-outline" variant="secondary" onPress={onShare} />
            <Button
              title={result.cloudUrl ? 'Uploaded to cloud' : uploading ? 'Uploading…' : 'Upload to cloud'}
              icon="cloud-upload-outline"
              variant="secondary"
              disabled={uploading || Boolean(result.cloudUrl)}
              onPress={onUpload}
            />
            <Button title="Go to Plus plans" icon="diamond-outline" variant="gold" onPress={() => router.push('/subscription')} />
            <Button title="Scan another document" variant="ghost" icon="scan-outline" onPress={() => setResult(null)} />
            <Button title="Back to library" variant="ghost" onPress={() => router.replace('/library')} />
          </View>
        </Card>
      ) : (
        <>
          <View style={styles.captureRow}>
            <Button
              title={pages.length === 0 ? 'Capture first page' : 'Capture another page'}
              icon="camera-outline"
              onPress={capturePage}
              style={styles.flex}
            />
          </View>
          <View style={styles.secondaryRow}>
            <Button
              title="Choose photos instead"
              icon="images-outline"
              variant="secondary"
              onPress={choosePhotos}
              style={styles.flex}
            />
          </View>

          {cameraDenied ? (
            <Card style={styles.note}>
              <AppText variant="caption" color={colors.textSecondary}>
                Camera access is not available. Use “Choose photos instead” to add pages from your gallery.
              </AppText>
            </Card>
          ) : null}

          <View style={styles.pagesHeader}>
            <AppText variant="heading">Pages</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {pages.length} page{pages.length === 1 ? '' : 's'}
            </AppText>
          </View>

          {pages.length === 0 ? (
            <Card>
              <EmptyState
                icon="camera-outline"
                title="No pages yet"
                message="Capture each page of your document. Tap the X on a page to remove it before saving."
              />
            </Card>
          ) : (
            <View style={styles.grid}>
              {pages.map((page, index) => (
                <View key={page.id} style={[styles.pageCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Image source={{ uri: page.uri }} style={styles.pageImage} resizeMode="cover" />
                  <View style={[styles.pageBadge, { backgroundColor: colors.surface }]}>
                    <AppText variant="caption" color={colors.textSecondary} weight="700">
                      {index + 1}
                    </AppText>
                  </View>
                  <PressableScale
                    onPress={() => removePage(page.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove page ${index + 1}`}
                    scaleTo={0.85}
                    tilt={-6}
                    style={[styles.removeButton, { backgroundColor: colors.danger }]}>
                    <AnimatedIcon name="close" size={14} color="#FFFFFF" />
                  </PressableScale>
                </View>
              ))}
            </View>
          )}

          {pages.length > 0 ? (
            <View style={styles.saveArea}>
              <Button
                title={saving ? 'Building PDF…' : `Save ${pages.length} page${pages.length === 1 ? '' : 's'} as PDF`}
                icon="document-text-outline"
                loading={saving}
                onPress={savePdf}
              />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: {
    marginBottom: Spacing.lg,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  captureRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  pagesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  pageCard: {
    width: '47%',
    flexGrow: 1,
    aspectRatio: 0.78,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  pageImage: {
    width: '100%',
    height: '100%',
  },
  pageBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    minWidth: 24,
    height: 24,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    opacity: 0.92,
  },
  removeButton: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveArea: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  resultCard: {
    gap: Spacing.md,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  resultIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultActions: {
    gap: Spacing.sm,
  },
});
