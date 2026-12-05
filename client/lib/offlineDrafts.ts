import { openDB, type IDBPDatabase } from 'idb';
import type { IssueCategory, SupportedLanguage } from '@shared/types';

export interface OfflineIssueDraft {
  id: string;
  imageBlob: Blob;
  imageName: string;
  note: string;
  title: string;
  description: string;
  category: IssueCategory;
  language: SupportedLanguage;
  lat: number;
  lng: number;
  addressLabel: string;
  createdAt: string;
}

const DB_NAME = 'civiclens-offline-db';
const STORE_NAME = 'drafts';

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

export async function saveOfflineDraft(
  draft: Omit<OfflineIssueDraft, 'id' | 'createdAt'>
): Promise<OfflineIssueDraft> {
  const db = await getDb();
  const full: OfflineIssueDraft = {
    ...draft,
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  await db.put(STORE_NAME, full);
  return full;
}

export async function listOfflineDrafts(): Promise<OfflineIssueDraft[]> {
  try {
    const db = await getDb();
    const all = (await db.getAll(STORE_NAME)) as OfflineIssueDraft[];
    return all.sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  } catch {
    return [];
  }
}

export async function deleteOfflineDraft(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}
