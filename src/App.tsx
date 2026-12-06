import React, { useEffect } from 'react';
import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { ZoomUndoBar } from './components/ZoomUndoBar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { HeaderBar } from './components/HeaderBar';
import { ThemeToggle } from './components/ThemeToggle';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { HomeScreen } from './components/HomeScreen';
import { ToolPresetModal } from './components/ToolPresetModal';
import { Minimap } from './components/Minimap';
import { CollaborationModal } from './components/CollaborationModal';
import { MouseWheelSettingsModal } from './components/MouseWheelSettingsModal';
import { ShapeTemplatesPanel } from './components/ShapeTemplatesPanel';
import { VersionHistoryDrawer } from './components/VersionHistoryDrawer';
import { ExcalidrawListOverlay } from './excalidraw-list-addon';
import { collaborationManager } from './services/collaborationService';
import { useStore } from './store/useStore';
import { useAutoSync } from './hooks/useAutoSync';
import { Shapes } from 'lucide-react';

export default function App() {
  useAutoSync();
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const language = useStore((s) => s.language);
  const isShapePanelOpen = useStore((s) => s.isShapePanelOpen);
  const toggleShapePanel = useStore((s) => s.toggleShapePanel);
  const setActiveRoomId = useStore((s) => s.setActiveRoomId);
  const setCollaborators = useStore((s) => s.setCollaborators);
  const applyRemoteElements = useStore((s) => s.applyRemoteElements);
  const previewVersion = useStore((s) => s.previewVersion);
  const setPreviewVersion = useStore((s) => s.setPreviewVersion);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);

  const isTurkish = language === 'Türkçe';

  // Auto-join room from URL ?room=...
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room');
    if (roomId) {
      setActiveRoomId(roomId);
      collaborationManager.joinRoom(
        roomId,
        (syncedElements) => {
          applyRemoteElements(syncedElements);
        },
        (syncedPresence) => {
          setCollaborators(syncedPresence);
        }
      );
    }
  }, [setActiveRoomId, setCollaborators, applyRemoteElements]);

  useEffect(() => {
    const isDark =
      theme === 'dark' ||
      (theme === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', isDark);
  }, [theme]);

  useEffect(() => {
    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSystemThemeChange = () => {
        setTheme('system');
      };
      mediaQuery.addEventListener('change', handleSystemThemeChange);
      return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
    }
  }, [theme, setTheme]);

  return (
    <main
      id="excalidraw-app"
      className="relative w-screen h-screen overflow-hidden font-sans select-none bg-slate-50 dark:bg-[#121212]"
    >
      {/* Interactive Infinite Canvas */}
      <Canvas />

      {/* Floating Glassmorphic UI Overlays */}
      <HeaderBar />
      <Toolbar />
      <ZoomUndoBar />
      <PropertiesPanel />
      <ThemeToggle />
      <KeyboardShortcutsModal />
      <HomeScreen />
      <ToolPresetModal />
      <Minimap />
      <CollaborationModal />
      <MouseWheelSettingsModal />
      <ShapeTemplatesPanel />
      <VersionHistoryDrawer />
      <ExcalidrawListOverlay />

      {/* Historical Version Preview Top Banner */}
      {previewVersion && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-indigo-600/95 text-white backdrop-blur-md shadow-2xl border border-indigo-400/40 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-300 animate-pulse" />
            <span className="text-xs font-semibold">
              {isTurkish
                ? `Sürüm v${previewVersion.versionNumber} (${previewVersion.name}) Önizleniyor (Salt Okunur)`
                : `Previewing Version v${previewVersion.versionNumber} (${previewVersion.name}) (Read-Only)`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setElements(JSON.parse(JSON.stringify(previewVersion.elements)));
                commitToHistory(previewVersion.elements);
                setPreviewVersion(null);
              }}
              className="px-3 py-1 bg-white text-indigo-700 hover:bg-indigo-50 active:scale-95 text-xs font-bold rounded-lg shadow-sm transition-all"
            >
              {isTurkish ? 'Bu Sürüme Geri Dön' : 'Restore This Version'}
            </button>
            <button
              onClick={() => setPreviewVersion(null)}
              className="px-2.5 py-1 bg-indigo-700/80 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors"
            >
              {isTurkish ? 'Kapat' : 'Close'}
            </button>
          </div>
        </div>
      )}

    </main>
  );
}
