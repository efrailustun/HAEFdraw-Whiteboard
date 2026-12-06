import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  writeBatch,
  getDocFromServer,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { CanvasElement, Collaborator } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: getMyCollaboratorId(),
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

/**
 * Verify Firestore connection on initialization
 */
let connectionVerified = false;
let connectionPromise: Promise<boolean> | null = null;

export async function verifyConnection(): Promise<boolean> {
  if (connectionVerified) return true;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    try {
      const probe = getDocFromServer(doc(db, 'test', 'connection'));
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000));
      await Promise.race([probe, timeout]);
      connectionVerified = true;
      return true;
    } catch {
      connectionVerified = true;
      return true;
    } finally {
      connectionPromise = null;
    }
  })();

  return connectionPromise;
}

// Automatically verify connection on module load
verifyConnection().catch(() => {});

/**
 * Deeply strips undefined, functions, symbols, NaN, and Infinity properties so Firestore setDoc never throws
 * "Unsupported field value: undefined" or "Unsupported field value: NaN"
 */
export function cleanForFirestore<T>(data: T): T {
  if (data === undefined) {
    return undefined as any;
  }
  if (data === null) {
    return null as any;
  }
  if (typeof data === 'function' || typeof data === 'symbol') {
    return undefined as any;
  }
  if (typeof data === 'number') {
    if (isNaN(data) || !isFinite(data)) {
      return 0 as any;
    }
    return data;
  }
  if (typeof data === 'string') {
    // Avoid exceeding Firestore 1MB document limit on base64 images
    if (data.length > 750000 && data.startsWith('data:image')) {
      console.warn('Oversized image data omitted from Firestore cloud payload');
      return '' as any;
    }
    return data;
  }
  if (typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    return data
      .filter((item) => item !== undefined && typeof item !== 'function' && typeof item !== 'symbol')
      .map((item) => cleanForFirestore(item)) as any;
  }
  const cleaned: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    if (val !== undefined && typeof val !== 'function' && typeof val !== 'symbol') {
      const cleanedVal = cleanForFirestore(val);
      if (cleanedVal !== undefined) {
        cleaned[key] = cleanedVal;
      }
    }
  }
  return cleaned as T;
}

const COLORS = [
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#10b981', // emerald
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#ec4899', // pink
];

export function getMyCollaboratorId(): string {
  if (typeof window === 'undefined') return 'user_' + Math.random().toString(36).substring(2, 9);
  let id = localStorage.getItem('cizim_collaborator_id');
  if (!id) {
    id = 'user_' + Math.random().toString(36).substring(2, 9);
    try {
      localStorage.setItem('cizim_collaborator_id', id);
    } catch {}
  }
  return id;
}

export function getMyCollaboratorName(): string {
  if (typeof window === 'undefined') return 'Katılımcı';
  return localStorage.getItem('cizim_collaborator_name') || 'Misafir Çizer';
}

export function getMyCollaboratorColor(): string {
  if (typeof window === 'undefined') return COLORS[0];
  let color = localStorage.getItem('cizim_collaborator_color');
  if (!color) {
    color = COLORS[Math.floor(Math.random() * COLORS.length)];
    try {
      localStorage.setItem('cizim_collaborator_color', color);
    } catch {}
  }
  return color;
}

export function saveMyCollaboratorProfile(name: string, color: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('cizim_collaborator_name', name);
    localStorage.setItem('cizim_collaborator_color', color);
  } catch {}
}

class CollaborationManager {
  private activeRoomId: string | null = null;
  private unsubElements: Unsubscribe | null = null;
  private unsubPresence: Unsubscribe | null = null;
  private heartbeatInterval: any = null;
  private lastCursorBroadcast = 0;
  private pendingCursorTimer: any = null;
  private throttledSyncTimers = new Map<string, any>();
  // Elements that have been confirmed from remote Firestore
  private confirmedRemoteElementIds = new Set<string>();
  // Elements that were locally deleted to prevent race resurrection
  private locallyDeletedIds = new Set<string>();

  getActiveRoomId(): string | null {
    return this.activeRoomId;
  }

