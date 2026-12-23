import { isFirebaseConfigured } from '@/config/env';
import type { Profile } from '@/types';

import { loadProfileCloud, saveProfileCloud } from './cloud';
import { readJson, scopedKey, writeJson } from './localStore';

export const EMPTY_PROFILE: Profile = {
  displayName: '',
  university: '',
  department: '',
  level: '',
  semester: '',
  photoUri: undefined,
};

function normalizeProfile(value: Partial<Profile> | null | undefined): Profile {
  return {
    displayName: typeof value?.displayName === 'string' ? value.displayName : '',
    university: typeof value?.university === 'string' ? value.university : '',
    department: typeof value?.department === 'string' ? value.department : '',
    level: typeof value?.level === 'string' ? value.level : '',
    semester: typeof value?.semester === 'string' ? value.semester : '',
    photoUri: typeof value?.photoUri === 'string' && value.photoUri ? value.photoUri : undefined,
  };
}

export async function loadLocalProfile(uid: string | null): Promise<Profile> {
  const stored = await readJson<Partial<Profile> | null>(scopedKey(uid, 'profile'), null);
  return normalizeProfile(stored);
}

export async function loadProfile(uid: string | null): Promise<Profile> {
  const local = await loadLocalProfile(uid);
  const hasLocalContent = Boolean(
    local.displayName || local.university || local.department || local.level || local.semester || local.photoUri
  );
  if (hasLocalContent || !uid || !isFirebaseConfigured) return local;

  try {
    const cloud = await loadProfileCloud(uid);
    if (cloud) return normalizeProfile(cloud);
  } catch {
    // Missing cloud profile or undeployed rules. Local data stays the source of truth.
  }
  return local;
}

export type SaveProfileResult = { synced: boolean; message: string };

/**
 * Saves locally first, then tries the cloud.
 * A cloud failure never loses the edit: local data is already written.
 */
export async function saveProfile(uid: string | null, profile: Profile): Promise<SaveProfileResult> {
  const clean = normalizeProfile(profile);
  await writeJson(scopedKey(uid, 'profile'), clean);

  if (!uid || !isFirebaseConfigured) {
    return { synced: false, message: 'Saved on this device.' };
  }

  try {
    await saveProfileCloud(uid, clean);
    return { synced: true, message: 'Saved.' };
  } catch {
    return { synced: false, message: 'Saved on this device. Cloud sync failed.' };
  }
}

export function profileIsEmpty(profile: Profile): boolean {
  return !(
    profile.displayName.trim() ||
    profile.university.trim() ||
    profile.department.trim() ||
    profile.level.trim() ||
    profile.semester.trim()
  );
}
