import { useEffect, useState } from 'react';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';

const DB_NAME = 'cupboard_crumb_media_v1';
const STORE_NAME = 'photos';
const DB_VERSION = 1;

const memoryCache = new Map<string, string>();
const listeners = new Map<string, Set<() => void>>();

function notifyKey(key: string) {
  const subs = listeners.get(key);
  if (subs) {
    subs.forEach((cb) => cb());
  }
}

function openMediaDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function isUploadedPhotoKey(photoKey: string): boolean {
  return Boolean(photoKey && photoKey.startsWith('upload_'));
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a JPG, PNG, or WebP image file.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('That image is over 12 MB. Please choose a smaller photo.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not load that image.'));
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function saveUploadedPhoto(dataUrl: string): Promise<string> {
  const rand = Math.random().toString(36).slice(2, 9);
  const key = `upload_${Date.now().toString(36)}_${rand}`;
  memoryCache.set(key, dataUrl);

  const db = await openMediaDB();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  } else {
    try {
      localStorage.setItem(`cc_img_${key}`, dataUrl);
    } catch {
      // Ignore quota fallback error
    }
  }

  notifyKey(key);
  return key;
}

export async function getUploadedPhoto(key: string): Promise<string | null> {
  if (!isUploadedPhotoKey(key)) return null;
  if (memoryCache.has(key)) return memoryCache.get(key) || null;

  const db = await openMediaDB();
  if (db) {
    const val = await new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val) {
      memoryCache.set(key, val);
      return val;
    }
  }

  try {
    const fallback = localStorage.getItem(`cc_img_${key}`);
    if (fallback) {
      memoryCache.set(key, fallback);
      return fallback;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export async function deleteUploadedPhoto(key: string): Promise<void> {
  if (!isUploadedPhotoKey(key)) return;
  memoryCache.delete(key);
  const db = await openMediaDB();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.removeItem(`cc_img_${key}`);
  } catch {
    // Ignore
  }
  notifyKey(key);
}

export function useUploadedPhoto(photoKey: string): string | null {
  const isUpload = isUploadedPhotoKey(photoKey);
  const [src, setSrc] = useState<string | null>(() =>
    isUpload ? memoryCache.get(photoKey) ?? null : null
  );

  useEffect(() => {
    if (!isUpload) {
      setSrc(null);
      return;
    }

    let cancelled = false;
    const load = () => {
      getUploadedPhoto(photoKey).then((val) => {
        if (!cancelled) setSrc(val);
      });
    };
    load();

    let set = listeners.get(photoKey);
    if (!set) {
      set = new Set();
      listeners.set(photoKey, set);
    }
    set.add(load);
    return () => {
      cancelled = true;
      set?.delete(load);
    };
  }, [photoKey, isUpload]);

  return src;
}

export function isFirebaseStorageUrl(url: string): boolean {
  return Boolean(
    url &&
      /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/[^/]+\/o\//.test(url)
  );
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadRecipeImageToCloud(
  uid: string,
  dataUrl: string
): Promise<string> {
  const rand = Math.random().toString(36).slice(2, 9);
  const fileName = `recipe_${Date.now().toString(36)}_${rand}.jpg`;
  const storageRef = ref(storage, `users/${uid}/recipes/${fileName}`);
  const blob = dataUrlToBlob(dataUrl);
  await uploadBytes(storageRef, blob, {
    contentType: 'image/jpeg',
    cacheControl: 'public, max-age=31536000',
  });
  return getDownloadURL(storageRef);
}

export async function deleteCloudRecipeImage(photoUrl: string, uid?: string): Promise<void> {
  if (!isFirebaseStorageUrl(photoUrl)) return;
  try {
    const parsed = new URL(photoUrl);
    const match = parsed.pathname.match(/\/o\/(.+)$/);
    if (!match) return;
    const objectPath = decodeURIComponent(match[1]);
    if (uid && !objectPath.startsWith(`users/${uid}/recipes/`)) return;
    await deleteObject(ref(storage, objectPath));
  } catch {
    // Non-blocking cleanup (object may already be deleted or Storage rules unavailable)
  }
}
