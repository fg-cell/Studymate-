import { fromByteArray } from 'base64-js';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/** Small in-memory store used on web so the browser preview can show files. */
const webStore = new Map<string, string>();

function filesDirectory(): Directory {
  return new Directory(Paths.document, 'studymate', 'files');
}

function ensureFilesDirectory(): Directory {
  const dir = filesDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export function bytesToBase64(bytes: Uint8Array): string {
  return fromByteArray(bytes);
}

/**
 * Reads bytes from any URI.
 * Android 11+ content:// URIs are streamed through fetch() first instead of a
 * direct file copy. A File() read is the fallback when fetch cannot read the URI.
 */
export async function readUriBytes(uri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return new Uint8Array(await response.arrayBuffer());
  }

  try {
    const response = await fetch(uri);
    if (response.ok || response.status === 0) {
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > 0) return new Uint8Array(buffer);
    }
  } catch {
    // Some content:// providers block fetch. Fall through to the File reader.
  }

  const file = new File(uri);
  const buffer = await file.arrayBuffer();
  return new Uint8Array(buffer);
}

/** Writes bytes into the app's private library folder and returns the local URI. */
export async function persistBytes(
  id: string,
  bytes: Uint8Array,
  mimeType: string,
  storedFileName: string
): Promise<{ uri: string; size: number }> {
  if (Platform.OS === 'web') {
    const dataUrl = `data:${mimeType || 'application/octet-stream'};base64,${fromByteArray(bytes)}`;
    webStore.set(id, dataUrl);
    return { uri: dataUrl, size: bytes.byteLength };
  }

  const dir = ensureFilesDirectory();
  const file = new File(dir, storedFileName);
  await file.write(bytes);
  return { uri: file.uri, size: file.size ?? bytes.byteLength };
}

export async function readStoredBytes(localUri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(localUri);
    return new Uint8Array(await response.arrayBuffer());
  }
  const file = new File(localUri);
  const buffer = await file.arrayBuffer();
  return new Uint8Array(buffer);
}

export function localFileExists(localUri?: string): boolean {
  if (!localUri) return false;
  if (Platform.OS === 'web') return localUri.startsWith('data:') || localUri.startsWith('blob:');
  try {
    return new File(localUri).exists;
  } catch {
    return false;
  }
}

export function deleteLocalFile(id: string, localUri?: string): void {
  if (!localUri) return;
  if (Platform.OS === 'web') {
    webStore.delete(id);
    return;
  }
  try {
    const file = new File(localUri);
    if (file.exists) file.delete();
  } catch {
    // Missing files are already deleted.
  }
}
