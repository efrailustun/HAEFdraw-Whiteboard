import React, { useState, useEffect, useRef } from 'react';
import {
  History,
  X,
  Plus,
  RotateCcw,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Calendar,
  Layers,
  Sparkles,
  Check,
  AlertCircle,
  Clock,
  Tag,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { ProjectVersion } from '../types';
import {
  getProjectVersions,
  createVersionSnapshot,
  deleteVersionSnapshot,
} from '../services/versionService';
import { saveRecentProject, formatRelativeTime } from '../services/recentProjectsService';

export const VersionHistoryDrawer: React.FC = () => {
  const isVersionHistoryOpen = useStore((s) => s.isVersionHistoryOpen);
  const setIsVersionHistoryOpen = useStore((s) => s.setIsVersionHistoryOpen);
  const elements = useStore((s) => s.elements);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const currentSceneTitle = useStore((s) => s.currentSceneTitle);
  const currentSceneLocation = useStore((s) => s.currentSceneLocation);
  const previewVersion = useStore((s) => s.previewVersion);
  const setPreviewVersion = useStore((s) => s.setPreviewVersion);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [newVersionName, setNewVersionName] = useState('');
  const [newVersionDesc, setNewVersionDesc] = useState('');
  const [isCreatingSnapshot, setIsCreatingSnapshot] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [copiedVersionId, setCopiedVersionId] = useState<string | null>(null);
  const [restoredVersionId, setRestoredVersionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Derive project ID consistently from currentSceneTitle
  const projectId = (currentSceneTitle || 'DefaultScene')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');

  // Load versions whenever drawer opens or currentSceneTitle changes
  useEffect(() => {
    if (isVersionHistoryOpen) {
      loadVersions();
    }
  }, [isVersionHistoryOpen, projectId]);

  const loadVersions = async () => {
    setLoading(true);
    try {
      const list = await getProjectVersions(projectId);
      setVersions(list);
    } catch (err) {
      console.error('Failed to load project versions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSnapshot = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (elements.length === 0) {
      return;
    }
    const name = newVersionName.trim() || `${currentSceneTitle} - Kontrol Noktası`;
    setLoading(true);
    try {
      const created = await createVersionSnapshot(
        projectId,
        name,
        elements,
        true,
        newVersionDesc.trim()
      );
      setVersions((prev) => [created, ...prev.filter((v) => v.id !== created.id)]);
      setNewVersionName('');
      setNewVersionDesc('');
      setIsCreatingSnapshot(false);
    } catch (err) {
      console.error('Snapshot creation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreVersion = async (version: ProjectVersion) => {
    // Before restoring, save an automatic safety checkpoint of current canvas if not empty
    if (elements.length > 0) {
      try {
        await createVersionSnapshot(
          projectId,
          `Otomatik Yedek (Geri Yükleme Öncesi)`,
          elements,
          false,
          `Sürüm v${version.versionNumber} (${version.name}) yüklenmeden önceki tuval hali.`
        );
      } catch (e) {
        console.warn('Auto safety snapshot failed:', e);
      }
    }

    // Restore elements to canvas and store
    setPreviewVersion(null);
    setElements(JSON.parse(JSON.stringify(version.elements)));
    commitToHistory(version.elements);

    // Save to recent projects
    try {
      saveRecentProject({
        id: projectId,
        title: currentSceneTitle,
        savedLocation: currentSceneLocation,
        elements: version.elements,
      });
    } catch {}

    setRestoredVersionId(version.id);
    setTimeout(() => setRestoredVersionId(null), 3000);
    loadVersions();
  };

  const handleForkVersion = (version: ProjectVersion) => {
    const forkTitle = `${currentSceneTitle} (v${version.versionNumber} Kopyası)`;
    const newProjectId = `proj_${Date.now()}`;
    saveRecentProject({
      id: newProjectId,
      title: forkTitle,
      savedLocation: `C:\\Projeler\\Whiteboard\\${forkTitle}.json`,
      elements: version.elements,
    });
    setCopiedVersionId(version.id);
    setTimeout(() => setCopiedVersionId(null), 2500);
  };

  const handleDeleteVersion = async (versionId: string) => {
    await deleteVersionSnapshot(versionId, projectId);
    setVersions((prev) => prev.filter((v) => v.id !== versionId));
    if (previewVersion?.id === versionId) {
      setPreviewVersion(null);
    }
    setConfirmDeleteId(null);
  };

  const filteredVersions = versions.filter((v) => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return (
      v.name.toLowerCase().includes(q) ||
      (v.description && v.description.toLowerCase().includes(q)) ||
      `v${v.versionNumber}`.includes(q)
    );
  });

  if (!isVersionHistoryOpen) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex justify-end">
      {/* Backdrop */}
      <div
        onClick={() => {
          setIsVersionHistoryOpen(false);
          setPreviewVersion(null);
        }}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] pointer-events-auto transition-opacity"
      />

      {/* Drawer Container */}
      <aside
        className={`relative w-full max-w-md h-full flex flex-col shadow-2xl pointer-events-auto border-l transition-transform duration-200 z-10 ${
          isDark
            ? 'bg-[#151518] border-neutral-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Drawer Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-neutral-800 bg-[#1a1a1f]' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight flex items-center gap-2">
                {language === 'Türkçe' ? 'Sürüm Geçmişi' : 'Version History'}
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    isDark ? 'bg-neutral-800 text-indigo-300' : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {versions.length}
                </span>
              </h2>
              <p className="text-xs text-slate-400 truncate max-w-[220px]">
                {currentSceneTitle}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setIsVersionHistoryOpen(false);
              setPreviewVersion(null);
            }}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark
                ? 'hover:bg-neutral-800 text-neutral-400 hover:text-white'
                : 'hover:bg-slate-200 text-slate-500 hover:text-slate-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar: Create Snapshot */}
        <div className={`p-4 border-b ${isDark ? 'border-neutral-800/80' : 'border-slate-100'}`}>
          {!isCreatingSnapshot ? (
            <button
              onClick={() => {
                setIsCreatingSnapshot(true);
                setTimeout(() => inputRef.current?.focus(), 50);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all"
            >
              <Plus className="w-4 h-4" />
              {language === 'Türkçe' ? 'Yeni Kontrol Noktası Kaydet' : 'Create New Snapshot'}
            </button>
          ) : (
            <form onSubmit={handleCreateSnapshot} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-500">
                  {language === 'Türkçe' ? 'Kontrol Noktası Detayları' : 'Snapshot Details'}
                </span>
                <button
                  type="button"
                  onClick={() => setIsCreatingSnapshot(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-200"
                >
                  {language === 'Türkçe' ? 'Vazgeç' : 'Cancel'}
                </button>
              </div>

              <input
                ref={inputRef}
                type="text"
                value={newVersionName}
                onChange={(e) => setNewVersionName(e.target.value)}
                placeholder={
                  language === 'Türkçe'
                    ? 'Sürüm adı (örn: Veritabanı Şeması Tamamlandı)'
                    : 'Version name (e.g. Database Schema Done)'
                }
                className={`w-full px-3 py-2 text-xs rounded-lg border outline-none transition-all ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-700 text-white focus:border-indigo-500'
                    : 'bg-white border-slate-300 text-slate-800 focus:border-indigo-600'
                }`}
              />

              <input
                type="text"
                value={newVersionDesc}
                onChange={(e) => setNewVersionDesc(e.target.value)}
                placeholder={
                  language === 'Türkçe'
                    ? 'İsteğe bağlı not veya değişiklik özeti...'
                    : 'Optional note or changelog...'
                }
                className={`w-full px-3 py-2 text-xs rounded-lg border outline-none transition-all ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-700 text-white focus:border-indigo-500'
                    : 'bg-white border-slate-300 text-slate-800 focus:border-indigo-600'
                }`}
              />

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  {language === 'Türkçe' ? 'Şimdi Kaydet' : 'Save Snapshot'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreatingSnapshot(false)}
                  className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors ${
                    isDark
                      ? 'border-neutral-700 text-slate-300 hover:bg-neutral-800'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {language === 'Türkçe' ? 'İptal' : 'Cancel'}
                </button>
              </div>
            </form>
          )}

          {/* Search filter */}
          {versions.length > 3 && (
            <div className="mt-3">
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={language === 'Türkçe' ? 'Sürümlerde ara...' : 'Search versions...'}
                className={`w-full px-3 py-1.5 text-xs rounded-lg border outline-none ${
                  isDark
                    ? 'bg-neutral-900 border-neutral-800 text-slate-200 placeholder-neutral-500'
                    : 'bg-slate-100 border-slate-200 text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>
          )}
        </div>

        {/* Timeline / Versions List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && versions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-xs gap-2">
              <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span>{language === 'Türkçe' ? 'Sürümler yükleniyor...' : 'Loading versions...'}</span>
            </div>
          ) : filteredVersions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400 text-center px-6">
              <Clock className="w-10 h-10 stroke-[1.5] mb-2 opacity-40 text-indigo-400" />
              <p className="text-xs font-semibold mb-1">
                {language === 'Türkçe' ? 'Henüz kaydedilmiş sürüm yok' : 'No recorded snapshots yet'}
              </p>
              <p className="text-[11px] text-slate-400/80">
                {language === 'Türkçe'
                  ? 'Çalışmanızın mevcut halini kaydetmek için yukarıdaki "Yeni Kontrol Noktası Kaydet" butonunu kullanın.'
                  : 'Click the button above to capture a named snapshot of your work.'}
              </p>
            </div>
          ) : (
            filteredVersions.map((version) => {
              const isPreviewing = previewVersion?.id === version.id;
              const isRestored = restoredVersionId === version.id;
              const isCopied = copiedVersionId === version.id;
              const isConfirmDelete = confirmDeleteId === version.id;

              return (
                <div
                  key={version.id}
                  className={`group relative rounded-xl border p-3.5 transition-all duration-150 ${
                    isPreviewing
                      ? isDark
                        ? 'border-indigo-500 bg-indigo-950/30 ring-1 ring-indigo-500'
                        : 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500'
                      : isDark
                      ? 'border-neutral-800/80 bg-neutral-900/60 hover:border-neutral-700 hover:bg-neutral-900'
                      : 'border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  {/* Card Header: Tag, Title, Timestamp */}
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-400">
                        v{version.versionNumber}
                      </span>
                      <h3 className="text-xs font-semibold tracking-tight leading-snug line-clamp-1">
                        {version.name}
                      </h3>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(version.createdAt)}
                    </span>
                  </div>

                  {/* Description / changelog if any */}
                  {version.description && (
                    <p className="text-[11px] text-slate-400 mb-2 italic line-clamp-2">
                      "{version.description}"
                    </p>
                  )}

                  {/* Metadata Chips: Elements count, manual vs auto */}
                  <div className="flex items-center gap-2 mb-2 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-500" />
                      {version.elementCount} {language === 'Türkçe' ? 'öğe' : 'items'}
                    </span>
                    <span>•</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-medium ${
                        version.isManualSnapshot
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-amber-500/10 text-amber-500'
                      }`}
                    >
                      {version.isManualSnapshot
                        ? language === 'Türkçe'
                          ? 'Kontrol Noktası'
                          : 'Checkpoint'
                        : language === 'Türkçe'
                        ? 'Otomatik Yedek'
                        : 'Auto Backup'}
                    </span>
                  </div>

                  {/* Thumbnail Preview */}
                  {version.thumbnail && (
                    <div
                      onClick={() =>
                        setPreviewVersion(isPreviewing ? null : version)
                      }
                      className="cursor-pointer relative w-full h-24 mb-2.5 rounded-lg overflow-hidden border border-neutral-800/40 bg-neutral-950/40 group/thumb"
                    >
                      <img
                        src={version.thumbnail}
                        alt={version.name}
                        className="w-full h-full object-contain transition-transform duration-200 group-hover/thumb:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity text-white text-[10px] font-medium gap-1">
                        {isPreviewing ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            {language === 'Türkçe' ? 'Önizlemeyi Kapat' : 'Close Preview'}
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            {language === 'Türkçe' ? 'Büyüt & Önizle' : 'Preview Canvas'}
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between pt-1 border-t border-dashed border-neutral-800/60">
                    <div className="flex items-center gap-1.5">
                      {/* Preview Toggle */}
                      <button
                        onClick={() =>
                          setPreviewVersion(isPreviewing ? null : version)
                        }
                        title={
                          isPreviewing
                            ? 'Önizlemeyi Kapat'
                            : 'Tuval üzerinde bu sürümü önizle'
                        }
                        className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors ${
                          isPreviewing
                            ? 'bg-indigo-600 text-white'
                            : isDark
                            ? 'bg-neutral-800 hover:bg-neutral-700 text-slate-300'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isPreviewing ? (
                          <>
                            <EyeOff className="w-3 h-3" />
                            {language === 'Türkçe' ? 'İnceleme Açık' : 'Previewing'}
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" />
                            {language === 'Türkçe' ? 'Önizle' : 'Preview'}
                          </>
                        )}
                      </button>

                      {/* Restore Button */}
                      <button
                        onClick={() => handleRestoreVersion(version)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors ${
                          isRestored
                            ? 'bg-emerald-600 text-white'
                            : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400'
                        }`}
                      >
                        {isRestored ? (
                          <>
                            <Check className="w-3 h-3" />
                            {language === 'Türkçe' ? 'Geri Yüklendi!' : 'Restored!'}
                          </>
                        ) : (
                          <>
                            <RotateCcw className="w-3 h-3" />
                            {language === 'Türkçe' ? 'Geri Yükle' : 'Restore'}
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Fork as new project */}
                      <button
                        onClick={() => handleForkVersion(version)}
                        title={
                          language === 'Türkçe'
                            ? 'Bu sürümü yeni bir proje olarak kopyala'
                            : 'Fork as new project'
                        }
                        className={`p-1.5 rounded-md transition-colors ${
                          isCopied
                            ? 'text-emerald-400 bg-emerald-500/10'
                            : isDark
                            ? 'hover:bg-neutral-800 text-slate-400 hover:text-slate-200'
                            : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Delete */}
                      {isConfirmDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleDeleteVersion(version.id)}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-red-600 text-white font-semibold"
                          >
                            {language === 'Türkçe' ? 'Sil' : 'Delete'}
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 rounded text-[10px] bg-neutral-800 text-slate-300"
                          >
                            {language === 'Türkçe' ? 'İptal' : 'No'}
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(version.id)}
                          title={language === 'Türkçe' ? 'Sürümü sil' : 'Delete snapshot'}
                          className={`p-1.5 rounded-md transition-colors ${
                            isDark
                              ? 'hover:bg-red-500/20 text-slate-400 hover:text-red-400'
                              : 'hover:bg-red-50 text-slate-500 hover:text-red-600'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div
          className={`p-3 text-[11px] text-center border-t ${
            isDark ? 'border-neutral-800 text-slate-500' : 'border-slate-100 text-slate-400'
          }`}
        >
          {language === 'Türkçe'
            ? 'Sürümler bulut ve yerel depolama ile güvenle saklanır.'
            : 'Snapshots are securely synced with cloud and local storage.'}
        </div>
      </aside>
    </div>
  );
};
