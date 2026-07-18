import type { CaptureRecord, OperationalState } from "./types";

const DB_NAME = "onevenue-local";
const DB_VERSION = 2;
const CAPTURES = "captures";
const SETTINGS = "settings";
export const MAX_CAPTURE_BYTES = 100 * 1024 * 1024;
export const MAX_CAPTURE_ITEM_BYTES = 10 * 1024 * 1024;
const STATE_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(CAPTURES)) {
        const captures = database.createObjectStore(CAPTURES, { keyPath: "id" });
        captures.createIndex("createdAt", "createdAt");
      }
      if (!database.objectStoreNames.contains(SETTINGS)) {
        database.createObjectStore(SETTINGS, { keyPath: "key" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listCaptures(): Promise<CaptureRecord[]> {
  return (await getCaptureSummary()).records;
}

export async function getCaptureSummary(): Promise<{
  records: CaptureRecord[];
  usage: number;
}> {
  const database = await openDatabase();
  const transaction = database.transaction(CAPTURES, "readonly");
  const records = await requestValue(
    transaction.objectStore(CAPTURES).getAll() as IDBRequest<CaptureRecord[]>,
  );
  database.close();
  records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    records,
    usage: records.reduce((total, record) => total + record.size, 0),
  };
}

export async function captureUsage(): Promise<number> {
  return (await getCaptureSummary()).usage;
}

export async function saveCapture(record: CaptureRecord): Promise<void> {
  if (record.size > MAX_CAPTURE_ITEM_BYTES) {
    throw new Error("This capture exceeds the 10 MB per-item limit.");
  }
  const usage = await captureUsage();
  if (usage + record.size > MAX_CAPTURE_BYTES) {
    throw new Error(
      "The 100 MB local media limit would be exceeded. Delete an older capture first.",
    );
  }
  const database = await openDatabase();
  const transaction = database.transaction(CAPTURES, "readwrite");
  await requestValue(transaction.objectStore(CAPTURES).put(record));
  database.close();
}

export async function deleteCapture(id: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(CAPTURES, "readwrite");
  await requestValue(transaction.objectStore(CAPTURES).delete(id));
  database.close();
}

export async function clearCaptures(): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(CAPTURES, "readwrite");
  await requestValue(transaction.objectStore(CAPTURES).clear());
  database.close();
}

export async function saveOperationalState(
  state: OperationalState,
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(SETTINGS, "readwrite");
  await requestValue(
    transaction.objectStore(SETTINGS).put({
      key: "operational-state",
      version: STATE_VERSION,
      value: state,
      updatedAt: new Date().toISOString(),
    }),
  );
  database.close();
}

export async function loadOperationalState(): Promise<OperationalState | null> {
  const database = await openDatabase();
  const transaction = database.transaction(SETTINGS, "readonly");
  const result = await requestValue(
    transaction.objectStore(SETTINGS).get("operational-state"),
  );
  database.close();
  if (!result || result.version !== STATE_VERSION) return null;
  return result.value ?? null;
}

export async function clearOperationalState(): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(SETTINGS, "readwrite");
  await requestValue(
    transaction.objectStore(SETTINGS).delete("operational-state"),
  );
  database.close();
}
