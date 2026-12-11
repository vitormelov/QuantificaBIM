/**
 * Images of the bases (PDF pages / pictures) live in the browser's IndexedDB, not in the
 * project document: they are megabytes, and the document must stay small to save quickly.
 */
const DB = 'quantifica-underlays'
const STORE = 'images'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const cache = new Map<string, string>()

export async function saveUnderlayImage(key: string, blob: Blob): Promise<void> {
  const db = await open()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(blob, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  cache.set(key, URL.createObjectURL(blob))
}

/** Object URL of the stored image, or null when it is not on this device. */
export async function loadUnderlayImage(key: string): Promise<string | null> {
  const hit = cache.get(key)
  if (hit) return hit
  const db = await open()
  const blob = await new Promise<Blob | undefined>((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key)
    req.onsuccess = () => resolve(req.result as Blob | undefined)
    req.onerror = () => reject(req.error)
  })
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  cache.set(key, url)
  return url
}

export async function deleteUnderlayImage(key: string): Promise<void> {
  const db = await open()
  db.transaction(STORE, 'readwrite').objectStore(STORE).delete(key)
  cache.delete(key)
}
