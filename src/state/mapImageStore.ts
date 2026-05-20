import { REGION_OPTIONS, type Region } from "../domain/model";

export type MapImageBlobs = Record<Region, Blob | null>;

export type PlannerMapImageStore = {
  loadAll: () => Promise<MapImageBlobs>;
  save: (region: Region, blob: Blob) => Promise<void>;
  remove: (region: Region) => Promise<void>;
};

const DB_NAME = "anno-planner-map-images";
const DB_VERSION = 1;
const STORE_NAME = "map-images";

type StoredMapImage = {
  region: Region;
  blob: Blob;
};

function emptyMapImageBlobs(): MapImageBlobs {
  return { Latium: null, Albion: null };
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB transaction failed"));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB transaction was aborted"));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error("IndexedDB is not available"));
  }

  return new Promise((resolve, reject) => {
    const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "region" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open IndexedDB"));
  });
}

export const indexedDbMapImageStore: PlannerMapImageStore = {
  async loadAll() {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const rows = await requestToPromise<StoredMapImage[]>(transaction.objectStore(STORE_NAME).getAll());
      await transactionDone(transaction);

      return rows.reduce<MapImageBlobs>((images, row) => {
        if (REGION_OPTIONS.includes(row.region)) {
          images[row.region] = row.blob;
        }
        return images;
      }, emptyMapImageBlobs());
    } finally {
      db.close();
    }
  },

  async save(region, blob) {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({ region, blob } satisfies StoredMapImage);
      await transactionDone(transaction);
    } finally {
      db.close();
    }
  },

  async remove(region) {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(region);
      await transactionDone(transaction);
    } finally {
      db.close();
    }
  },
};
