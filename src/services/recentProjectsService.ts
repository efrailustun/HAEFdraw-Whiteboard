import { CanvasElement } from '../types';
import rough from 'roughjs/bundled/rough.esm';
import { renderElement } from '../utils/renderElement';
import { getElementBoundingBox } from '../utils/mathUtils';

export interface RecentProject {
  id: string;
  title: string;
  updatedAt: number;
  savedLocation: string;
  storageType?: 'file' | 'local' | 'synced';
  thumbnail?: string;
  elements: CanvasElement[];
  elementCount: number;
  fileSize?: string;
}

const DB_NAME = 'cizim_recent_projects_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects';
const STORAGE_KEY = 'cizim_recent_projects_cache';
const INITIALIZED_KEY = 'cizim_recent_projects_initialized';

let memoryProjectsCache: RecentProject[] | null = null;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/**
 * Generate a visual thumbnail from canvas elements onto a dark preview background
 */
export async function generateProjectThumbnail(
  elements: CanvasElement[],
  width = 240,
  height = 160
): Promise<string> {
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Dark background matching user screenshot
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, width, height);

  // Subtle grid or background texture
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 0.5;
  for (let x = 15; x < width; x += 15) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 15; y < height; y += 15) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  if (!elements || elements.length === 0) {
    // Blank canvas watermark
    ctx.fillStyle = '#3f3f46';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Empty Canvas', width / 2, height / 2 + 4);
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  // Calculate bounding box
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const bbox = getElementBoundingBox(el);
    minX = Math.min(minX, bbox.minX);
    minY = Math.min(minY, bbox.minY);
    maxX = Math.max(maxX, bbox.maxX);
    maxY = Math.max(maxY, bbox.maxY);
  }

  const bboxW = Math.max(20, maxX - minX);
  const bboxH = Math.max(20, maxY - minY);
  const padding = 20;
  const availW = width - padding * 2;
  const availH = height - padding * 2;
  const scale = Math.min(availW / bboxW, availH / bboxH, 1.2);

  const drawCenterX = minX + bboxW / 2;
  const drawCenterY = minY + bboxH / 2;

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.translate(-drawCenterX, -drawCenterY);

  const rc = rough.canvas(canvas);

  for (const el of elements) {
    try {
      renderElement(rc, ctx, el, '#18181b');
    } catch {
      // Fallback simple draw
      ctx.strokeStyle = el.strokeColor || '#818cf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(el.x, el.y, el.width || 40, el.height || 40);
    }
  }

  ctx.restore();
  return canvas.toDataURL('image/jpeg', 0.85);
}

/**
 * Format relative time (e.g., "25 seconds ago", "1 day ago")
 */
