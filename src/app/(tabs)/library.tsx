import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AnimatedIcon, type IconName } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { ListRow } from '@/components/ui/ListRow';
import { PageHeader } from '@/components/ui/PageHeader';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { isFirebaseConfigured } from '@/config/env';
import { useAuth } from '@/services/auth';
import {
  cloudErrorMessage,
  deleteFile,
  downloadCloudFile,
  listFiles,
  refreshCloudFiles,
  uploadFileToCloud,
} from '@/services/library';
import { openLocalFileWithApp, pickAndSaveFile, shareLocalFile } from '@/services/libraryActions';
import { localFileExists } from '@/services/fileStorage';
import { Radius, Shadows, Spacing, useAppTheme } from '@/theme';
import type { StudyFile } from '@/types';
import { formatBytes, formatDate, kindLabel } from '@/utils/format';

type RowAction = {
  label: string;
  icon: IconName;
  onPress: () => void;
  tone?: 'primary' | 'gold' | 'danger';
};

export default function LibraryScreen() {
  const { colors } = useAppTheme();
  const toast = useToast();
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const [files, setFiles] = useState<StudyFile[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const load = useCallback(async () => {
    if (!uid) {
      setFiles([]);
      setLoading(false);
      return;
    }
    const local = await listFiles(uid);
    setFiles(local);
    setLoading(false);

    if (isFirebaseConfigured) {
      setSyncing(true);
      try {
        const merged = await refreshCloudFiles(uid);
        setFiles(merged);
      } catch (error) {
        // Local library stays usable when the cloud is unreachable.
        console.warn('Cloud refresh failed', error);
      } finally {
        setSyncing(false);
      }
    }
  }, [uid]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => setLoading(false));
    }, [load])
  );

  const onScan = () => {
    setMenuOpen(false);
    router.push('/scan');
  };

  const onUpload = async () => {
    setMenuOpen(false);
    const outcome = await pickAndSaveFile(uid);
    if (outcome.status === 'added') {
      toast.show(`${outcome.file.name} saved to your library.`, 'success');
      await load();
    } else if (outcome.status === 'error') {
      toast.show(outcome.message, 'error');
    }
  };

  const onShare = async (file: StudyFile) => {
    try {
      await shareLocalFile(file);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not share this file.', 'error');
    }
  };

  const onOpen = async (file: StudyFile) => {
    const hasLocal = localFileExists(file.localUri);
    if (!hasLocal) {
      await onDownload(file);
      return;
    }
    if (file.kind === 'pdf') {
      router.push({ pathname: '/viewer', params: { id: file.id } });
      return;
    }
    try {
      await openLocalFileWithApp(file);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not open this file.', 'error');
    }
  };

  const onDownload = async (file: StudyFile) => {
    if (!uid) {
      toast.show('Sign in to download cloud files.', 'error');
      return;
    }
    setBusyId(file.id);
    try {
      const downloaded = await downloadCloudFile(uid, file.id);
      setFiles((current) => current.map((entry) => (entry.id === downloaded.id ? downloaded : entry)));
      toast.show(`${downloaded.name} downloaded to this device.`, 'success');
      if (downloaded.kind === 'pdf') {
        router.push({ pathname: '/viewer', params: { id: downloaded.id } });
      } else {
        await openLocalFileWithApp(downloaded);
      }
    } catch (error) {
      toast.show(cloudErrorMessage(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const onUploadCloud = async (file: StudyFile) => {
    if (!uid || !isFirebaseConfigured) {
      toast.show('Sign in to upload files to your cloud account.', 'error');
      return;
    }
    setBusyId(file.id);
    try {
      const updated = await uploadFileToCloud(uid, file);
      setFiles((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)));
      toast.show(`${updated.name} uploaded to your cloud account.`, 'success');
    } catch (error) {
      toast.show(cloudErrorMessage(error), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const onDelete = (file: StudyFile) => {
    const remove = async () => {
      await deleteFile(uid, file);
      setFiles((current) => current.filter((entry) => entry.id !== file.id));
      toast.show(`${file.name} deleted.`, 'success');
    };

    Alert.alert('Delete file?', `${file.name} will be removed from your library.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove().catch(() => toast.show('Could not delete this file.', 'error'));
        },
      },
    ]);
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return files;
    return files.filter((file) => file.name.toLowerCase().includes(needle));
  }, [files, query]);

  const rowActions = (file: StudyFile): RowAction[] => {
    const actions: RowAction[] = [];
    const hasLocal = localFileExists(file.localUri);

    if (!hasLocal && file.cloudUrl) {
      actions.push({ label: 'Download', icon: 'download-outline', onPress: () => onDownload(file), tone: 'primary' });
    } else {
      actions.push({ label: 'Share', icon: 'share-outline', onPress: () => onShare(file) });
      if (uid && isFirebaseConfigured && !file.cloudUrl) {
        actions.push({ label: 'Cloud upload', icon: 'cloud-upload-outline', onPress: () => onUploadCloud(file) });
      }
    }
    actions.push({ label: 'Delete', icon: 'trash-outline', onPress: () => onDelete(file), tone: 'danger' });
    return actions;
  };

  return (
    <View style={styles.root}>
      <Screen>
        <PageHeader
          title="Library"
          subtitle={loading ? 'Loading…' : `${files.length} item${files.length === 1 ? '' : 's'} · saved on this device`}
          showBack={false}
          right={
            uid && isFirebaseConfigured ? (
              <PressableScale
                onPress={() => {
                  load().then(() => toast.show('Library synced.', 'success')).catch(() => undefined);
                }}
                accessibilityRole="button"
                accessibilityLabel="Sync cloud library"
                scaleTo={0.88}
                tilt={-3}
                style={[styles.iconButton, { backgroundColor: colors.surfaceTranslucent, borderColor: colors.border }]}>
                <AnimatedIcon name="sync-outline" size={20} color={colors.primary} motion={syncing ? 'spin' : 'none'} />
              </PressableScale>
            ) : undefined
          }
        />

        <SearchBar value={query} onChangeText={setQuery} placeholder="Search files" />

        {!uid ? (
          <Card tone="primary" style={styles.notice}>
            <AppText variant="body" color={colors.textSecondary}>
              Sign in to sync files to your cloud account. Files stay available on this device.
            </AppText>
          </Card>
        ) : null}

        <View style={styles.list}>
          {loading ? (
            <>
              <Skeleton height={78} />
              <Skeleton height={78} />
              <Skeleton height={78} />
            </>
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon="library-outline"
                title={files.length === 0 ? 'Your library is empty' : 'No files match your search'}
                message={
                  files.length === 0
                    ? 'Scan paper notes or upload a file. Everything is saved on this device.'
                    : 'Try a different file name.'
                }
                actionTitle={files.length === 0 ? 'Upload a file' : undefined}
                onAction={files.length === 0 ? onUpload : undefined}
              />
            </Card>
          ) : (
            filtered.map((file) => {
              const hasLocal = localFileExists(file.localUri);
              const busy = busyId === file.id;
              const metaParts = [kindLabel(file.mimeType, file.name), formatDate(file.createdAt)];
              if (file.size) metaParts.push(formatBytes(file.size));
              if (file.pageCount) metaParts.push(`${file.pageCount} page${file.pageCount === 1 ? '' : 's'}`);
              if (file.cloudUrl) metaParts.push('In cloud');

              return (
                <Card key={file.id} style={styles.fileCard}>
                  <ListRow
                    title={file.name}
                    meta={metaParts.join(' · ')}
                    subtitle={!hasLocal ? 'Stored in your cloud account' : file.source === 'scan' ? 'Scanned document' : undefined}
                    icon={file.kind === 'pdf' ? 'document-text-outline' : 'document-attach-outline'}
                    iconBackground={file.kind === 'pdf' ? colors.primarySoft : colors.surfaceSoft}
                    onPress={() => {
                      onOpen(file).catch(() => undefined);
                    }}
                    trailing={
                      busy ? (
                        <AppText variant="caption" color={colors.primary}>
                          Working…
                        </AppText>
                      ) : (
                        <AnimatedIcon
                          name={hasLocal ? 'chevron-forward' : 'download-outline'}
                          size={18}
                          color={hasLocal ? colors.textMuted : colors.primary}
                        />
                      )
                    }
                  />
                  <View style={styles.rowActions}>
                    {rowActions(file).map((action) => (
                      <Chip
                        key={action.label}
                        label={action.label}
                        icon={action.icon}
                        gold={action.tone === 'gold'}
                        onPress={action.onPress}
                      />
                    ))}
                  </View>
                </Card>
              );
            })
          )}
        </View>

        {files.length > 0 ? (
          <View style={styles.hintRow}>
            <Button title="Upload a file" variant="secondary" icon="cloud-upload-outline" onPress={onUpload} />
          </View>
        ) : null}
      </Screen>

      {menuOpen ? (
        <View style={[styles.menu, { bottom: 96 }]}>
          <PressableScale
            onPress={onScan}
            accessibilityRole="button"
            accessibilityLabel="Scan a document"
            scaleTo={0.94}
            style={[styles.menuItem, Shadows.floating, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="scan-outline" size={20} color={colors.primary} />
            <AppText variant="subtitle">Scan a document</AppText>
          </PressableScale>
          <PressableScale
            onPress={onUpload}
            accessibilityRole="button"
            accessibilityLabel="Upload a file"
            scaleTo={0.94}
            style={[styles.menuItem, Shadows.floating, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AnimatedIcon name="cloud-upload-outline" size={20} color={colors.primary} />
            <AppText variant="subtitle">Upload a file</AppText>
          </PressableScale>
        </View>
      ) : null}

      <Fab
        onPress={() => setMenuOpen((open) => !open)}
        icon={menuOpen ? 'close' : 'add'}
        accessibilityLabel={menuOpen ? 'Close add menu' : 'Add to library'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    marginTop: Spacing.md,
  },
  list: {
    marginTop: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  fileCard: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  rowActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  hintRow: {
    paddingBottom: Spacing.xxl,
  },
  menu: {
    position: 'absolute',
    right: 20,
    gap: Spacing.sm,
    zIndex: 30,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
});
