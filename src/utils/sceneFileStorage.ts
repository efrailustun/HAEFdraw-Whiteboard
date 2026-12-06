import { CanvasElement } from '../types';

const DB_NAME = 'cizim_scene_db';
const DB_VERSION = 1;
const STORE_NAME = 'handles';
const HANDLE_KEY = 'last_scene_handle';
const FILENAME_KEY = 'cizim_last_scene_filename';

// In-memory active file handle & filename cache
let memoryFileHandle: FileSystemFileHandle | null = null;
let memoryFileName: string = '';

/**
 * Open IndexedDB instance
 */
function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Persist the handle and filename in memory, localStorage, and IndexedDB
 */
export async function persistActiveHandle(handle: FileSystemFileHandle | null, name?: string): Promise<void> {
  memoryFileHandle = handle;
  if (name) {
    memoryFileName = name;
  } else if (handle?.name) {
    memoryFileName = handle.name;
  }

  if (memoryFileName) {
    try {
      localStorage.setItem(FILENAME_KEY, memoryFileName);
    } catch {}
  }

  if (handle) {
    try {
      const db = await openIndexedDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(handle, HANDLE_KEY);
    } catch {}
  }
}

/**
 * Retrieve the active or last persisted FileSystemFileHandle
 */
export async function getActiveHandle(): Promise<FileSystemFileHandle | null> {
  if (memoryFileHandle) {
    return memoryFileHandle;
  }

  try {
    const db = await openIndexedDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(HANDLE_KEY);
    return await new Promise((resolve) => {
      req.onsuccess = () => {
        if (req.result) {
          memoryFileHandle = req.result as FileSystemFileHandle;
          if (memoryFileHandle?.name) {
            memoryFileName = memoryFileHandle.name;
          }
          resolve(memoryFileHandle);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Retrieve the last remembered file name from memory or localStorage
 */
export function getRememberedFileName(): string {
  if (memoryFileName) return memoryFileName;
  try {
    return localStorage.getItem(FILENAME_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Save scene JSON file using the browser File System Access API
 * Retains location memory via picker `id` and `startIn: fileHandle`.
 */
export async function saveSceneWithLocationMemory(
  elements: CanvasElement[],
  customName?: string
): Promise<{ success: boolean; cancelled?: boolean; fallback?: boolean; fileName?: string; error?: string }> {
  const jsonContent = JSON.stringify(elements, null, 2);
  const rememberedName = getRememberedFileName();
  const defaultSuggested =
    customName ||
    rememberedName ||
    `cizim-sahne-${new Date().toISOString().slice(0, 10)}.json`;

  const finalSuggestedName = defaultSuggested.endsWith('.json')
    ? defaultSuggested
    : `${defaultSuggested}.json`;

  if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
    try {
      const activeHandle = await getActiveHandle();
      const pickerOptions: any = {
        id: 'cizim_scene_file_location', // Native browser folder memory key
        suggestedName: finalSuggestedName,
        types: [
          {
            description: 'Çizim JSON Dosyası (*.json)',
            accept: {
              'application/json': ['.json'],
            },
          },
        ],
      };

      if (activeHandle) {
        pickerOptions.startIn = activeHandle;
      } else {
        pickerOptions.startIn = 'documents';
      }

      const fileHandle: FileSystemFileHandle = await (window as any).showSaveFilePicker(pickerOptions);
      if (fileHandle) {
        const writable = await fileHandle.createWritable();
        await writable.write(jsonContent);
        await writable.close();

        await persistActiveHandle(fileHandle, fileHandle.name);
        return { success: true, fileName: fileHandle.name };
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: false, cancelled: true };
      }
      // If permission or security error in sandbox / iframe, signal fallback
      return { success: false, fallback: true, error: err?.message };
    }
  }

  return { success: false, fallback: true };
}

/**
 * Open scene JSON file using the browser File System Access API
 * Retains location memory via picker `id` and `startIn: fileHandle`.
 */
export async function openSceneWithLocationMemory(): Promise<{
  success: boolean;
  cancelled?: boolean;
  fallback?: boolean;
  elements?: CanvasElement[];
  fileName?: string;
  error?: string;
}> {
  if (typeof window !== 'undefined' && 'showOpenFilePicker' in window) {
    try {
      const activeHandle = await getActiveHandle();
      const pickerOptions: any = {
        id: 'cizim_scene_file_location', // Same picker ID to share the remembered folder!
        types: [
          {
            description: 'Çizim JSON Dosyası (*.json)',
            accept: {
              'application/json': ['.json'],
            },
          },
        ],
        multiple: false,
      };

      if (activeHandle) {
        pickerOptions.startIn = activeHandle;
      } else {
        pickerOptions.startIn = 'documents';
      }

      const handles: FileSystemFileHandle[] = await (window as any).showOpenFilePicker(pickerOptions);
      const fileHandle = handles?.[0];
      if (fileHandle) {
        const file = await fileHandle.getFile();
        const text = await file.text();
        const parsed = JSON.parse(text);

        let elements: CanvasElement[] | null = null;
        if (Array.isArray(parsed)) {
          elements = parsed;
        } else if (parsed && Array.isArray(parsed.elements)) {
          elements = parsed.elements;
        }

        if (!elements) {
          return { success: false, error: 'Dosya içeriğinde geçerli çizim verisi bulunamadı.' };
        }

        await persistActiveHandle(fileHandle, file.name);
        return { success: true, elements, fileName: file.name };
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        return { success: false, cancelled: true };
      }
      return { success: false, fallback: true, error: err?.message };
    }
  }

  return { success: false, fallback: true };
}

/**
 * Standard fallback download for browsers without File System Access API
 */
export function downloadSceneFallback(elements: CanvasElement[], name?: string): string {
  const rememberedName = getRememberedFileName();
  const targetName =
    name ||
    rememberedName ||
    `cizim-sahne-${new Date().toISOString().slice(0, 10)}.json`;
  const fileName = targetName.endsWith('.json') ? targetName : `${targetName}.json`;

  const jsonContent = JSON.stringify(elements, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = fileName;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  memoryFileName = fileName;
  try {
    localStorage.setItem(FILENAME_KEY, fileName);
  } catch {}

  return fileName;
}
