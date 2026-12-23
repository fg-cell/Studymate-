import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { StudyFile } from '@/types';

import { addFileFromUri } from './library';

export type PickFileOutcome =
  | { status: 'canceled' }
  | { status: 'added'; file: StudyFile }
  | { status: 'error'; message: string };

/** Opens the system file picker and saves the picked file into the library. */
export async function pickAndSaveFile(uid: string | null): Promise<PickFileOutcome> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: false,
      multiple: false,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: 'canceled' };
    }
    const asset = result.assets[0];
    const name = asset.name || 'Uploaded file';
    const mimeType = asset.mimeType || 'application/octet-stream';
    const file = await addFileFromUri(uid, { uri: asset.uri, name, mimeType, source: 'upload' });
    return { status: 'added', file };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not read this file.';
    return { status: 'error', message };
  }
}

export async function shareLocalFile(file: StudyFile): Promise<void> {
  if (!file.localUri) throw new Error('Download this file before you share it.');
  if (Platform.OS === 'web') {
    throw new Error('Sharing is available in the Android and iOS app.');
  }
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.localUri, {
    mimeType: file.mimeType || 'application/octet-stream',
    dialogTitle: `Share ${file.name}`,
  });
}

/** Opens a local non-PDF file with the system "open with" sheet. */
export async function openLocalFileWithApp(file: StudyFile): Promise<void> {
  if (!file.localUri) throw new Error('Download this file first.');
  if (Platform.OS === 'web') {
    throw new Error('Opening this file type is available in the Android and iOS app.');
  }
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('No app can open this file type on this device.');
  await Sharing.shareAsync(file.localUri, {
    mimeType: file.mimeType || 'application/octet-stream',
    dialogTitle: 'Open with',
  });
}