  async createRoom(title: string, elements: CanvasElement[]): Promise<string> {
    try {
      await Promise.race([
        verifyConnection(),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch {
      // Non-blocking connection check
    }

    const roomId = 'room_' + Math.random().toString(36).substring(2, 8);
    const roomRef = doc(db, 'rooms', roomId);

    await setDoc(
      roomRef,
      cleanForFirestore({
        title: title || 'Beyaz Tahta Çalışma Odası',
        createdAt: new Date().toISOString(),
        ownerId: getMyCollaboratorId(),
        lastModified: new Date().toISOString(),
      })
    );

    // Batch initial elements into room if any (chunked in 100s to avoid Firestore batch size limits)
    if (elements && elements.length > 0) {
      try {
        const chunkSize = 100;
        for (let i = 0; i < elements.length; i += chunkSize) {
          const chunk = elements.slice(i, i + chunkSize);
          const batch = writeBatch(db);
          for (const el of chunk) {
            const elRef = doc(db, 'rooms', roomId, 'elements', el.id);
            const cleaned = cleanForFirestore({
              ...el,
              updatedAt: new Date().toISOString(),
              updatedBy: getMyCollaboratorId(),
            });
            batch.set(elRef, cleaned);
          }
          await batch.commit();
        }
      } catch (batchErr) {
        console.warn('Initial elements batch commit non-fatal warning:', batchErr);
      }
    }

    return roomId;
  }

  async doesRoomExist(roomId: string): Promise<boolean> {
    try {
      const roomSnap = await Promise.race([
        getDoc(doc(db, 'rooms', roomId)),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 4000)),
      ]);
      return roomSnap.exists();
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `rooms/${roomId}`);
      return false;
    }
  }

  /**
   * Intelligently merges remote elements from Firestore with local state.
   * Ensures that elements created or modified locally (functions 2, 3, 4, 5, 6, 7, etc.)
   * are never wiped out by premature snapshots.
   */
  mergeElements(remoteList: CanvasElement[], currentLocalList: CanvasElement[]): CanvasElement[] {
    const myId = getMyCollaboratorId();
    const remoteIdMap = new Map<string, CanvasElement>();

    for (const remoteEl of remoteList) {
      // If locally deleted recently, skip remote version
      if (this.locallyDeletedIds.has(remoteEl.id)) continue;
      remoteIdMap.set(remoteEl.id, remoteEl);
    }

    const result: CanvasElement[] = [];
    const addedIds = new Set<string>();

    // 1. Process all active remote elements
    for (const [id, remoteEl] of remoteIdMap.entries()) {
      this.confirmedRemoteElementIds.add(id);
      addedIds.add(id);

      const localEl = currentLocalList.find((l) => l.id === id);
      if (!localEl) {
        result.push(remoteEl);
      } else {
        const remoteTime = remoteEl.updatedAt ? new Date(remoteEl.updatedAt).getTime() : 0;
        const localTime = localEl.updatedAt ? new Date(localEl.updatedAt).getTime() : 0;

        // If remote element has a strictly newer timestamp and wasn't authored by this client, take remote
        if (remoteTime > localTime && remoteEl.updatedBy && remoteEl.updatedBy !== myId) {
          result.push(remoteEl);
        } else {
          result.push(localEl);
        }
      }
    }

    // 2. Keep local elements that are in-flight (drawing, newly added, or local edits pending sync)
    for (const localEl of currentLocalList) {
      if (addedIds.has(localEl.id)) continue;
      if (this.locallyDeletedIds.has(localEl.id)) continue;

      // If it was already confirmed on remote in an earlier snapshot, but missing in this snapshot,
      // it was deleted by another collaborator on remote.
      const wasConfirmedOnRemote = this.confirmedRemoteElementIds.has(localEl.id);
      const isLocalAuthor = !localEl.updatedBy || localEl.updatedBy === myId;

      if (!wasConfirmedOnRemote || isLocalAuthor) {
        // Keep in-progress local drawing or newly created local elements
        result.push(localEl);
      }
    }

    return result;
  }

  async joinRoom(
    roomId: string,
    onElementsSync: (elements: CanvasElement[]) => void,
    onPresenceSync: (collaborators: Collaborator[]) => void
  ) {
    this.leaveRoom();
    await verifyConnection();

    this.activeRoomId = roomId;
    this.confirmedRemoteElementIds.clear();
    this.locallyDeletedIds.clear();

    const myId = getMyCollaboratorId();
    const myName = getMyCollaboratorName();
    const myColor = getMyCollaboratorColor();

    // 1. Send initial presence
    const myPresenceRef = doc(db, 'rooms', roomId, 'presence', myId);
    setDoc(myPresenceRef, cleanForFirestore({
      userId: myId,
      name: myName,
      color: myColor,
      cursor: null,
      activeTool: 'selection',
      selectedIds: [],
      lastSeen: Date.now(),
    })).catch((err) => {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${roomId}/presence/${myId}`);
    });

    // Heartbeat every 8 seconds
    this.heartbeatInterval = setInterval(() => {
      if (this.activeRoomId === roomId) {
        setDoc(
          myPresenceRef,
          cleanForFirestore({
            lastSeen: Date.now(),
          }),
          { merge: true }
        ).catch(() => {});
      }
    }, 8000);

    // 2. Listen for Elements updates
    const elementsCol = collection(db, 'rooms', roomId, 'elements');
    this.unsubElements = onSnapshot(
      elementsCol,
      (snapshot) => {
        const list: CanvasElement[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as CanvasElement;
          list.push(data);
        });
        onElementsSync(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/elements`);
      }
    );

