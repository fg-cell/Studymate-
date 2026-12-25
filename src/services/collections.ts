import { isConvexConfigured } from '@/config/env';

import { deleteCollectionItem, syncCollectionItem } from './cloud';
import { listItems, removeItem, upsertItem } from './localStore';

export type SyncCollectionName = 'projects' | 'notes' | 'planner';

export async function loadCollection<T extends { id: string }>(
  uid: string | null,
  collection: SyncCollectionName
): Promise<T[]> {
  const items = await listItems<T>(uid, collection);
  return items.sort((a, b) => {
    const aTime = 'updatedAt' in a ? Number(a.updatedAt) : 0;
    const bTime = 'updatedAt' in b ? Number(b.updatedAt) : 0;
    return bTime - aTime;
  });
}

/** Local save always succeeds first. Cloud copy is best effort. */
export async function saveCollectionItem<T extends { id: string }>(
  uid: string | null,
  collection: SyncCollectionName,
  item: T
): Promise<{ synced: boolean }> {
  await upsertItem(uid, collection, item);
  if (!uid || !isConvexConfigured) return { synced: false };
  try {
    await syncCollectionItem(collection, item);
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

export async function deleteCollectionItemAll(
  uid: string | null,
  collection: SyncCollectionName,
  id: string
): Promise<void> {
  await removeItem(uid, collection, id);
  if (!uid || !isConvexConfigured) return;
  try {
    await deleteCollectionItem(collection, id);
  } catch {
    // Local delete already succeeded.
  }
}
