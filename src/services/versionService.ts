import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { CanvasElement, ProjectVersion } from '../types';
import { generateProjectThumbnail } from './recentProjectsService';
import { getMyCollaboratorId, getMyCollaboratorName, getMyCollaboratorColor } from './collaborationService';

const LOCAL_VERSIONS_KEY = 'cizim_project_versions_cache';

// Load versions from localStorage cache
function getLocalVersions(projectId: string): ProjectVersion[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_VERSIONS_KEY}_${projectId}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to load local versions:', err);
  }
  return [];
}

// Save versions to localStorage cache
function saveLocalVersions(projectId: string, versions: ProjectVersion[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_VERSIONS_KEY}_${projectId}`, JSON.stringify(versions));
  } catch (err) {
    console.warn('Failed to save local versions cache:', err);
  }
}

/**
 * Creates a new version snapshot for a project
 */
export async function createVersionSnapshot(
  projectId: string,
  name: string,
  elements: CanvasElement[],
  isManualSnapshot = true,
  description = ''
): Promise<ProjectVersion> {
  const versionId = `ver_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = Date.now();

  // Generate a preview thumbnail
  let thumbnail = '';
  try {
    thumbnail = await generateProjectThumbnail(elements, 320, 200);
  } catch (e) {
    console.warn('Thumbnail generation failed:', e);
  }

  // Determine sequential version number
  const existing = await getProjectVersions(projectId);
  const nextVersionNumber = existing.length > 0 ? Math.max(...existing.map((v) => v.versionNumber)) + 1 : 1;

  const version: ProjectVersion = {
    id: versionId,
    projectId,
    versionNumber: nextVersionNumber,
    name: name.trim() || `Sürüm v${nextVersionNumber}`,
    description: description.trim(),
    createdAt: now,
    createdBy: {
      id: getMyCollaboratorId(),
      name: getMyCollaboratorName() || 'Kullanıcı',
      color: getMyCollaboratorColor() || '#6366f1',
    },
    elementCount: elements.length,
    thumbnail,
    elements: JSON.parse(JSON.stringify(elements)),
    isManualSnapshot,
  };

  // Update local cache first
  const updatedLocal = [version, ...existing.filter((v) => v.id !== version.id)];
  saveLocalVersions(projectId, updatedLocal);

  // Sync to Firestore
  try {
    const docRef = doc(db, 'project_versions', versionId);
    await setDoc(docRef, {
      ...version,
      firestoreCreatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Firestore version save error (local saved):', err);
  }

  return version;
}

/**
 * Fetch all versions for a project
 */
export async function getProjectVersions(projectId: string): Promise<ProjectVersion[]> {
  const localList = getLocalVersions(projectId);

  try {
    const q = query(
      collection(db, 'project_versions'),
      where('projectId', '==', projectId),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const remoteList: ProjectVersion[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ProjectVersion;
        remoteList.push({
          ...data,
          id: docSnap.id,
        });
      });

      // Merge remote with local in case any offline snapshot exists
      const mergedMap = new Map<string, ProjectVersion>();
      for (const item of remoteList) {
        mergedMap.set(item.id, item);
      }
      for (const item of localList) {
        if (!mergedMap.has(item.id)) {
          mergedMap.set(item.id, item);
        }
      }
      const merged = Array.from(mergedMap.values()).sort((a, b) => b.createdAt - a.createdAt);
      saveLocalVersions(projectId, merged);
      return merged;
    }
  } catch (err) {
    console.warn('Firestore query failed, using local versions:', err);
  }

  return localList.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Deletes a version snapshot
 */
export async function deleteVersionSnapshot(
  versionId: string,
  projectId: string
): Promise<void> {
  // Update local cache
  const localList = getLocalVersions(projectId);
  const filtered = localList.filter((v) => v.id !== versionId);
  saveLocalVersions(projectId, filtered);

  // Delete from Firestore
  try {
    const docRef = doc(db, 'project_versions', versionId);
    await deleteDoc(docRef);
  } catch (err) {
    console.warn('Firestore version delete error:', err);
  }
}