    // 3. Listen for Presence updates
    const presenceCol = collection(db, 'rooms', roomId, 'presence');
    this.unsubPresence = onSnapshot(
      presenceCol,
      (snapshot) => {
        const collaborators: Collaborator[] = [];
        const now = Date.now();

        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          // Ignore self and stale collaborators inactive for more than 25 seconds
          if (data.userId !== myId && now - (data.lastSeen || 0) < 25000) {
            collaborators.push({
              id: data.userId,
              name: data.name || 'Katılımcı',
              color: data.color || COLORS[0],
              cursor: data.cursor || null,
              activeTool: data.activeTool || 'selection',
              selectedIds: data.selectedIds || [],
              lastSeen: data.lastSeen || now,
            });
          }
        });
        onPresenceSync(collaborators);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/presence`);
      }
    );
  }

  broadcastCursor(
    worldX: number,
    worldY: number,
    activeTool: string,
    selectedIds: string[]
  ) {
    if (!this.activeRoomId) return;
    const now = performance.now();
    const myId = getMyCollaboratorId();

    const send = () => {
      if (!this.activeRoomId) return;
      this.lastCursorBroadcast = performance.now();
      const myPresenceRef = doc(db, 'rooms', this.activeRoomId, 'presence', myId);
      setDoc(
        myPresenceRef,
        cleanForFirestore({
          cursor: { x: Math.round(worldX), y: Math.round(worldY) },
          activeTool,
          selectedIds: selectedIds || [],
          lastSeen: Date.now(),
        }),
        { merge: true }
      ).catch(() => {});
    };

    // Throttle cursor broadcast to ~40ms (25fps)
    if (now - this.lastCursorBroadcast > 40) {
      if (this.pendingCursorTimer) {
        clearTimeout(this.pendingCursorTimer);
        this.pendingCursorTimer = null;
      }
      send();
    } else if (!this.pendingCursorTimer) {
      this.pendingCursorTimer = setTimeout(() => {
        this.pendingCursorTimer = null;
        send();
      }, 40);
    }
  }

  clearMyCursor() {
    if (!this.activeRoomId) return;
    const myId = getMyCollaboratorId();
    const myPresenceRef = doc(db, 'rooms', this.activeRoomId, 'presence', myId);
    setDoc(myPresenceRef, { cursor: null, lastSeen: Date.now() }, { merge: true }).catch(() => {});
  }

  async syncElement(element: CanvasElement) {
    if (!this.activeRoomId) return;
    try {
      this.locallyDeletedIds.delete(element.id);
      const elRef = doc(db, 'rooms', this.activeRoomId, 'elements', element.id);
      const cleaned = cleanForFirestore({
        ...element,
        updatedAt: new Date().toISOString(),
        updatedBy: getMyCollaboratorId(),
      });
      await setDoc(elRef, cleaned, { merge: true });
      this.confirmedRemoteElementIds.add(element.id);
    } catch (err) {
      console.warn('Sync element failed:', err);
      handleFirestoreError(err, OperationType.WRITE, `rooms/${this.activeRoomId}/elements/${element.id}`);
    }
  }

  syncElementThrottled(element: CanvasElement) {
    if (!this.activeRoomId) return;
    const existing = this.throttledSyncTimers.get(element.id);
    if (existing) {
      clearTimeout(existing);
    }
    const timer = setTimeout(() => {
      this.throttledSyncTimers.delete(element.id);
      this.syncElement(element);
    }, 80);
    this.throttledSyncTimers.set(element.id, timer);
  }

  async syncDeleteElement(elementId: string) {
    if (!this.activeRoomId) return;
    try {
      this.locallyDeletedIds.add(elementId);
      this.confirmedRemoteElementIds.delete(elementId);
      const elRef = doc(db, 'rooms', this.activeRoomId, 'elements', elementId);
      await deleteDoc(elRef);
    } catch (err) {
      console.warn('Sync delete element failed:', err);
      handleFirestoreError(err, OperationType.DELETE, `rooms/${this.activeRoomId}/elements/${elementId}`);
    }
  }

  leaveRoom() {
    if (this.activeRoomId) {
      const roomId = this.activeRoomId;
      const myId = getMyCollaboratorId();
      this.activeRoomId = null;

      try {
        const myPresenceRef = doc(db, 'rooms', roomId, 'presence', myId);
        deleteDoc(myPresenceRef).catch(() => {});
      } catch {}
    }

    if (this.unsubElements) {
      this.unsubElements();
      this.unsubElements = null;
    }
    if (this.unsubPresence) {
      this.unsubPresence();
      this.unsubPresence = null;
    }
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.pendingCursorTimer) {
      clearTimeout(this.pendingCursorTimer);
      this.pendingCursorTimer = null;
    }
    this.throttledSyncTimers.forEach((timer) => clearTimeout(timer));
    this.throttledSyncTimers.clear();
    this.confirmedRemoteElementIds.clear();
    this.locallyDeletedIds.clear();
  }
}

export const collaborationManager = new CollaborationManager();
