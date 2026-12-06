import React, { useEffect, useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Plus,
  ArrowRight,
  Folder,
  FileJson,
  Trash2,
  Pencil,
  Copy,
  Check,
  HardDrive,
  Clock,
  Sparkles,
  X,
  Upload,
  History,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  RecentProject,
  getRecentProjects,
  saveRecentProject,
  renameRecentProject,
  deleteRecentProject,
  restoreRecentProject,
  clearAllRecentProjects,
  formatRelativeTime,
} from '../services/recentProjectsService';
import { openSceneWithLocationMemory } from '../utils/sceneFileStorage';

export const HomeScreen: React.FC = () => {
  const isHomeScreenOpen = useStore((s) => s.isHomeScreenOpen);
  const setIsHomeScreenOpen = useStore((s) => s.setIsHomeScreenOpen);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const clearCanvas = useStore((s) => s.clearCanvas);
  const currentSceneTitle = useStore((s) => s.currentSceneTitle);
  const setCurrentSceneTitle = useStore((s) => s.setCurrentSceneTitle);
  const currentSceneLocation = useStore((s) => s.currentSceneLocation);
  const setCurrentSceneLocation = useStore((s) => s.setCurrentSceneLocation);
  const setIsVersionHistoryOpen = useStore((s) => s.setIsVersionHistoryOpen);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [projects, setProjects] = useState<RecentProject[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastCanUndo, setToastCanUndo] = useState(false);
  const [lastDeletedProject, setLastDeletedProject] = useState<RecentProject | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const editInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (editingProjectId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingProjectId]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const isTr = language === 'Türkçe';

  const showToast = (msg: string, canUndo = false) => {
    setToastMessage(msg);
    setToastCanUndo(canUndo);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
      setToastCanUndo(false);
    }, 4500);
  };

  const loadProjects = async () => {
    try {
      const list = await getRecentProjects();
      setProjects(list);
    } catch (e) {
      console.error('Failed to load recent projects', e);
    }
  };

  useEffect(() => {
    if (isHomeScreenOpen) {
      loadProjects();
    }
  }, [isHomeScreenOpen]);

  // Listen for background updates
  useEffect(() => {
    const handleUpdate = () => {
      loadProjects();
    };
    window.addEventListener('cizim:recent-projects-updated', handleUpdate);
    return () => window.removeEventListener('cizim:recent-projects-updated', handleUpdate);
  }, []);

  if (!isHomeScreenOpen) return null;

  // Open existing recent project
  const handleOpenProject = (project: RecentProject) => {
    if (!project.elements) return;
    setElements(project.elements);
    commitToHistory(project.elements);
    setCurrentSceneTitle(project.title);
    if (project.savedLocation) {
      setCurrentSceneLocation(project.savedLocation);
    }
    setIsHomeScreenOpen(false);
  };

  // Start fresh new scene
  const handleStartNewScene = () => {
    clearCanvas();
    const newTitle = `NewScene_${Date.now().toString().slice(-4)}`;
    setCurrentSceneTitle(newTitle);
    setCurrentSceneLocation(`C:\\Projeler\\Whiteboard\\${newTitle}.json`);
    setIsHomeScreenOpen(false);
  };

  // Delete project from recent list
  const handleDeleteProject = async (
    e: React.MouseEvent,
    projectOrId: RecentProject | string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const targetProject =
      typeof projectOrId === 'string'
        ? projects.find((p) => p.id === projectOrId) || { id: projectOrId, title: 'Scene' }
        : projectOrId;

    const projectId = typeof projectOrId === 'string' ? projectOrId : projectOrId.id;
    if (!projectId) return;

    setLastDeletedProject(targetProject as RecentProject);
    // Optimistically remove from state immediately so UI updates instantly
    setProjects((prev) => prev.filter((p) => p.id !== projectId));

    try {
      await deleteRecentProject(projectId);
      showToast(
        isTr
          ? `"${targetProject.title || 'Çalışma'}" listeden kaldırıldı`
          : `"${targetProject.title || 'Project'}" removed from recents`,
        true
      );
    } catch (err) {
      console.error('Delete project failed:', err);
      await loadProjects();
    }
  };

  // Undo delete
  const handleUndoDelete = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!lastDeletedProject) return;
    const toRestore = lastDeletedProject;
    setLastDeletedProject(null);
    setToastMessage(null);
    setToastCanUndo(false);
    try {
      await restoreRecentProject(toRestore);
      await loadProjects();
      showToast(
        isTr
          ? `"${toRestore.title}" geri yüklendi`
          : `"${toRestore.title}" restored`
      );
    } catch (err) {
      console.error('Failed to restore project', err);
    }
  };

  // Clear all recent projects
  const handleClearAll = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (projects.length === 0) return;
    const confirmMsg = isTr
      ? 'Tüm geçmiş çalışmalar listeden kaldırılsın mı?'
      : 'Clear all recent scenes from list?';
    if (!window.confirm(confirmMsg)) return;

    setProjects([]);
    try {
      await clearAllRecentProjects();
      showToast(isTr ? 'Tüm liste temizlendi' : 'All recent projects cleared');
    } catch (err) {
      console.error('Clear all failed:', err);
      await loadProjects();
    }
  };

  // Start renaming project
  const handleStartRename = (e: React.MouseEvent, proj: RecentProject) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingProjectId(proj.id);
    setEditingTitle(proj.title);
  };

  // Save renamed project
  const handleSaveRename = async (proj: RecentProject) => {
    const trimmed = editingTitle.trim();
    setEditingProjectId(null);

    if (!trimmed || trimmed === proj.title) {
      return;
    }

    // Optimistically update
    setProjects((prev) =>
      prev.map((p) => (p.id === proj.id ? { ...p, title: trimmed } : p))
    );

    if (currentSceneTitle === proj.title) {
      setCurrentSceneTitle(trimmed);
    }

    try {
      await renameRecentProject(proj.id, trimmed);
      showToast(isTr ? 'Çalışma adı güncellendi' : 'Project title updated');
    } catch (err) {
      console.error('Rename failed:', err);
      await loadProjects();
    }
  };

  // Cancel renaming
  const handleCancelRename = () => {
    setEditingProjectId(null);
    setEditingTitle('');
  };

  // Copy file path / saved location
  const handleCopyLocation = (e: React.MouseEvent, project: RecentProject) => {
    e.stopPropagation();
    const path = project.savedLocation || project.title;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(path);
      setCopiedId(project.id);
      setTimeout(() => setCopiedId(null), 2000);
      showToast(isTr ? 'Kayıt konumu panoya kopyalandı' : 'Location path copied to clipboard');
    }
  };

  // Handle files dropped on top dropzone
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // JSON Scene File
      if (file.name.endsWith('.json')) {
        const text = await file.text();
        try {
          const parsed = JSON.parse(text);
          const loadedElements = Array.isArray(parsed)
            ? parsed
            : parsed && Array.isArray(parsed.elements)
            ? parsed.elements
            : null;

          if (loadedElements) {
            const title = file.name.replace(/\.json$/i, '');
            const fakePath = `C:\\Projeler\\${file.name}`;
            await saveRecentProject({
              title,
              savedLocation: fakePath,
              elements: loadedElements,
            });
            setElements(loadedElements);
            commitToHistory(loadedElements);
            setCurrentSceneTitle(title);
            setCurrentSceneLocation(fakePath);
            setIsHomeScreenOpen(false);
            return;
          }
        } catch {
          showToast(isTr ? 'Geçersiz JSON dosyası' : 'Invalid JSON file');
        }
      }

      // Image File
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = async (evt) => {
          const dataUrl = evt.target?.result as string;
          if (dataUrl) {
            const img = new Image();
            img.onload = async () => {
              const maxDim = 500;
              let w = img.naturalWidth || 400;
              let h = img.naturalHeight || 300;
              if (w > maxDim || h > maxDim) {
                if (w > h) {
                  h = Math.round((h / w) * maxDim);
                  w = maxDim;
                } else {
                  w = Math.round((w / h) * maxDim);
                  h = maxDim;
                }
              }

              const newImageEl = {
                id: crypto.randomUUID(),
                type: 'image' as const,
                x: 100,
                y: 100,
                width: w,
                height: h,
                strokeColor: '#1e293b',
                backgroundColor: 'transparent',
                strokeWidth: 2,
                roughness: 0,
                seed: 123456,
                imageUrl: dataUrl,
              };

              const title = file.name.replace(/\.[^/.]+$/, '');
              const fakePath = `C:\\Görseller\\${file.name}`;
              await saveRecentProject({
                title,
                savedLocation: fakePath,
                elements: [newImageEl],
              });

              setElements([newImageEl]);
              commitToHistory([newImageEl]);
              setCurrentSceneTitle(title);
              setCurrentSceneLocation(fakePath);
              setIsHomeScreenOpen(false);
            };
            img.src = dataUrl;
          }
        };
        reader.readAsDataURL(file);
        return;
      }
    }
  };

  // Browse button: Open scene with native file system or fallback
  const handleBrowseFiles = async () => {
    try {
      const result = await openSceneWithLocationMemory();
      if (result.success && result.elements) {
        const fileName = result.fileName || 'cizim.json';
        const title = fileName.replace(/\.json$/i, '');
        const savedLocation = `C:\\Projeler\\${fileName}`;

        await saveRecentProject({
          title,
          savedLocation,
          elements: result.elements,
        });

        setElements(result.elements);
        commitToHistory(result.elements);
        setCurrentSceneTitle(title);
        setCurrentSceneLocation(savedLocation);
        setIsHomeScreenOpen(false);
        return;
      }
    } catch {}

    // Fallback file input
    fileInputRef.current?.click();
  };

  const handleFallbackFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.json')) {
      const text = await file.text();
      try {
        const parsed = JSON.parse(text);
        const loadedElements = Array.isArray(parsed)
          ? parsed
          : parsed && Array.isArray(parsed.elements)
          ? parsed.elements
          : null;

        if (loadedElements) {
          const title = file.name.replace(/\.json$/i, '');
          const savedLocation = `C:\\Projeler\\${file.name}`;
          await saveRecentProject({
            title,
            savedLocation,
            elements: loadedElements,
          });
          setElements(loadedElements);
          commitToHistory(loadedElements);
          setCurrentSceneTitle(title);
          setCurrentSceneLocation(savedLocation);
          setIsHomeScreenOpen(false);
        }
      } catch {
        showToast(isTr ? 'Dosya okunamadı' : 'Failed to parse file');
      }
    }
  };

  return (
    <div
      id="cizim-home-screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto select-none transition-colors duration-200 ${
        isDark ? 'bg-[#18181c] text-slate-100' : 'bg-[#d0d3d8] text-slate-800'
      }`}
      style={{
        backgroundColor: isDark ? '#141418' : '#cfd2d6',
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingOver(false);
        }
      }}
      onDrop={handleDrop}
    >
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleFallbackFileInput}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleDrop({
              preventDefault: () => {},
              dataTransfer: { files: [file] },
            } as any);
          }
        }}
      />

      {/* Top Header Navigation Bar */}
      <div className="w-full max-w-6xl px-6 pt-5 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight leading-tight">
              {isTr ? 'Tecton Canvas' : 'Tecton Canvas'}
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
              {isTr ? 'Mimari & Teknik Serbest Çalışma Alanı' : 'Architectural & Technical Canvas Hub'}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            id="btn-home-new-scene"
            onClick={handleStartNewScene}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-all active:scale-95 ${
              isDark
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isTr ? 'Yeni Çizim' : 'New Scene'}</span>
          </button>

          <button
            id="btn-home-go-to-canvas"
            onClick={() => setIsHomeScreenOpen(false)}
            title={isTr ? 'Mevcut tuvale dön' : 'Return to canvas'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border shadow-sm transition-all active:scale-95 ${
              isDark
                ? 'bg-[#22222a] border-[#343444] text-slate-200 hover:bg-[#2b2b36]'
                : 'bg-white/90 border-slate-300 text-slate-700 hover:bg-white'
            }`}
          >
            <span>{isTr ? 'Tuvale Dön' : 'Go to Canvas'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Hero: Drag and Drop Images / Scene Files Zone (Matching screenshot exactly) */}
      <div className="flex-1 flex flex-col items-center justify-center w-full px-4 py-8">
        <div
          onClick={() => imageInputRef.current?.click()}
          className={`flex flex-col items-center justify-center cursor-pointer transition-all duration-200 p-8 rounded-3xl group ${
            isDraggingOver
              ? 'scale-105 border-indigo-500 bg-indigo-500/10'
              : 'hover:opacity-90'
          }`}
        >
          {/* Dashed Box with landscape image icon */}
          <div
            className={`w-36 h-28 rounded-2xl border-2 border-dashed flex items-center justify-center transition-all duration-150 ${
              isDraggingOver
                ? 'border-indigo-500 bg-indigo-50/20 shadow-lg'
                : isDark
                ? 'border-[#555562] bg-[#1e1e24]/40 group-hover:border-[#777788]'
                : 'border-[#7c8088] bg-white/20 group-hover:border-[#555a64]'
            }`}
          >
            {/* Mountain and sun image icon matching screenshot */}
            <div className="relative w-16 h-12 rounded-lg border-2 border-dashed border-[#71757e] dark:border-[#8e929d] flex items-center justify-center p-1">
              <ImageIcon className="w-8 h-8 text-[#5c6068] dark:text-[#9fa3ae] transition-transform group-hover:scale-110" />
            </div>
          </div>

          {/* Label below dashed box */}
          <p
            className={`mt-4 text-base font-medium tracking-tight ${
              isDark ? 'text-slate-300' : 'text-[#565961]'
            }`}
          >
            {isTr ? 'Görselleri buraya sürükleyip bırakın' : 'Drag and drop images here'}
          </p>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal mt-0.5 opacity-80">
            {isTr ? 'veya bilgisayarınızdan seçmek için tıklayın' : 'or click to browse from device'}
          </span>
        </div>
      </div>

      {/* Bottom Floating Card: "Recent" Projects (Matching screenshot exactly) */}
      <div className="w-full max-w-5xl px-4 pb-8">
        <div
          className={`w-full rounded-2xl p-6 shadow-2xl border transition-colors ${
            isDark
              ? 'bg-[#1e1e24] border-[#2f2f3d] text-slate-100 shadow-black/60'
              : 'bg-white border-slate-200/80 text-slate-900 shadow-slate-400/20'
          }`}
        >
          {/* Header Title: "Recent" */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              {isTr ? 'Son Çalışmalar' : 'Recent'}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-400 font-medium">
                {projects.length} {isTr ? 'çalışma kayıtlı' : 'scenes available'}
              </span>
              {projects.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  title={isTr ? 'Tüm listeyi temizle' : 'Clear all recent scenes'}
                  className="text-[11px] font-medium text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  {isTr ? 'Tümünü Temizle' : 'Clear All'}
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Project Strip with Divider and Browse Button */}
          <div className="flex items-center gap-4 w-full">
            {/* Scrollable list of recent project tiles */}
            <div className="flex-1 flex items-start gap-5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 min-w-0">
              {projects.map((proj) => {
                const isCopied = copiedId === proj.id;
                return (
                  <div
                    key={proj.id}
                    onClick={() => handleOpenProject(proj)}
                    className="flex flex-col shrink-0 w-36 group cursor-pointer"
                  >
                    {/* Dark Thumbnail Preview Box */}
                    <div
                      className={`w-36 h-28 rounded-xl overflow-hidden bg-[#121215] border border-black/15 shadow-sm relative flex items-center justify-center transition-all duration-150 group-hover:scale-[1.03] group-hover:shadow-md ${
                        isDark ? 'group-hover:border-indigo-500/60' : 'group-hover:border-indigo-500'
                      }`}
                    >
                      {proj.thumbnail ? (
                        <img
                          src={proj.thumbnail}
                          alt={proj.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center p-2 text-slate-600">
                          <FileJson className="w-6 h-6 mb-1 text-slate-500" />
                          <span className="text-[9px] font-mono text-slate-500">
                            {proj.elementCount || 0} items
                          </span>
                        </div>
                      )}

                      {/* Version history button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenProject(proj);
                          setIsVersionHistoryOpen(true);
                        }}
                        title={isTr ? 'Sürüm Geçmişini Görüntüle' : 'View Version History'}
                        aria-label={isTr ? 'Sürüm Geçmişini Görüntüle' : 'View Version History'}
                        className="absolute top-1.5 left-1.5 w-6 h-6 flex items-center justify-center rounded-lg bg-black/75 hover:bg-indigo-600 active:scale-95 text-white/90 hover:text-white opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-all z-10 shadow-sm cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>

                      {/* Quick delete on hover / button */}
                      <button
                        type="button"
                        onClick={(e) => handleDeleteProject(e, proj)}
                        title={isTr ? 'Listeden kaldır' : 'Remove'}
                        aria-label={isTr ? 'Listeden kaldır' : 'Remove'}
                        className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center rounded-lg bg-black/75 hover:bg-red-600 active:scale-95 text-white/90 hover:text-white opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-all z-10 shadow-sm cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Element count tag */}
                      {proj.elementCount !== undefined && proj.elementCount > 0 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-mono bg-black/75 text-slate-300 backdrop-blur-sm">
                          {proj.elementCount}
                        </span>
                      )}
                    </div>

                    {/* Title and Edit Pencil */}
                    {editingProjectId === proj.id ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 mt-1.5 w-full"
                      >
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleSaveRename(proj);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleCancelRename();
                            }
                          }}
                          className="w-full text-xs font-bold px-1.5 py-0.5 rounded border border-indigo-500 bg-white dark:bg-[#121216] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-tight"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveRename(proj);
                          }}
                          title={isTr ? 'Kaydet' : 'Save'}
                          aria-label={isTr ? 'Kaydet' : 'Save'}
                          className="p-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white shrink-0 shadow-sm cursor-pointer transition-all active:scale-95"
                        >
                          <Check className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelRename();
                          }}
                          title={isTr ? 'Vazgeç' : 'Cancel'}
                          aria-label={isTr ? 'Vazgeç' : 'Cancel'}
                          className="p-1 rounded bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer transition-all"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1 mt-2">
                        <span
                          title={proj.title}
                          onDoubleClick={(e) => handleStartRename(e, proj)}
                          className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate leading-tight block group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex-1"
                        >
                          {proj.title}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleStartRename(e, proj)}
                          title={isTr ? 'İsmi düzenle' : 'Edit title'}
                          aria-label={isTr ? 'İsmi düzenle' : 'Edit title'}
                          className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-0.5 rounded transition-all shrink-0 hover:bg-indigo-500/10 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Edited Time */}
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5 block">
                      {isTr ? 'Düzenlendi: ' : 'Edited '}
                      {formatRelativeTime(proj.updatedAt, language)}
                    </span>

                    {/* Saved Location info badge (User requested: "Önceki yapılan uygulamalarımı nereye kayıt ettiğimi filen...") */}
                    <div
                      onClick={(e) => handleCopyLocation(e, proj)}
                      title={`${isTr ? 'Kayıt Yeri' : 'Saved at'}: ${proj.savedLocation} (${isTr ? 'Kopyalamak için tıkla' : 'Click to copy path'})`}
                      className={`flex items-center gap-1 mt-1.5 text-[9px] font-mono px-1.5 py-0.5 rounded border transition-colors truncate max-w-full ${
                        isDark
                          ? 'bg-[#16161c] border-[#2c2c38] text-slate-400 hover:border-indigo-500 hover:text-indigo-300'
                          : 'bg-slate-100 border-slate-200 text-slate-600 hover:border-indigo-400 hover:text-indigo-600'
                      }`}
                    >
                      {isCopied ? (
                        <Check className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Folder className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">{proj.savedLocation || 'C:\\Belgeler\\cizim.json'}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Vertical Divider Line */}
            <div
              className={`w-[1px] h-28 shrink-0 ${
                isDark ? 'bg-[#31313e]' : 'bg-slate-200'
              }`}
            />

            {/* The "Browse" Button matching screenshot */}
            <div className="shrink-0 pl-1 pr-1 flex flex-col items-center">
              <button
                id="btn-home-browse-files"
                type="button"
                onClick={handleBrowseFiles}
                title={isTr ? 'Bilgisayardan dosya aç (.json / görsel)' : 'Browse file from computer'}
                className="bg-[#2b82a5] hover:bg-[#236b88] active:bg-[#1d576e] text-white font-medium px-6 py-2.5 rounded-lg shadow-md transition-all active:scale-95 text-xs tracking-wide"
              >
                {isTr ? 'Gözat' : 'Browse'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 z-50 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900/95 text-white text-xs font-medium shadow-2xl backdrop-blur-md border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          <span>{toastMessage}</span>
          {toastCanUndo && lastDeletedProject && (
            <button
              type="button"
              onClick={handleUndoDelete}
              className="text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-2 ml-1 cursor-pointer transition-colors"
            >
              {isTr ? 'Geri Al' : 'Undo'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
