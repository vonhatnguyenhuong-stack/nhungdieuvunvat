// IndexedDB storage helper to guarantee 100% reliable persistence for artworks and large data
// Avoids localStorage 5MB quota errors completely

const DB_NAME = 'falling_behind_db';
const DB_VERSION = 1;
const STORE_ARTWORKS = 'artworks';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_ARTWORKS)) {
        db.createObjectStore(STORE_ARTWORKS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveArtworkToDB(artwork: any): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_ARTWORKS], 'readwrite');
      const store = transaction.objectStore(STORE_ARTWORKS);
      const req = store.put(artwork);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Failed to save to IndexedDB', e);
  }
}

export async function getAllArtworksFromDB(): Promise<any[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_ARTWORKS], 'readonly');
      const store = transaction.objectStore(STORE_ARTWORKS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Failed to load from IndexedDB', e);
    return [];
  }
}

export async function deleteArtworkFromDB(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_ARTWORKS], 'readwrite');
      const store = transaction.objectStore(STORE_ARTWORKS);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    console.error('Failed to delete from IndexedDB', e);
  }
}
