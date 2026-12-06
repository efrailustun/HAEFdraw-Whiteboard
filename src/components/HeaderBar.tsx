import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Sparkles,
  Download,
  Trash2,
  HelpCircle,
  FileJson,
  Upload,
  X,
  Sliders,
  Sun,
  Moon,
  Monitor,
  Check,
  ChevronDown,
  Target,
  Copy,
  Home,
  Users,
  History,
  ListTree,
  Mouse,
} from 'lucide-react';
import rough from 'roughjs/bundled/rough.esm';
import {
  useStore,
  LIGHT_CANVAS_BG_PRESETS,
  DARK_CANVAS_BG_PRESETS,
} from '../store/useStore';
import { saveRecentProject } from '../services/recentProjectsService';
import { getElementBoundingBox } from '../utils/mathUtils';
import { renderElement } from '../utils/renderElement';
import { JsonDataModal } from './JsonDataModal';
import { MainMenuDropdown } from './MainMenuDropdown';
import {
  saveSceneWithLocationMemory,
  openSceneWithLocationMemory,
  downloadSceneFallback,
  getRememberedFileName,
} from '../utils/sceneFileStorage';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' },
];

export const HeaderBar: React.FC = () => {
  const elements = useStore((s) => s.elements);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const clearCanvas = useStore((s) => s.clearCanvas);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const setCanvasBackgroundColor = useStore((s) => s.setCanvasBackgroundColor);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);
  const autoSyncEnabled = useStore((s) => s.autoSyncEnabled);
  const autoSyncTargetName = useStore((s) => s.autoSyncTargetName);
  const autoSyncStatus = useStore((s) => s.autoSyncStatus);
  const autoSyncLastTime = useStore((s) => s.autoSyncLastTime);
  const isHomeScreenOpen = useStore((s) => s.isHomeScreenOpen);
  const setIsHomeScreenOpen = useStore((s) => s.setIsHomeScreenOpen);
  const currentSceneTitle = useStore((s) => s.currentSceneTitle);
  const setCurrentSceneTitle = useStore((s) => s.setCurrentSceneTitle);
  const currentSceneLocation = useStore((s) => s.currentSceneLocation);
  const setCurrentSceneLocation = useStore((s) => s.setCurrentSceneLocation);
  const activeRoomId = useStore((s) => s.activeRoomId);
  const collaborators = useStore((s) => s.collaborators);
  const setIsCollaborationModalOpen = useStore((s) => s.setIsCollaborationModalOpen);
  const setIsVersionHistoryOpen = useStore((s) => s.setIsVersionHistoryOpen);
  const isListOverlayOpen = useStore((s) => s.isListOverlayOpen);
  const toggleListOverlay = useStore((s) => s.toggleListOverlay);
  const isMenuOpen = useStore((s) => s.isMainMenuOpen);
  const setIsMenuOpen = useStore((s) => s.setIsMainMenuOpen);
  const toggleMainMenu = useStore((s) => s.toggleMainMenu);
  const setIsPropertiesPanelHidden = useStore((s) => s.setIsPropertiesPanelHidden);
  const mouseWheelSettings = useStore((s) => s.mouseWheelSettings);
  const setMouseWheelSettings = useStore((s) => s.setMouseWheelSettings);
  const setIsMouseWheelSettingsOpen = useStore((s) => s.setIsMouseWheelSettingsOpen);

  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  const [currentFileName, setCurrentFileName] = useState<string>(() => getRememberedFileName());
  const [fileToast, setFileToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const fallbackFileInputRef = useRef<HTMLInputElement>(null);

  const headerRef = useRef<HTMLDivElement>(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Close menu on click outside or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // Export to PNG
  const handleExportPNG = () => {
    if (elements.length === 0) {
      alert('Canvas is empty. Draw some shapes first!');
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const el of elements) {
      const bbox = getElementBoundingBox(el);
      if (bbox.minX < minX) minX = bbox.minX;
      if (bbox.minY < minY) minY = bbox.minY;
      if (bbox.maxX > maxX) maxX = bbox.maxX;
      if (bbox.maxY > maxY) maxY = bbox.maxY;
    }

    const padding = 40;
    const width = Math.max(200, Math.ceil(maxX - minX + padding * 2));
    const height = Math.max(200, Math.ceil(maxY - minY + padding * 2));

    const exportCanvas = document.createElement('canvas');
    const dpr = 2; // High resolution export
    exportCanvas.width = width * dpr;
    exportCanvas.height = height * dpr;

    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    // Background fill matches current canvas solid color
    ctx.fillStyle = canvasBackgroundColor || (isDark ? '#121212' : '#ffffff');
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-minX + padding, -minY + padding);

    const rc = rough.canvas(exportCanvas);
    for (const el of elements) {
      renderElement(rc, ctx, el);
    }
    ctx.restore();

    // Trigger download
    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `excalidraw-drawing-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    setIsMenuOpen(false);
  };

  // Save scene with persistent location memory
  const handleSaveScene = async () => {
    setIsMenuOpen(false);
    if (elements.length === 0) {
      setFileToast({
        message: language === 'Türkçe' ? 'Tuval boş, kaydedilecek çizim yok!' : 'Canvas is empty!',
        type: 'info',
      });
      setTimeout(() => setFileToast(null), 3000);
      return;
    }

    const result = await saveSceneWithLocationMemory(elements, currentFileName);
    if (result.cancelled) {
      return;
    }

    if (result.success) {
      const savedFileName = result.fileName || currentFileName || 'cizim.json';
      const title = savedFileName.replace(/\.json$/i, '');
      const location = `C:\\Projeler\\${savedFileName}`;
      setCurrentFileName(savedFileName);
      setCurrentSceneTitle(title);
      setCurrentSceneLocation(location);
      saveRecentProject({
        title,
        savedLocation: location,
        elements,
      });

      setFileToast({
        message:
          language === 'Türkçe'
            ? `Sahne kaydedildi ve konumu hafızada saklandı: ${result.fileName || 'cizim.json'}`
            : `Scene saved & location remembered: ${result.fileName || 'cizim.json'}`,
        type: 'success',
      });
      setTimeout(() => setFileToast(null), 3500);
      return;
    }

    if (result.fallback) {
      const savedName = downloadSceneFallback(elements, currentFileName);
      const title = savedName.replace(/\.json$/i, '');
      const location = `C:\\İndirilenler\\${savedName}`;
      setCurrentFileName(savedName);
      setCurrentSceneTitle(title);
      setCurrentSceneLocation(location);
      saveRecentProject({
        title,
        savedLocation: location,
        elements,
      });

      setFileToast({
        message:
          language === 'Türkçe'
            ? `Sahne "${savedName}" olarak indirildi`
            : `Scene downloaded as "${savedName}"`,
        type: 'info',
      });
      setTimeout(() => setFileToast(null), 3500);
    }
  };

  // Open scene with persistent location memory
  const handleOpenScene = async () => {
    setIsMenuOpen(false);
    const result = await openSceneWithLocationMemory();
    if (result.cancelled) {
      return;
    }

    if (result.success && result.elements) {
      setElements(result.elements);
      commitToHistory(result.elements);
      const fileName = result.fileName || 'cizim.json';
      const title = fileName.replace(/\.json$/i, '');
      const location = `C:\\Projeler\\${fileName}`;
      setCurrentFileName(fileName);
      setCurrentSceneTitle(title);
      setCurrentSceneLocation(location);
      saveRecentProject({
        title,
        savedLocation: location,
        elements: result.elements,
      });

      setFileToast({
        message:
          language === 'Türkçe'
            ? `Sahne açıldı (${result.fileName || 'Konum hafızada'})`
            : `Scene opened (${result.fileName || 'Location remembered'})`,
        type: 'success',
      });
      setTimeout(() => setFileToast(null), 3500);
      return;
    }

    if (result.fallback) {
      fallbackFileInputRef.current?.click();
    } else if (result.error) {
      setFileToast({ message: result.error, type: 'error' });
      setTimeout(() => setFileToast(null), 3500);
    }
  };

  // Fallback file input change handler
  const handleFallbackImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const loaded = JSON.parse(event.target?.result as string);
        let loadedElements: any[] | null = null;
        if (Array.isArray(loaded)) {
          loadedElements = loaded;
        } else if (loaded && Array.isArray(loaded.elements)) {
          loadedElements = loaded.elements;
        }

        if (loadedElements) {
          setElements(loadedElements);
          commitToHistory(loadedElements);
          const title = file.name.replace(/\.json$/i, '');
          const location = `C:\\Projeler\\${file.name}`;
          setCurrentFileName(file.name);
          setCurrentSceneTitle(title);
          setCurrentSceneLocation(location);
          saveRecentProject({
            title,
            savedLocation: location,
            elements: loadedElements,
          });
          setFileToast({
            message:
              language === 'Türkçe'
                ? `Sahne açıldı: ${file.name}`
                : `Scene opened: ${file.name}`,
            type: 'success',
          });
          setTimeout(() => setFileToast(null), 3500);
        } else {
          setFileToast({
            message: language === 'Türkçe' ? 'Geçersiz JSON dosyası.' : 'Invalid JSON file.',
            type: 'error',
          });
          setTimeout(() => setFileToast(null), 3500);
        }
      } catch (err) {
        setFileToast({
          message: language === 'Türkçe' ? 'Dosya okunamadı.' : 'Failed to read file.',
          type: 'error',
        });
        setTimeout(() => setFileToast(null), 3500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setIsMenuOpen(false);
  };

  // Close menu on click outside
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen, setIsMenuOpen]);

  // Listen for global save and open keyboard events (Ctrl+S, Ctrl+O)
  useEffect(() => {
    const onSave = () => handleSaveScene();
    const onOpen = () => handleOpenScene();
    window.addEventListener('cizim:save-scene', onSave);
    window.addEventListener('cizim:open-scene', onOpen);
    return () => {
      window.removeEventListener('cizim:save-scene', onSave);
      window.removeEventListener('cizim:open-scene', onOpen);
    };
  }, [elements, currentFileName, language]);

  return (
    <>
      <div
        ref={headerRef}
        id="top-left-header"
        className="fixed top-4 left-4 z-30 flex flex-col items-start"
      >
        {/* Main Hamburger Menu Button & Quick Drive Button */}
        <div className="flex items-center gap-2">
          <button
            id="btn-header-menu-toggle"
            onClick={() => {
              toggleMainMenu();
              setIsPropertiesPanelHidden(true);
            }}
            title={isMenuOpen ? 'Close Menu' : 'Open Menu'}
            aria-label="Main menu"
            aria-expanded={isMenuOpen}
            className={`w-10 h-10 rounded-2xl flex items-center justify-center border shadow-md transition-all duration-150 backdrop-blur-md ${
              isDark
                ? isMenuOpen
                  ? 'bg-[#292934] border-[#444455] text-white shadow-black/50 ring-2 ring-indigo-500/40'
                  : 'bg-[#1e1e24] border-[#31313c] text-slate-300 hover:text-white hover:bg-[#282832] shadow-black/40'
                : isMenuOpen
                ? 'bg-slate-100 border-slate-300 text-slate-900 shadow-slate-200/60 ring-2 ring-indigo-400/40'
                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-slate-200/50'
            }`}
          >
            <Menu className="w-5 h-5" strokeWidth={2.2} />
          </button>

          <button
            id="btn-header-home-screen"
            onClick={() => {
              setIsHomeScreenOpen(true);
              setIsPropertiesPanelHidden(true);
            }}
            title={language === 'Türkçe' ? 'Ana Ekran / Son Çalışmalar' : 'Home / Recent Projects'}
            className={`h-10 px-3 rounded-2xl flex items-center gap-2 border shadow-md transition-all duration-150 backdrop-blur-md text-xs font-semibold cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-[#1e1e24] border-[#31313c] text-indigo-300 hover:text-white hover:bg-[#282832] shadow-black/40'
                : 'bg-white border-slate-200 text-indigo-600 hover:text-indigo-800 hover:bg-slate-50 shadow-slate-200/50'
            }`}
          >
            <Home className="w-4 h-4 text-indigo-500" />
            <span className="hidden sm:inline">
              {language === 'Türkçe' ? 'Ana Ekran' : 'Home'}
            </span>
          </button>

          {autoSyncEnabled && autoSyncTargetName && (
            <button
              id="btn-header-autosync-badge"
              onClick={() => setIsJsonModalOpen(true)}
              title={`Otomatik Kopyalanıyor: ${autoSyncTargetName} (${
                autoSyncStatus === 'synced'
                  ? 'Eşitlendi: ' + (autoSyncLastTime || '')
                  : autoSyncStatus === 'syncing'
                  ? 'Kopyalanıyor...'
                  : autoSyncStatus
              })`}
              className={`h-10 px-3 rounded-2xl flex items-center gap-2 border shadow-md transition-all duration-150 backdrop-blur-md text-xs font-semibold cursor-pointer ${
                isDark
                  ? 'bg-[#1e1e24] border-emerald-500/30 text-emerald-400 hover:bg-[#282832]'
                  : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  autoSyncStatus === 'syncing'
                    ? 'bg-amber-400 animate-spin'
                    : 'bg-emerald-400 animate-pulse'
                }`}
              />
              <span className="max-w-[120px] truncate">{autoSyncTargetName}</span>
              {autoSyncLastTime && (
                <span className="text-[10px] opacity-75 font-normal hidden md:inline">
                  {autoSyncLastTime}
                </span>
              )}
            </button>
          )}

          {/* Real-time Collaboration Button */}
          <button
            id="btn-header-collaboration"
            onClick={() => {
              setIsCollaborationModalOpen(true);
              setIsPropertiesPanelHidden(true);
            }}
            title={activeRoomId ? `Canlı Oda Aktif (${activeRoomId})` : 'Canlı Birlikte Çalışma / Paylaş'}
            className={`h-10 px-3 rounded-2xl flex items-center gap-2 border shadow-md transition-all duration-150 backdrop-blur-md text-xs font-semibold cursor-pointer active:scale-95 ${
              activeRoomId
                ? isDark
                  ? 'bg-[#1e1e24] border-emerald-500/40 text-emerald-400 hover:bg-[#282832] ring-1 ring-emerald-500/30'
                  : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50 ring-1 ring-emerald-400/40'
                : isDark
                ? 'bg-[#1e1e24] border-[#31313c] text-indigo-300 hover:text-white hover:bg-[#282832] shadow-black/40'
                : 'bg-white border-slate-200 text-indigo-600 hover:text-indigo-800 hover:bg-slate-50 shadow-slate-200/50'
            }`}
          >
            {activeRoomId ? (
              <>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="font-bold">
                  Canlı ({collaborators.length + 1})
                </span>
                {collaborators.length > 0 && (
                  <div className="flex -space-x-1.5 overflow-hidden ml-0.5">
                    {collaborators.slice(0, 3).map((c) => (
                      <span
                        key={c.id}
                        title={c.name}
                        className="inline-block w-4 h-4 rounded-full ring-1 ring-white dark:ring-slate-900"
                        style={{ backgroundColor: c.color }}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <Users className="w-4 h-4 text-emerald-500" />
                <span className="hidden sm:inline">Canlı Paylaş</span>
              </>
            )}
          </button>

          {/* Excalidraw List Overlay Button */}
          <button
            id="btn-header-list-overlay"
            onClick={() => {
              toggleListOverlay();
              setIsPropertiesPanelHidden(true);
            }}
            title={
              language === 'Türkçe'
                ? 'Liste & Katmanlar Paneli (Excalidraw List Overlay - Alt+L)'
                : 'List & Layers Panel (Excalidraw List Overlay - Alt+L)'
            }
            className={`h-10 px-3 rounded-2xl flex items-center gap-2 border shadow-md transition-all duration-150 backdrop-blur-md text-xs font-semibold cursor-pointer active:scale-95 ${
              isListOverlayOpen
                ? isDark
                  ? 'bg-indigo-600/30 border-indigo-500/60 text-indigo-300 ring-1 ring-indigo-500/40 shadow-indigo-500/10'
                  : 'bg-indigo-50 border-indigo-300 text-indigo-700 ring-1 ring-indigo-400/40 shadow-indigo-200/50'
                : isDark
                ? 'bg-[#1e1e24] border-[#31313c] text-indigo-300 hover:text-white hover:bg-[#282832] shadow-black/40'
                : 'bg-white border-slate-200 text-indigo-600 hover:text-indigo-800 hover:bg-slate-50 shadow-slate-200/50'
            }`}
          >
            <ListTree className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">
              {language === 'Türkçe' ? 'Liste' : 'List'}
            </span>
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                isListOverlayOpen
                  ? 'bg-indigo-500 text-white'
                  : 'bg-indigo-500/15 text-indigo-500 dark:text-indigo-300'
              }`}
            >
              {elements.length}
            </span>
          </button>
        </div>

        {/* Dropdown Menu when opened */}
        <MainMenuDropdown
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          onOpenScene={handleOpenScene}
          onSaveScene={handleSaveScene}
          onExportPNG={handleExportPNG}
          onOpenJsonModal={() => setIsJsonModalOpen(true)}
          currentFileName={currentFileName}
        />
      </div>

      {/* Hidden fallback file input for browsers without File System Access API */}
      <input
        ref={fallbackFileInputRef}
        type="file"
        accept=".json"
        onChange={handleFallbackImportJSON}
        className="sr-only"
      />

      {/* Persistent location memory feedback toast */}
      {fileToast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-2xl text-xs font-semibold border backdrop-blur-md animate-in fade-in slide-in-from-top-3 duration-200 ${
            fileToast.type === 'success'
              ? isDark
                ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200 shadow-emerald-950/50'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-emerald-200/50'
              : fileToast.type === 'error'
              ? isDark
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200 shadow-rose-950/50'
                : 'bg-rose-50 border-rose-300 text-rose-900 shadow-rose-200/50'
              : isDark
              ? 'bg-[#1e1e24]/95 border-[#31313c] text-amber-300 shadow-black/50'
              : 'bg-white border-slate-300 text-amber-800 shadow-slate-300/50'
          }`}
        >
          {fileToast.type === 'success' && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
          {fileToast.type === 'error' && <X className="w-4 h-4 text-rose-400 shrink-0" />}
          {fileToast.type === 'info' && <FileJson className="w-4 h-4 text-amber-400 shrink-0" />}
          <span>{fileToast.message}</span>
        </div>
      )}

      {/* JSON Data & Copying / Export Center Modal */}
      <JsonDataModal
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
      />
    </>
  );
};