export function formatRelativeTime(timestamp: number, lang = 'English'): string {
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  const isTr = lang === 'Türkçe';

  if (diffSec < 45) {
    return isTr ? `${diffSec || 1} saniye önce` : `${diffSec || 1} seconds ago`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return isTr ? `${diffMin} dakika önce` : `${diffMin} minute${diffMin > 1 ? 's' : ''} ago`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return isTr ? `${diffHours} saat önce` : `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return isTr ? `${diffDays} gün önce` : `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) {
    return isTr ? `${diffMonths} ay önce` : `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
  }
  return isTr ? `${diffDays} gün önce` : `${diffDays} days ago`;
}

/**
 * Initial sample seed projects matching user screenshot
 */
function createDefaultSeedProjects(): RecentProject[] {
  const now = Date.now();
  return [
    {
      id: 'proj-newscene-01',
      title: 'NewScene',
      updatedAt: now - 25 * 1000, // 25 seconds ago
      savedLocation: 'C:\\Projeler\\Whiteboard\\NewScene.json',
      storageType: 'file',
      elementCount: 6,
      fileSize: '14.2 KB',
      elements: [
        {
          id: 'ns-rect-1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 220,
          height: 140,
          strokeColor: '#3b82f6',
          backgroundColor: '#1e3a8a',
          strokeWidth: 2,
          roughness: 1,
          seed: 12345,
          fillStyle: 'solid',
        },
        {
          id: 'ns-text-1',
          type: 'text',
          x: 120,
          y: 150,
          width: 180,
          height: 40,
          strokeColor: '#ffffff',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: 12346,
          text: 'Project Overview',
          fontSize: 20,
          fontFamily: 'Virgil',
        },
      ],
    },
    {
      id: 'proj-oyak-sensor-02',
      title: 'OYAK_SENSOR_01',
      updatedAt: now - 86400 * 1000, // 1 day ago
      savedLocation: 'C:\\Projeler\\Sensors\\OYAK_SENSOR_01.json',
      storageType: 'file',
      elementCount: 18,
      fileSize: '38.5 KB',
      elements: [
        {
          id: 'oyak-rect-1',
          type: 'rectangle',
          x: 80,
          y: 80,
          width: 280,
          height: 160,
          strokeColor: '#10b981',
          backgroundColor: '#064e3b',
          strokeWidth: 2,
          roughness: 1.2,
          seed: 54321,
          fillStyle: 'hachure',
        },
        {
          id: 'oyak-text-1',
          type: 'text',
          x: 110,
          y: 140,
          width: 200,
          height: 36,
          strokeColor: '#34d399',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: 54322,
          text: 'Sensor Topology',
          fontSize: 22,
          fontFamily: 'Virgil',
        },
      ],
    },
    {
      id: 'proj-ue5-flow-03',
      title: 'UE5_Start_Flow',
      updatedAt: now - 86400 * 1000 * 1.2, // 1 day ago
      savedLocation: 'D:\\UnrealProjects\\Architecture\\UE5_Start_Flow.json',
      storageType: 'file',
      elementCount: 24,
      fileSize: '52.1 KB',
      elements: [
        {
          id: 'ue5-diamond-1',
          type: 'diamond',
          x: 120,
          y: 90,
          width: 200,
          height: 140,
          strokeColor: '#f59e0b',
          backgroundColor: '#78350f',
          strokeWidth: 2,
          roughness: 1,
          seed: 98765,
          fillStyle: 'cross-hatch',
        },
        {
          id: 'ue5-text-1',
          type: 'text',
          x: 145,
          y: 145,
          width: 150,
          height: 30,
          strokeColor: '#fde68a',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: 98766,
          text: 'Game Mode Init',
          fontSize: 18,
          fontFamily: 'Virgil',
        },
      ],
    },
    {
      id: 'proj-esp-brosur-04',
      title: 'ESP_BROSUR',
      updatedAt: now - 205 * 86400 * 1000, // 205 days ago
      savedLocation: 'D:\\Design\\Electronics\\ESP_BROSUR.json',
      storageType: 'file',
      elementCount: 42,
      fileSize: '89.4 KB',
      elements: [
        {
          id: 'esp-rect-1',
          type: 'rectangle',
          x: 60,
          y: 60,
          width: 320,
          height: 200,
          strokeColor: '#8b5cf6',
          backgroundColor: '#4c1d95',
          strokeWidth: 2,
          roughness: 1,
          seed: 34567,
          fillStyle: 'solid',
        },
        {
          id: 'esp-text-1',
          type: 'text',
          x: 90,
          y: 130,
          width: 240,
          height: 40,
          strokeColor: '#c4b5fd',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: 34568,
          text: 'ESP32 IoT Brochure',
          fontSize: 22,
          fontFamily: 'Virgil',
        },
      ],
    },
    {
      id: 'proj-esp-brosur-05',
      title: 'ESP_BROSUR_v2',
      updatedAt: now - 87 * 86400 * 1000, // 87 days ago
      savedLocation: 'D:\\Design\\Electronics\\ESP_BROSUR_v2.json',
      storageType: 'file',
      elementCount: 31,
      fileSize: '64.8 KB',
      elements: [
        {
          id: 'esp2-rect-1',
          type: 'rectangle',
          x: 70,
          y: 70,
          width: 300,
          height: 180,
          strokeColor: '#ec4899',
          backgroundColor: '#831843',
          strokeWidth: 2,
          roughness: 1.1,
          seed: 76543,
          fillStyle: 'hachure',
        },
        {
          id: 'esp2-text-1',
          type: 'text',
          x: 100,
          y: 140,
          width: 220,
          height: 35,
          strokeColor: '#fbcfe8',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: 76544,
          text: 'Pinout & Diagram',
          fontSize: 20,
          fontFamily: 'Virgil',
        },
      ],
    },
  ];
}

/**
 * Retrieve all recent projects ordered by updatedAt desc
 */
export async function getRecentProjects(): Promise<RecentProject[]> {
  if (memoryProjectsCache && memoryProjectsCache.length > 0) {
    return memoryProjectsCache;
  }

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('updatedAt');
    const req = index.getAll();

    const items: RecentProject[] = await new Promise((resolve) => {
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });

    if (items.length > 0) {
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      memoryProjectsCache = items;
      return items;
    }

    // If already initialized in the past and user deleted all items, return empty array
    if (localStorage.getItem(INITIALIZED_KEY) === 'true') {
      memoryProjectsCache = [];
      return [];
    }
  } catch {
    // Check localStorage fallback
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          memoryProjectsCache = parsed;
          return parsed;
        }
      }
    } catch {}

    if (localStorage.getItem(INITIALIZED_KEY) === 'true') {
      memoryProjectsCache = [];
      return [];
    }
  }

  // First time initialization: Seed default projects and generate their thumbnails
  const seeds = createDefaultSeedProjects();
  for (const seed of seeds) {
    seed.thumbnail = await generateProjectThumbnail(seed.elements);
  }

  // Save to IndexedDB
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const seed of seeds) {
      store.put(seed);
    }
  } catch {}

  // Cache to localStorage
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeds));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {}

  memoryProjectsCache = seeds;
  return seeds;
}

/**
 * Save or update a project in Recent Projects
 */
export async function saveRecentProject(
  projectData: {
    id?: string;
    title: string;
    savedLocation?: string;
    elements: CanvasElement[];
    storageType?: 'file' | 'local' | 'synced';
  }
): Promise<RecentProject> {
  const currentList = await getRecentProjects();
  const existingIdx = projectData.id
    ? currentList.findIndex((p) => p.id === projectData.id)
    : currentList.findIndex((p) => p.title.toLowerCase() === projectData.title.toLowerCase());

  const id = existingIdx !== -1 ? currentList[existingIdx].id : projectData.id || `proj-${Date.now()}`;
  const thumbnail = await generateProjectThumbnail(projectData.elements);
  const elementCount = projectData.elements.length;
  const jsonStr = JSON.stringify(projectData.elements);
  const sizeBytes = new Blob([jsonStr]).size;
  const fileSize =
    sizeBytes > 1024 * 1024
      ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;

  const finalProject: RecentProject = {
    id,
    title: projectData.title.trim() || 'Untitled Scene',
    updatedAt: Date.now(),
    savedLocation:
      projectData.savedLocation ||
      (existingIdx !== -1 ? currentList[existingIdx].savedLocation : 'C:\\Projeler\\Çizimler\\' + projectData.title + '.json'),
    storageType: projectData.storageType || 'file',
    thumbnail,
    elements: projectData.elements,
    elementCount,
    fileSize,
  };

  // Update in-memory list
  const nextList = [
    finalProject,
    ...currentList.filter((p) => p.id !== id),
  ].slice(0, 20); // Keep top 20 recent projects

  memoryProjectsCache = nextList;

  // Persist to IndexedDB
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(finalProject);
  } catch {}

  // Persist to localStorage
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
  } catch {}

  // Dispatch custom event for UI updates
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cizim:recent-projects-updated', { detail: { project: finalProject } }));
  }

  return finalProject;
}

/**
 * Rename an existing recent project
 */
export async function renameRecentProject(id: string, newTitle: string): Promise<RecentProject | null> {
  const trimmed = newTitle.trim();
  if (!trimmed) return null;

  const currentList = await getRecentProjects();
  const existing = currentList.find((p) => p.id === id);
  if (!existing) return null;

  // If savedLocation ends with old title and extension, update location filename too
  let updatedLocation = existing.savedLocation;
  if (updatedLocation) {
    const extMatch = updatedLocation.match(/(\.[a-z0-9]+)$/i);
    const ext = extMatch ? extMatch[1] : '.json';
    const lastSlash = Math.max(updatedLocation.lastIndexOf('\\'), updatedLocation.lastIndexOf('/'));
    if (lastSlash !== -1) {
      const dir = updatedLocation.slice(0, lastSlash + 1);
      updatedLocation = `${dir}${trimmed}${ext}`;
    }
  }

  const updatedProject: RecentProject = {
    ...existing,
    title: trimmed,
    savedLocation: updatedLocation,
    updatedAt: Date.now(),
  };

  const nextList = currentList.map((p) => (p.id === id ? updatedProject : p));
  memoryProjectsCache = nextList;

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(updatedProject);
  } catch {}

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('cizim:recent-projects-updated', { detail: { project: updatedProject } })
    );
  }

  return updatedProject;
}

/**
 * Remove a project from recent projects list
 */
export async function deleteRecentProject(id: string): Promise<void> {
  const currentList = await getRecentProjects();
  const nextList = currentList.filter((p) => p.id !== id);
  memoryProjectsCache = nextList;

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
  } catch {}

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cizim:recent-projects-updated'));
  }
}

/**
 * Restore a recently deleted project
 */
export async function restoreRecentProject(project: RecentProject): Promise<void> {
  const currentList = await getRecentProjects();
  const nextList = [project, ...currentList.filter((p) => p.id !== project.id)];
  memoryProjectsCache = nextList;

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(project);
  } catch {}

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cizim:recent-projects-updated', { detail: { project } }));
  }
}

/**
 * Clear all recent projects
 */
export async function clearAllRecentProjects(): Promise<void> {
  memoryProjectsCache = [];

  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
  } catch {}

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cizim:recent-projects-updated'));
  }
}
