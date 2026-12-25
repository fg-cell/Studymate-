import { api } from '../../convex/_generated/api';
import type { Profile } from '@/types';

import { requireConvex } from './convex';

type ConvexItemData = Record<string, unknown>;

export async function saveProfileCloud(profile: Profile): Promise<void> {
  await requireConvex().mutation(api.users.saveProfile, {
    displayName: profile.displayName,
    university: profile.university,
    department: profile.department,
    level: profile.level,
    semester: profile.semester,
    ...(profile.photoUri ? { photoUri: profile.photoUri } : {}),
  });
}

export async function createUserDoc(name: string, email: string): Promise<void> {
  await requireConvex().mutation(api.users.createUserDoc, { name, email });
}

function textOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export async function loadProfileCloud(): Promise<Partial<Profile> | null> {
  const data = await requireConvex().query(api.users.getProfile, {});
  if (!data) return null;
  return {
    displayName: textOrUndefined(data.displayName),
    photoUri: textOrUndefined(data.photoUri),
    university: textOrUndefined(data.university),
    department: textOrUndefined(data.department),
    level: textOrUndefined(data.level),
    semester: textOrUndefined(data.semester),
  };
}

/** Best-effort cloud copy of a user-owned collection item. */
export async function syncCollectionItem(
  collectionName: 'projects' | 'notes' | 'planner',
  item: { id: string }
): Promise<void> {
  // Convex rejects explicit undefined values, so drop them before sending.
  const data = JSON.parse(JSON.stringify(item)) as ConvexItemData;
  await requireConvex().mutation(api.collections.upsert, {
    collection: collectionName,
    itemId: item.id,
    data,
  });
}

export async function deleteCollectionItem(
  collectionName: 'projects' | 'notes' | 'planner',
  id: string
): Promise<void> {
  await requireConvex().mutation(api.collections.remove, { collection: collectionName, itemId: id });
}

export type CloudFileMeta = {
  id: string;
  name: string;
  url: string;
  path: string;
  createdAt: number;
  mimeType?: string;
  size?: number;
};

export async function listCloudFilesMeta(): Promise<CloudFileMeta[]> {
  const rows = await requireConvex().query(api.files.list, {});
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    url: row.url,
    path: row.path,
    createdAt: row.createdAt,
    mimeType: row.mimeType,
    size: row.size,
  }));
}

export async function deleteCloudFileMeta(fileId: string): Promise<void> {
  await requireConvex().mutation(api.files.remove, { fileId });
}

export async function fetchSubscriptionCloud(): Promise<{ active: boolean; status: string }> {
  const result = await requireConvex().query(api.subscriptions.getCurrent, {});
  return { active: result.active === true, status: result.status };
}
