// A short-lived, one-use local handoff. Only the selected file is stored, never uploaded.
const DB = "busybee-file-handoff";
const STORE = "files";
const TTL = 5 * 60_000;
interface Entry {
  file: File;
  target: string;
  expires: number;
}
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function transaction<T>(
  db: IDBDatabase,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
export async function clearExpiredHandoffs() {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          if ((cursor.value as Entry).expires < Date.now()) cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export async function navigateWithFile(file: File, href: string) {
  const target = new URL(href, location.href);
  if (target.origin !== location.origin)
    throw new Error("Choose a Busy Bee tool.");
  await clearExpiredHandoffs();
  const db = await openDb();
  const token = crypto.randomUUID();
  try {
    await transaction(db, (store) =>
      store.put(
        {
          file,
          target: target.pathname.replace(/\/+$/, ""),
          expires: Date.now() + TTL,
        } satisfies Entry,
        token,
      ),
    );
  } finally {
    db.close();
  }
  target.searchParams.set("file", token);
  location.assign(target.href);
}
export async function takeIncomingFile(): Promise<File | null> {
  const url = new URL(location.href);
  const token = url.searchParams.get("file");
  if (!token) return null;
  url.searchParams.delete("file");
  history.replaceState(null, "", url);
  const db = await openDb();
  try {
    const entry = (await transaction(db, (store) => store.get(token))) as
      Entry | undefined;
    await transaction(db, (store) => store.delete(token));
    if (
      !entry ||
      entry.expires < Date.now() ||
      entry.target !== location.pathname.replace(/\/+$/, "")
    )
      throw new Error("The selected file has expired. Please choose it again.");
    return entry.file;
  } finally {
    db.close();
  }
}
