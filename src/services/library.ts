import type { Id } from '../../convex/_generated/dataModel';
import { api } from '../../convex/_generated/api';
import { isConvexConfigured } from '@/config/env';
import type { FileKind, StudyFile, StudyFileSource } from '@/types';
import { extensionOf, sanitizeFileName } from '@/utils/format';
import { createId } from '@/utils/id';

import { listCloudFilesMeta } from './cloud';
import { errorInfo, isNetworkMessage, requireConvex } from './convex';
import { deleteLocalFile, localFileExists, persistBytes, readStoredBytes, readUriBytes } from './fileStorage';
import { listItems, removeItem, replaceItems, upsertItem } from './localStore';

const FILES_COLLECTION = 'files';

export function fileKindFor(name: string, mimeType: string): FileKind {
  return mimeType === 'application/pdf' || extensionOf(name) === 'pdf' ? 'pdf' : 'file';
}

export async function listFiles(uid: string | null): Promise<StudyFile[]> {
  const files = await listItems<StudyFile>(uid, FILES_COLLECTION);
  return [...files].sort((a, b) => b.createdAt - a.createdAt);
}

type AddBytesInput = {
  id?: string;
  name: string;
  mimeType: string;
  source: StudyFileSource;
  bytes: Uint8Array;
  pageCount?: number;
};

/** Writes bytes into the private library folder and saves metadata. No permissions needed. */
export async function addFileFromBytes(uid: string | null, input: AddBytesInput): Promise<StudyFile> {
  const id = input.id ?? createId('file');
  const name = sanitizeFileName(input.name);
  const mimeType = input.mimeType || 'application/octet-stream';
  const kind = fileKindFor(name, mimeType);
  const ext = extensionOf(name) || (kind === 'pdf' ? 'pdf' : 'bin');
  const stored = await persistBytes(id, input.bytes, mimeType, `${id}.${ext}`);
  const file: StudyFile = {
    id,
    name,
    kind,
    mimeType,
    uri: stored.uri,
    localUri: stored.uri,
    size: stored.size,
    pageCount: input.pageCount,
    source: input.source,
    createdAt: Date.now(),
  };
  await upsertItem(uid, FILES_COLLECTION, file);
  return file;
}

/** Reads a picked content:// or file:// URI as bytes, then stores it locally. */
export async function addFileFromUri(
  uid: string | null,
  input: { uri: string; name: string; mimeType?: string; source: StudyFileSource; pageCount?: number }
): Promise<StudyFile> {
  const bytes = await readUriBytes(input.uri);
  if (bytes.byteLength === 0) throw new Error('The picked file is empty.');
  return addFileFromBytes(uid, {
    name: input.name,
    mimeType: input.mimeType || 'application/octet-stream',
    source: input.source,
    bytes,
    pageCount: input.pageCount,
  });
}

export async function deleteFile(uid: string | null, file: StudyFile): Promise<void> {
  await removeItem(uid, FILES_COLLECTION, file.id);
  deleteLocalFile(file.id, file.localUri);

  if (!uid || !isConvexConfigured) return;
  try {
    // Deletes the metadata row and the Convex storage object.
    await requireConvex().mutation(api.files.remove, { fileId: file.id });
  } catch {
    // The file may not exist in the cloud.
  }
}

export function cloudErrorMessage(error: unknown): string {
  const { code, message } = errorInfo(error);
  if (code === 'unauthenticated') return 'Sign in to sync files to your cloud account.';
  if (code === 'permission-denied') return message || 'You cannot use this cloud file.';
  if (message && !isNetworkMessage(message)) return message;
  return 'Cloud sync failed. Check your connection and try again.';
}

/** Uploads local bytes to Convex file storage and saves metadata. */
export async function uploadFileToCloud(uid: string, file: StudyFile): Promise<StudyFile> {
  if (!uid || !isConvexConfigured) {
    throw new Error('Cloud upload needs a signed-in account and a Convex URL in .env.');
  }
  if (!file.localUri || !localFileExists(file.localUri)) {
    throw new Error('This file is not on the device. Download it first.');
  }

  const client = requireConvex();
  const bytes = await readStoredBytes(file.localUri);
  const mimeType = file.mimeType || 'application/octet-stream';

  const uploadUrl = await client.mutation(api.files.generateUploadUrl, {});
  const upload = await fetch(uploadUrl, {
    method: 'POST',
    headers: { 'Content-Type': mimeType },
    body: bytes as unknown as BodyInit,
  });
  if (!upload.ok) throw new Error('Cloud upload failed. Try again.');
  const stored = (await upload.json()) as { storageId?: string };
  if (!stored.storageId) throw new Error('Cloud upload failed. Try again.');

  const saved = await client.mutation(api.files.saveFile, {
    fileId: file.id,
    storageId: stored.storageId as Id<'_storage'>,
    name: file.name,
    mimeType,
    size: bytes.byteLength,
    createdAt: file.createdAt,
  });

  const updated: StudyFile = {
    ...file,
    cloudPath: saved.path,
    cloudUrl: saved.url,
    ownerUid: uid,
    size: bytes.byteLength,
  };
  await upsertItem(uid, FILES_COLLECTION, updated);
  return updated;
}

/** Merges cloud file metadata into the local library. Cloud-only items show Download. */
export async function refreshCloudFiles(uid: string): Promise<StudyFile[]> {
  const local = await listFiles(uid);
  const cloudMeta = await listCloudFilesMeta();
  const byId = new Map<string, StudyFile>(local.map((file) => [file.id, file]));

  for (const meta of cloudMeta) {
    const existing = byId.get(meta.id);
    if (existing) {
      byId.set(meta.id, {
        ...existing,
        cloudPath: meta.path,
        cloudUrl: meta.url,
        ownerUid: uid,
        size: existing.size ?? meta.size,
        mimeType: existing.mimeType || meta.mimeType || 'application/octet-stream',
      });
    } else {
      const mimeType = meta.mimeType ?? 'application/octet-stream';
      byId.set(meta.id, {
        id: meta.id,
        name: sanitizeFileName(meta.name),
        kind: fileKindFor(meta.name, mimeType),
        mimeType,
        uri: '',
        source: 'cloud',
        createdAt: meta.createdAt,
        cloudPath: meta.path,
        cloudUrl: meta.url,
        ownerUid: uid,
        size: meta.size,
      });
    }
  }

  const files = Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
  await replaceItems(uid, FILES_COLLECTION, files);
  return files;
}

/** Downloads a cloud-only file into the local library before it opens. */
export async function downloadCloudFile(uid: string, fileId: string): Promise<StudyFile> {
  const files = await listFiles(uid);
  const file = files.find((entry) => entry.id === fileId);
  if (!file) throw new Error('File not found in your library.');
  if (!file.cloudUrl) throw new Error('This file has no cloud link.');
  if (file.localUri && localFileExists(file.localUri)) return file;

  const response = await fetch(file.cloudUrl);
  if (!response.ok) throw new Error('Download failed. Check your connection and try again.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const ext = extensionOf(file.name) || (file.kind === 'pdf' ? 'pdf' : 'bin');
  const stored = await persistBytes(file.id, bytes, file.mimeType, `${file.id}.${ext}`);
  const updated: StudyFile = {
    ...file,
    uri: stored.uri,
    localUri: stored.uri,
    size: stored.size,
  };
  await upsertItem(uid, FILES_COLLECTION, updated);
  return updated;
}
