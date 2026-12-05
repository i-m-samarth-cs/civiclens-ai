import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { getFirebaseAdmin } from './firebaseAdmin.js';
import {
  detectImageMimeType,
  sanitizeImageUpload,
  type AllowedImageMime,
} from '../utils/sanitize.js';

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/;

let testStorageDir: string | null = null;
export function setTestStorageDir(dirPath: string | null): void {
  if (config.nodeEnv !== 'test') {
    throw new Error('Test storage dir is only allowed in NODE_ENV=test.');
  }
  testStorageDir = dirPath;
}

export interface StoredImageResult {
  filename: string;
  imageUrl: string;
  mimeType: AllowedImageMime;
  buffer: Buffer;
}

export async function saveUploadedImage(
  rawBuffer: Buffer
): Promise<StoredImageResult> {
  const { buffer, mimeType, ext } = sanitizeImageUpload(
    rawBuffer,
    config.maxUploadBytes
  );
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 12)}.${ext}`;

  if (config.nodeEnv === 'test' && testStorageDir) {
    await fs.mkdir(testStorageDir, { recursive: true });
    await fs.writeFile(path.join(testStorageDir, filename), buffer);
    return {
      filename,
      imageUrl: `/api/uploads/${filename}`,
      mimeType,
      buffer,
    };
  }

  const fbAdmin = getFirebaseAdmin();
  const bucket = fbAdmin.storage().bucket(config.firebase.storageBucket);
  const file = bucket.file(`uploads/${filename}`);
  await file.save(buffer, {
    contentType: mimeType,
    resumable: false,
    metadata: {
      cacheControl: 'public, max-age=31536000',
    },
  });

  return {
    filename,
    imageUrl: `/api/uploads/${filename}`,
    mimeType,
    buffer,
  };
}

export async function readStoredImage(
  imageUrlOrFilename: string
): Promise<{ buffer: Buffer; mimeType: AllowedImageMime } | null> {
  const filename = imageUrlOrFilename.startsWith('/api/uploads/')
    ? imageUrlOrFilename.slice('/api/uploads/'.length)
    : path.basename(imageUrlOrFilename);

  if (!SAFE_FILENAME_REGEX.test(filename)) {
    return null;
  }

  if (config.nodeEnv === 'test' && testStorageDir) {
    try {
      const localPath = path.join(testStorageDir, filename);
      const resolved = path.resolve(localPath);
      if (!resolved.startsWith(path.resolve(testStorageDir))) {
        return null;
      }
      const buffer = await fs.readFile(resolved);
      const mimeType = detectImageMimeType(buffer);
      if (!mimeType) return null;
      return { buffer, mimeType };
    } catch {
      return null;
    }
  }

  const fbAdmin = getFirebaseAdmin();
  try {
    const bucket = fbAdmin.storage().bucket(config.firebase.storageBucket);
    const file = bucket.file(`uploads/${filename}`);
    const [exists] = await file.exists();
    if (!exists) return null;
    const [buffer] = await file.download();
    const mimeType = detectImageMimeType(buffer) || 'image/jpeg';
    return { buffer, mimeType };
  } catch {
    return null;
  }
}

export function isValidUploadFilename(filename: string): boolean {
  return SAFE_FILENAME_REGEX.test(filename);
}
