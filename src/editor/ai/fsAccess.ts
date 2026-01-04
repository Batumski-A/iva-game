// Frontend-only file writes via the browser File System Access API.
// This is user-initiated and user-confirmed by the browser permission flow.

export type AssetsRootKind = 'assets'

const DB_NAME = 'iva_ai_lab'
const STORE = 'kv'
const KEY_ASSETS_DIR = 'assetsDir'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb()
  return await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const req = store.get(key)
    req.onsuccess = () => resolve((req.result as T) ?? null)
    req.onerror = () => reject(req.error)
  })
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const req = store.put(value, key)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export function isFsAccessSupported(): boolean {
  return typeof (window as any).showDirectoryPicker === 'function'
}

async function verifyPermission(
  handle: FileSystemHandle,
  mode: 'read' | 'readwrite',
): Promise<boolean> {
  const opts = { mode } as any
  // @ts-expect-error - TS lib typing varies by version
  const q = await handle.queryPermission(opts)
  if (q === 'granted') return true
  // @ts-expect-error - TS lib typing varies by version
  const r = await handle.requestPermission(opts)
  return r === 'granted'
}

export async function getStoredAssetsDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  if (!isFsAccessSupported()) return null
  try {
    const h = await idbGet<FileSystemDirectoryHandle>(KEY_ASSETS_DIR)
    return h ?? null
  } catch {
    return null
  }
}

export async function storeAssetsDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  if (!isFsAccessSupported()) return
  try {
    await idbSet(KEY_ASSETS_DIR, handle)
  } catch {
    // ignore persistence errors
  }
}

export async function pickAssetsDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  if (!isFsAccessSupported()) return null
  // Must be called from a user gesture.
  const handle = await (window as any).showDirectoryPicker()
  return handle as FileSystemDirectoryHandle
}

export async function getWritableAssetsDirectoryHandleOrNull(): Promise<FileSystemDirectoryHandle | null> {
  const stored = await getStoredAssetsDirectoryHandle()
  if (stored && (await verifyPermission(stored, 'readwrite'))) return stored
  return null
}

async function getOrCreateDir(root: FileSystemDirectoryHandle, parts: string[]): Promise<FileSystemDirectoryHandle> {
  let dir = root
  for (const p of parts) {
    dir = await dir.getDirectoryHandle(p, { create: true })
  }
  return dir
}

async function tryReadExistingFile(dir: FileSystemDirectoryHandle, name: string): Promise<File | null> {
  try {
    const fh = await dir.getFileHandle(name, { create: false })
    return await fh.getFile()
  } catch {
    return null
  }
}

async function writeFile(dir: FileSystemDirectoryHandle, name: string, blob: Blob): Promise<void> {
  const fh = await dir.getFileHandle(name, { create: true })
  const w = await fh.createWritable()
  await w.write(blob)
  await w.close()
}

export async function writeAssetFileWithBackup(opts: {
  assetsDir: FileSystemDirectoryHandle
  subdirs: string[] // e.g. ['tiles','spike_basic']
  filename: string // e.g. 'idle.png'
  blob: Blob
  backupSuffix?: string // optional extra token
}): Promise<{ wroteBackup: boolean; backupName?: string }> {
  const dir = await getOrCreateDir(opts.assetsDir, opts.subdirs)
  const existing = await tryReadExistingFile(dir, opts.filename)
  let wroteBackup = false
  let backupName: string | undefined

  if (existing) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-')
    const dot = opts.filename.lastIndexOf('.')
    const base = dot >= 0 ? opts.filename.slice(0, dot) : opts.filename
    const ext = dot >= 0 ? opts.filename.slice(dot) : ''
    backupName = `${base}.bak.${ts}${opts.backupSuffix ? `.${opts.backupSuffix}` : ''}${ext}`
    await writeFile(dir, backupName, existing)
    wroteBackup = true
  }

  await writeFile(dir, opts.filename, opts.blob)
  return { wroteBackup, backupName }
}


