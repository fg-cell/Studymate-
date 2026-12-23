import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'studymate:v1';

/** Device-wide key that is not tied to one account. */
export function globalKey(name: string): string {
  return `${PREFIX}:device:${name}`;
}

/** Account-scoped key. Signed-out data uses the "local" namespace. */
export function scopedKey(uid: string | null | undefined, name: string): string {
  return `${PREFIX}:${uid ?? 'local'}:${name}`;
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function removeKey(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

export async function listItems<T extends { id: string }>(
  uid: string | null | undefined,
  collection: string
): Promise<T[]> {
  const items = await readJson<T[]>(scopedKey(uid, collection), []);
  return Array.isArray(items) ? items : [];
}

export async function upsertItem<T extends { id: string }>(
  uid: string | null | undefined,
  collection: string,
  item: T
): Promise<T[]> {
  const items = await listItems<T>(uid, collection);
  const index = items.findIndex((entry) => entry.id === item.id);
  const next = index >= 0 ? items.map((entry) => (entry.id === item.id ? item : entry)) : [...items, item];
  await writeJson(scopedKey(uid, collection), next);
  return next;
}

export async function removeItem<T extends { id: string }>(
  uid: string | null | undefined,
  collection: string,
  id: string
): Promise<T[]> {
  const items = await listItems<T>(uid, collection);
  const next = items.filter((entry) => entry.id !== id);
  await writeJson(scopedKey(uid, collection), next);
  return next;
}

export async function replaceItems<T>(
  uid: string | null | undefined,
  collection: string,
  items: T[]
): Promise<void> {
  await writeJson(scopedKey(uid, collection), items);
}
