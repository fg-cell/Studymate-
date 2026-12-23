import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
} from 'firebase/firestore';

import { getFirebase } from './firebase';
import type { Profile } from '@/types';

function requireFirebase() {
  const fb = getFirebase();
  if (!fb) throw new Error('Firebase is not configured. Add Firebase keys to .env.');
  return fb;
}

export function mapFirebaseUser(user: User): { uid: string; email: string; displayName?: string; photoURL?: string } {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? undefined,
    photoURL: user.photoURL ?? undefined,
  };
}

export async function saveProfileCloud(uid: string, profile: Profile): Promise<void> {
  const { db } = requireFirebase();
  await setDoc(
    doc(db, 'users', uid),
    {
      name: profile.displayName,
      displayName: profile.displayName,
      photo: profile.photoUri ?? null,
      photoUri: profile.photoUri ?? null,
      university: profile.university,
      department: profile.department,
      level: profile.level,
      semester: profile.semester,
      updatedAt: Date.now(),
    },
    { merge: true }
  );
}

export async function createUserDoc(uid: string, name: string, email: string): Promise<void> {
  const { db } = requireFirebase();
  await setDoc(
    doc(db, 'users', uid),
    { name, displayName: name, email, createdAt: Date.now(), updatedAt: Date.now() },
    { merge: true }
  );
}

export async function loadProfileCloud(uid: string): Promise<Partial<Profile> | null> {
  const { db } = requireFirebase();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown>;
  return {
    displayName: typeof data.displayName === 'string' ? data.displayName : typeof data.name === 'string' ? data.name : undefined,
    photoUri: typeof data.photoUri === 'string' ? data.photoUri : typeof data.photo === 'string' ? data.photo : undefined,
    university: typeof data.university === 'string' ? data.university : undefined,
    department: typeof data.department === 'string' ? data.department : undefined,
    level: typeof data.level === 'string' ? data.level : undefined,
    semester: typeof data.semester === 'string' ? data.semester : undefined,
  };
}

/** Best-effort cloud copy of a user-owned collection item. */
export async function syncCollectionItem(
  uid: string,
  collectionName: 'projects' | 'notes' | 'planner',
  item: { id: string }
): Promise<void> {
  const { db } = requireFirebase();
  await setDoc(doc(db, 'users', uid, collectionName, item.id), item, { merge: true });
}

export async function deleteCollectionItem(
  uid: string,
  collectionName: 'projects' | 'notes' | 'planner',
  id: string
): Promise<void> {
  const { db } = requireFirebase();
  await deleteDoc(doc(db, 'users', uid, collectionName, id));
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

export async function listCloudFilesMeta(uid: string): Promise<CloudFileMeta[]> {
  const { db } = requireFirebase();
  const snap = await getDocs(collection(db, 'users', uid, 'files'));
  return snap.docs.map((entry) => {
    const data = entry.data() as Record<string, unknown>;
    return {
      id: entry.id,
      name: typeof data.name === 'string' ? data.name : 'File',
      url: typeof data.url === 'string' ? data.url : '',
      path: typeof data.path === 'string' ? data.path : '',
      createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
      mimeType: typeof data.mimeType === 'string' ? data.mimeType : undefined,
      size: typeof data.size === 'number' ? data.size : undefined,
    };
  });
}

export async function saveCloudFileMeta(uid: string, meta: CloudFileMeta): Promise<void> {
  const { db } = requireFirebase();
  await setDoc(
    doc(db, 'users', uid, 'files', meta.id),
    {
      name: meta.name,
      url: meta.url,
      path: meta.path,
      createdAt: meta.createdAt,
      mimeType: meta.mimeType ?? null,
      size: meta.size ?? null,
    },
    { merge: true }
  );
}

export async function deleteCloudFileMeta(uid: string, fileId: string): Promise<void> {
  const { db } = requireFirebase();
  await deleteDoc(doc(db, 'users', uid, 'files', fileId));
}

export async function fetchSubscriptionCloud(uid: string): Promise<{ active: boolean; status: string }> {
  const { db } = requireFirebase();
  const snap = await getDoc(doc(db, 'users', uid, 'subscription', 'current'));
  if (!snap.exists()) return { active: false, status: 'inactive' };
  const data = snap.data() as Record<string, unknown>;
  const status = typeof data.status === 'string' ? data.status : data.active === true ? 'active' : 'inactive';
  return { active: data.active === true, status };
}
