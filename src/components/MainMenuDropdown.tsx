import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Sparkles,
  Home,
  Upload,
  FileJson,
  Download,
  Copy,
  History,
  Users,
  Trash2,
  HelpCircle,
  FolderOpen,
  Palette,
  Sliders,
  Grid,
  ListTree,
  MapPin,
  Sun,
  Moon,
  Monitor,
  Check,
  ChevronDown,
  Mouse,
  ExternalLink,
} from 'lucide-react';
import {
  useStore,
  LIGHT_CANVAS_BG_PRESETS,
  DARK_CANVAS_BG_PRESETS,
} from '../store/useStore';
import { ThemeMode } from '../types';

export type MainMenuTab = 'file' | 'view' | 'settings';

interface MainMenuDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenScene: () => void;
  onSaveScene: () => void;
  onExportPNG: () => void;
  onOpenJsonModal: () => void;
  currentFileName: string;
}

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' },
];

export const MainMenuDropdown: React.FC<MainMenuDropdownProps> = ({
  isOpen,
  onClose,
  onOpenScene,
  onSaveScene,
  onExportPNG,
  onOpenJsonModal,
  currentFileName,
}) => {
  const elements = useStore((s) => s.elements);
  const clearCanvas = useStore((s) => s.clearCanvas);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const setCanvasBackgroundColor = useStore((s) => s.setCanvasBackgroundColor);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);

  const autoSyncEnabled = useStore((s) => s.autoSyncEnabled);
  const autoSyncTargetName = useStore((s) => s.autoSyncTargetName);
  const setIsHomeScreenOpen = useStore((s) => s.setIsHomeScreenOpen);
  const activeRoomId = useStore((s) => s.activeRoomId);
  const collaborators = useStore((s) => s.collaborators);
  const setIsCollaborationModalOpen = useStore((s) => s.setIsCollaborationModalOpen);
  const setIsVersionHistoryOpen = useStore((s) => s.setIsVersionHistoryOpen);
  const isListOverlayOpen = useStore((s) => s.isListOverlayOpen);
  const toggleListOverlay = useStore((s) => s.toggleListOverlay);
  const setIsPropertiesPanelHidden = useStore((s) => s.setIsPropertiesPanelHidden);
  const setIsShortcutsModalOpen = useStore((s) => s.setIsShortcutsModalOpen);

  const showGrid = useStore((s) => s.showGrid);
  const snapToGrid = useStore((s) => s.snapToGrid);
  const smartGuides = useStore((s) => s.smartGuides);
  const gridSize = useStore((s) => s.gridSize);
  const toggleGrid = useStore((s) => s.toggleGrid);
  const toggleSnapToGrid = useStore((s) => s.toggleSnapToGrid);
  const toggleSmartGuides = useStore((s) => s.toggleSmartGuides);
  const setGridSize = useStore((s) => s.setGridSize);

  const showMinimap = useStore((s) => s.showMinimap);
  const toggleMinimap = useStore((s) => s.toggleMinimap);

  const mouseWheelSettings = useStore((s) => s.mouseWheelSettings);
  const setMouseWheelSettings = useStore((s) => s.setMouseWheelSettings);
  const setIsMouseWheelSettingsOpen = useStore((s) => s.setIsMouseWheelSettingsOpen);

  // Tab state: 'file' | 'view' | 'settings'
  const [activeTab, setActiveTab] = useState<MainMenuTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('excalidraw_menu_tab') as MainMenuTab | null;
      if (saved === 'file' || saved === 'view' || saved === 'settings') return saved;
    }
    return 'file';
  });

  const [isLangOpen, setIsLangOpen] = useState(false);
  const customColorInputRef = useRef<HTMLInputElement>(null);

  const handleTabChange = (tab: MainMenuTab) => {
    setActiveTab(tab);
    setIsLangOpen(false);
    try {
      localStorage.setItem('excalidraw_menu_tab', tab);
    } catch {}
  };

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const isTurkish = language === 'Türkçe';

  const currentBgPresets = isDark
    ? DARK_CANVAS_BG_PRESETS
    : LIGHT_CANVAS_BG_PRESETS;

  const isPresetSelected = currentBgPresets.some(
    (c) => c.toLowerCase() === canvasBackgroundColor.toLowerCase()
  );

  if (!isOpen) return null;

  return (
    <div
      id="main-dropdown-menu"
      onClick={() => {
        setIsPropertiesPanelHidden(true);
      }}
      className={`mt-2 w-[340px] sm:w-[360px] max-h-[82vh] overflow-y-auto pr-1 rounded-2xl border p-3 shadow-2xl z-50 select-none animate-in fade-in slide-in-from-top-2 duration-150 backdrop-blur-md flex flex-col gap-2.5 scrollbar-thin ${
        isDark
          ? 'bg-[#1e1e24]/95 border-[#31313c] text-slate-100 shadow-black/60'
          : 'bg-white/95 border-slate-200 text-slate-800 shadow-slate-300/40'
      }`}
    >
      {/* 1. Header: Brand Logo & Title + Close Button */}
      <div
        className={`flex items-center justify-between px-1 pb-2 border-b ${
          isDark ? 'border-[#2f2f3a]' : 'border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-400/40">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span
              className={`font-bold text-sm leading-tight tracking-tight ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              Tecton
            </span>
            <span className="text-[10px] font-medium text-slate-400 leading-none">
              {isTurkish ? 'Mimari & Teknik Çizim Tuvali' : 'Architectural & Technical Canvas'}
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          title={isTurkish ? 'Menüyü Kapat' : 'Close menu'}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            isDark
              ? 'text-slate-400 hover:text-slate-200 hover:bg-[#282832]'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          <X className="w-4 h-4" />
          <span className="sr-only">Close</span>
        </button>
      </div>

      {/* 2. Three Segmented Tabs: Dosya | Görünüm | Ayarlar */}
      <div
        className={`grid grid-cols-3 p-1 rounded-xl border text-xs ${
          isDark
            ? 'bg-[#16161b] border-[#2b2b35]'
            : 'bg-slate-100/90 border-slate-200/80'
        }`}
      >
        {/* Tab 1: Dosya / File */}
        <button
          type="button"
          onClick={() => handleTabChange('file')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'file'
              ? isDark
                ? 'bg-[#292934] text-white shadow-sm ring-1 ring-white/10'
                : 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>{isTurkish ? 'Dosya' : 'File'}</span>
        </button>

        {/* Tab 2: Görünüm / View */}
        <button
          type="button"
          onClick={() => handleTabChange('view')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'view'
              ? isDark
                ? 'bg-[#292934] text-white shadow-sm ring-1 ring-white/10'
                : 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>{isTurkish ? 'Görünüm' : 'View'}</span>
        </button>

        {/* Tab 3: Ayarlar / Settings */}
        <button
          type="button"
          onClick={() => handleTabChange('settings')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'settings'
              ? isDark
                ? 'bg-[#292934] text-white shadow-sm ring-1 ring-white/10'
                : 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200'
              : isDark
              ? 'text-slate-400 hover:text-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>{isTurkish ? 'Ayarlar' : 'Settings'}</span>
        </button>
      </div>

      {/* 3. Tab Contents */}

      {/* TAB 1: DOSYA (FILE) */}
      {activeTab === 'file' && (
        <div className="flex flex-col gap-1 animate-in fade-in duration-100">
          {/* Home / Projects */}
          <button
            id="btn-menu-home-screen"
            type="button"
            onClick={() => {
              setIsHomeScreenOpen(true);
              onClose();
            }}
            className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-left transition-all cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-indigo-300'
                : 'hover:bg-indigo-50 text-indigo-600'
            }`}
          >
            <div className="w-6 h-6 rounded-lg bg-indigo-600/15 text-indigo-500 flex items-center justify-center shrink-0">
              <Home className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span>{isTurkish ? 'Ana Ekran (Önceki Çalışmalar)' : 'Home (Recent Works)'}</span>
              <span className="text-[10px] text-slate-400 font-normal">
                {isTurkish ? 'Diyagram şablonları & geçmiş projeler' : 'Templates and recent files'}
              </span>
            </div>
          </button>

          {/* Open Scene (JSON) */}
          <button
            id="btn-import-json"
            type="button"
            onClick={onOpenScene}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors text-left ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                <Upload className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span>{isTurkish ? 'Sahneyi Aç (JSON)...' : 'Open scene (JSON)...'}</span>
                {currentFileName && (
                  <span className="text-[10px] text-slate-400 font-normal truncate max-w-[170px]">
                    {currentFileName}
                  </span>
                )}
              </div>
            </div>
            <span className="text-[10px] text-slate-400 font-mono font-normal shrink-0 ml-1">
              Ctrl+O
            </span>
          </button>

          {/* Save Scene (JSON) */}
          <button
            id="btn-export-json"
            type="button"
            onClick={onSaveScene}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <FileJson className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span>{isTurkish ? 'Sahneyi Kaydet (JSON)...' : 'Save scene (JSON)...'}</span>
                {currentFileName && (
                  <span className="text-[10px] text-amber-500/80 font-normal truncate max-w-[170px]">
                    {isTurkish ? `Kayıtlı: ${currentFileName}` : `Saved: ${currentFileName}`}
                  </span>
                )}
              </div>
            </div>
            <span className="text-[10px] text-slate-400 font-mono font-normal shrink-0 ml-1">
              Ctrl+S
            </span>
          </button>

          {/* Export image (PNG) */}
          <button
            id="btn-export-png"
            type="button"
            onClick={onExportPNG}
            className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Download className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span>{isTurkish ? 'Resim Olarak İndir (PNG)...' : 'Export image (PNG)...'}</span>
              <span className="text-[10px] text-slate-400 font-normal">
                {isTurkish ? 'Yüksek çözünürlüklü görsel aktarımı' : 'High-resolution image export'}
              </span>
            </div>
          </button>

          {/* JSON Data & Clipboard Center */}
          <button
            id="btn-open-json-modal"
            type="button"
            onClick={() => {
              onOpenJsonModal();
              onClose();
            }}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-all cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                <Copy className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span>{isTurkish ? 'JSON Veri & Kopyalama Merkezi...' : 'JSON Data & Clipboard...'}</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  {autoSyncEnabled && autoSyncTargetName
                    ? `${isTurkish ? 'Otomatik Senkron:' : 'Auto Sync:'} ${autoSyncTargetName}`
                    : isTurkish ? 'Ham JSON içeriğini görüntüle ve kopyala' : 'View and copy raw scene JSON'}
                </span>
              </div>
            </div>
            {autoSyncEnabled && autoSyncTargetName && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold shrink-0">
                Aktif
              </span>
            )}
          </button>

          {/* Version History & Snapshots */}
          <button
            id="btn-menu-version-history"
            type="button"
            onClick={() => {
              setIsVersionHistoryOpen(true);
              onClose();
            }}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <History className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span>{isTurkish ? 'Sürüm Geçmişi & Kontrol Noktaları...' : 'Version History & Snapshots...'}</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  {isTurkish ? 'Geri yükleme noktaları ve geçmiş anlar' : 'Restore points and milestones'}
                </span>
              </div>
            </div>
          </button>

          {/* Multiplayer Collaboration */}
          <button
            id="btn-menu-collaboration"
            type="button"
            onClick={() => {
              setIsCollaborationModalOpen(true);
              onClose();
            }}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-200'
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col min-w-0">
                <span>
                  {activeRoomId
                    ? (isTurkish ? 'Canlı Odayı Yönet / Katılımcılar' : 'Manage Live Room / Members')
                    : (isTurkish ? 'Canlı Birlikte Çalışma (Multiplayer)...' : 'Live Collaboration (Multiplayer)...')}
                </span>
                <span className="text-[10px] text-slate-400 font-normal">
                  {activeRoomId
                    ? `${collaborators.length + 1} ${isTurkish ? 'aktif katılımcı' : 'active users'}`
                    : isTurkish ? 'Ekibinizle gerçek zamanlı çizin' : 'Real-time multi-user drawing'}
                </span>
              </div>
            </div>
            {activeRoomId && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold shrink-0">
                {collaborators.length + 1}
              </span>
            )}
          </button>

          <div className={`h-[1px] my-1 ${isDark ? 'bg-[#2f2f3a]' : 'bg-slate-100'}`} />

          {/* Clear Canvas */}
          <button
            id="btn-clear-canvas"
            type="button"
            onClick={() => {
              const confirmMsg = isTurkish
                ? 'Tuvali sıfırlamak istediğinize emin misiniz? (Ctrl+Z ile geri alabilirsiniz)'
                : 'Clear canvas? You can undo this with Ctrl+Z.';
              if (confirm(confirmMsg)) {
                clearCanvas();
                onClose();
              }
            }}
            className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-rose-950/40 text-rose-400'
                : 'hover:bg-rose-50 text-rose-600'
            }`}
          >
            <div className="w-6 h-6 rounded-lg bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
              <Trash2 className="w-3.5 h-3.5" />
            </div>
            <span>{isTurkish ? 'Tuvali Temizle / Sıfırla' : 'Reset the canvas'}</span>
          </button>

          {/* Help / Shortcuts */}
          <button
            id="btn-help"
            type="button"
            onClick={() => {
              setIsShortcutsModalOpen(true);
              onClose();
            }}
            className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#282832] text-slate-300'
                : 'hover:bg-slate-100 text-slate-600'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-lg bg-slate-500/15 text-slate-400 flex items-center justify-center shrink-0">
                <HelpCircle className="w-3.5 h-3.5" />
              </div>
              <span>{isTurkish ? 'Klavye Kısayolları & Yardım' : 'Keyboard Shortcuts & Help'}</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-500/10 text-slate-400 font-mono">
              ?
            </span>
          </button>
        </div>
      )}

      {/* TAB 2: GÖRÜNÜM (CANVAS & VIEW) */}
      {activeTab === 'view' && (
        <div className="flex flex-col gap-2.5 animate-in fade-in duration-100">
          {/* 1. Canvas Background Color */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                <Palette className="w-3.5 h-3.5 text-indigo-500" />
                <span>{isTurkish ? 'Tuval Arka Plan Rengi' : 'Canvas Background'}</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {canvasBackgroundColor}
              </span>
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              {currentBgPresets.map((colorHex, idx) => {
                const isSelected =
                  canvasBackgroundColor.toLowerCase() === colorHex.toLowerCase();

                return (
                  <button
                    key={colorHex}
                    type="button"
                    onClick={() => setCanvasBackgroundColor(colorHex)}
                    title={`Background ${colorHex}`}
                    className={`w-7 h-7 rounded-lg transition-all flex items-center justify-center relative cursor-pointer ${
                      isSelected
                        ? isDark
                          ? 'ring-2 ring-indigo-400 ring-offset-1 ring-offset-[#1e1e24] scale-105'
                          : 'ring-2 ring-indigo-600 ring-offset-1 ring-offset-white scale-105'
                        : isDark
                        ? 'border border-[#383846] hover:scale-105'
                        : 'border border-slate-200/90 hover:scale-105'
                    }`}
                    style={{ backgroundColor: colorHex }}
                  >
                    {isSelected && (
                      <Check className={`w-3.5 h-3.5 ${isDark ? 'text-white' : 'text-slate-800'}`} />
                    )}
                    <span className="sr-only">Color {idx + 1}</span>
                  </button>
                );
              })}

              <div
                className={`w-[1px] h-6 mx-0.5 ${
                  isDark ? 'bg-[#333340]' : 'bg-slate-200'
                }`}
              />

              {/* Custom Color Swatch */}
              <button
                type="button"
                onClick={() => customColorInputRef.current?.click()}
                title={isTurkish ? 'Özel Renk Seç' : 'Custom Color'}
                className={`w-7 h-7 rounded-lg transition-all relative flex items-center justify-center overflow-hidden cursor-pointer ${
                  !isPresetSelected
                    ? isDark
                      ? 'ring-2 ring-indigo-400 ring-offset-1 ring-offset-[#1e1e24] scale-105'
                      : 'ring-2 ring-indigo-600 ring-offset-1 ring-offset-white scale-105'
                    : isDark
                    ? 'border border-[#383846] hover:scale-105'
                    : 'border border-slate-200/90 hover:scale-105'
                }`}
                style={{
                  backgroundColor: !isPresetSelected
                    ? canvasBackgroundColor
                    : isDark
                    ? '#121212'
                    : '#ffffff',
                }}
              >
                <input
                  ref={customColorInputRef}
                  type="color"
                  value={canvasBackgroundColor}
                  onChange={(e) => setCanvasBackgroundColor(e.target.value)}
                  className="sr-only absolute inset-0 opacity-0 cursor-pointer"
                />
                {!isPresetSelected ? (
                  <Check className={`w-3.5 h-3.5 ${isDark ? 'text-white' : 'text-slate-800'}`} />
                ) : (
                  <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-indigo-500 via-rose-500 to-amber-400" />
                )}
              </button>
            </div>
          </div>

          <div className={`h-[1px] ${isDark ? 'bg-[#2f2f3a]' : 'bg-slate-100'}`} />

          {/* 2. Grid & Snapping Controls */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                <Grid className="w-3.5 h-3.5 text-indigo-500" />
                <span>{isTurkish ? 'Izgara & Hizalama (Grid)' : 'Grid & Snapping'}</span>
              </span>
            </div>

            {/* Toggle Show Grid */}
            <div className="flex items-center justify-between py-1 text-xs">
              <div className="flex flex-col">
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  {isTurkish ? 'Izgarayı Göster' : 'Show Grid'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {isTurkish ? 'Tuval üzerinde rehber ızgara noktaları' : 'Display background grid dots'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleGrid()}
                className={`w-9 h-5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  showGrid
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    showGrid ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle Snap to Grid */}
            <div className="flex items-center justify-between py-1 text-xs">
              <div className="flex flex-col">
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  {isTurkish ? 'Izgaraya Hizala (Snap)' : 'Snap to Grid'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {isTurkish ? 'Şekilleri çizerken ızgaraya oturtur' : 'Snap shapes to closest grid cell'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleSnapToGrid()}
                className={`w-9 h-5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  snapToGrid
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    snapToGrid ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle Smart Guides (Akıllı Kılavuz Çizgileri) */}
            <div className="flex items-center justify-between py-1 text-xs">
              <div className="flex flex-col">
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  {isTurkish ? 'Akıllı Kılavuzlar (Smart Guides)' : 'Smart Guides'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {isTurkish ? 'Öğeleri çizerken ve taşırken birbirine hizalar' : 'Auto-align elements to edges and centers'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleSmartGuides()}
                className={`w-9 h-5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  smartGuides
                    ? 'bg-rose-500'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    smartGuides ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Grid Size Selection */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {isTurkish ? 'Izgara Hücre Boyutu:' : 'Grid Cell Size:'}
              </span>
              <div className="flex items-center gap-1">
                {[10, 20, 40].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setGridSize(sz)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-mono font-semibold transition-colors cursor-pointer ${
                      gridSize === sz
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : isDark
                        ? 'bg-[#18181f] text-slate-400 hover:text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sz}px
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`h-[1px] ${isDark ? 'bg-[#2f2f3a]' : 'bg-slate-100'}`} />

          {/* 3. Layers & Panels Quick Links */}
          <div className="flex flex-col gap-1 pt-0.5">
            <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {isTurkish ? 'Paneller & Görünüm Katmanları' : 'Panels & View Overlays'}
            </span>

            {/* List & Layers Overlay Button */}
            <button
              type="button"
              onClick={() => {
                toggleListOverlay();
                setIsPropertiesPanelHidden(true);
                onClose();
              }}
              className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium text-left transition-colors cursor-pointer ${
                isListOverlayOpen
                  ? isDark
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                  : isDark
                  ? 'hover:bg-[#282832] text-slate-200'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2">
                <ListTree className="w-3.5 h-3.5 text-indigo-400" />
                <span>{isTurkish ? 'Liste & Katmanlar Paneli (Alt+L)' : 'List & Layers Panel (Alt+L)'}</span>
              </div>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400">
                {elements.length} {isTurkish ? 'öğe' : 'items'}
              </span>
            </button>

            {/* Minimap Toggle */}
            <div className="flex items-center justify-between px-2.5 py-1.5 text-xs">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                  {isTurkish ? 'Küçük Harita (Minimap)' : 'Minimap Navigator'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleMinimap()}
                className={`w-8 h-4.5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  showMinimap
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    showMinimap ? 'translate-x-3.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AYARLAR (PREFERENCES & CONTROLS) */}
      {activeTab === 'settings' && (
        <div className="flex flex-col gap-2.5 animate-in fade-in duration-100">
          {/* 1. Theme Selection */}
          <div className="flex items-center justify-between px-0.5">
            <span className={`text-xs font-semibold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {isTurkish ? 'Görünüm Teması' : 'Interface Theme'}
            </span>

            {/* Segmented Theme Switcher */}
            <div
              className={`flex items-center p-0.5 rounded-xl border ${
                isDark
                  ? 'bg-[#16161b] border-[#2f2f3a]'
                  : 'bg-slate-100 border-slate-200/80'
              }`}
            >
              <button
                id="btn-theme-light"
                type="button"
                onClick={() => setTheme('light')}
                title={isTurkish ? 'Açık Tema' : 'Light Theme'}
                className={`flex items-center justify-center w-7 h-7 rounded-lg transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[#5b54d6] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span className="sr-only">Light</span>
              </button>

              <button
                id="btn-theme-dark"
                type="button"
                onClick={() => setTheme('dark')}
                title={isTurkish ? 'Koyu Tema' : 'Dark Theme'}
                className={`flex items-center justify-center w-7 h-7 rounded-lg transition-all cursor-pointer ${
                  theme === 'dark'
                    ? isDark
                      ? 'bg-[#9b99ff] text-[#121217] font-bold shadow-xs'
                      : 'bg-[#5b54d6] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span className="sr-only">Dark</span>
              </button>

              <button
                id="btn-theme-system"
                type="button"
                onClick={() => setTheme('system')}
                title={isTurkish ? 'Sistem Teması' : 'System Theme'}
                className={`flex items-center justify-center w-7 h-7 rounded-lg transition-all cursor-pointer ${
                  theme === 'system'
                    ? isDark
                      ? 'bg-[#9b99ff] text-[#121217] shadow-xs'
                      : 'bg-[#5b54d6] text-white shadow-xs'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="sr-only">System</span>
              </button>
            </div>
          </div>

          {/* 2. Language Selector */}
          <div className="relative">
            <button
              id="btn-language"
              type="button"
              onClick={() => setIsLangOpen(!isLangOpen)}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#18181f] border-[#31313c] text-slate-200 hover:border-slate-600'
                  : 'bg-slate-50 border-slate-200/80 text-slate-700 hover:border-slate-300'
              }`}
            >
              <span>{isTurkish ? `Dil: ${language}` : `Language: ${language}`}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  isLangOpen ? 'rotate-180' : ''
                } text-slate-400`}
              />
            </button>

            {isLangOpen && (
              <div
                className={`absolute left-0 right-0 top-full mt-1 rounded-xl border shadow-xl p-1 z-50 text-xs flex flex-col gap-0.5 ${
                  isDark
                    ? 'bg-[#1e1e24] border-[#31313c] text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.label);
                      setIsLangOpen(false);
                    }}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                      language === lang.label
                        ? isDark
                          ? 'bg-[#292934] text-indigo-300 font-medium'
                          : 'bg-indigo-50 text-indigo-600 font-medium'
                        : isDark
                        ? 'hover:bg-[#25252e]'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    <span>{lang.label}</span>
                    {language === lang.label && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={`h-[1px] ${isDark ? 'bg-[#2f2f3a]' : 'bg-slate-100'}`} />

          {/* 3. Mouse & Wheel Zoom Settings */}
          <div
            className={`p-2.5 rounded-xl border flex flex-col gap-2 ${
              isDark ? 'bg-[#181820] border-[#31313c]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5 text-indigo-500">
                <Mouse className="w-3.5 h-3.5" />
                <span>{isTurkish ? 'Fare & Tekerlek Yakınlaştırma' : 'Mouse & Wheel Zoom'}</span>
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400">
                {(mouseWheelSettings?.zoomSpeed ?? 1.0).toFixed(1)}x
              </span>
            </div>

            {/* A. Tekerlek Modu: Yakınlaştır / Kaydır */}
            <div className="flex items-center justify-between text-[11px]">
              <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {isTurkish ? 'Tekerlek Modu:' : 'Wheel Mode:'}
              </span>
              <div
                className={`flex items-center p-0.5 rounded-lg border text-[11px] ${
                  isDark ? 'bg-[#121217] border-[#2b2b36]' : 'bg-white border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setMouseWheelSettings({ wheelMode: 'zoom' })}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    mouseWheelSettings?.wheelMode !== 'pan'
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isTurkish ? 'Yakınlaştır' : 'Zoom'}
                </button>
                <button
                  type="button"
                  onClick={() => setMouseWheelSettings({ wheelMode: 'pan' })}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    mouseWheelSettings?.wheelMode === 'pan'
                      ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isTurkish ? 'Kaydır' : 'Pan'}
                </button>
              </div>
            </div>

            {/* B. Yakınlaştırma Hızı (Slider + Presets) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  {isTurkish ? 'Yakınlaştırma Hızı:' : 'Zoom Speed:'}
                </span>
                <span className="font-mono text-indigo-500 font-bold text-[11px]">
                  {(mouseWheelSettings?.zoomSpeed ?? 1.0).toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min="0.3"
                max="2.2"
                step="0.05"
                value={mouseWheelSettings?.zoomSpeed ?? 1.0}
                onChange={(e) =>
                  setMouseWheelSettings({ zoomSpeed: parseFloat(e.target.value) })
                }
                className="w-full accent-indigo-600 cursor-pointer h-1.5 rounded-lg bg-slate-200 dark:bg-slate-700"
              />
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[
                  { label: '0.6x', value: 0.6 },
                  { label: isTurkish ? '1.0x (Varsayılan)' : '1.0x (Default)', value: 1.0 },
                  { label: '1.5x', value: 1.5 },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setMouseWheelSettings({ zoomSpeed: p.value })}
                    className={`flex-1 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                      Math.abs((mouseWheelSettings?.zoomSpeed ?? 1.0) - p.value) < 0.05
                        ? 'bg-indigo-600 text-white'
                        : isDark
                        ? 'bg-[#121217] text-slate-300 hover:bg-[#202028]'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* C. Pürüzsüz & Akıcı Zoom Anahtarı */}
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
              <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {isTurkish ? 'Pürüzsüz / Akıcı Zoom' : 'Smooth Lerp Zoom'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMouseWheelSettings({
                    smoothZoom: mouseWheelSettings?.smoothZoom === false ? true : false,
                  })
                }
                className={`w-8 h-4.5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  mouseWheelSettings?.smoothZoom !== false
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    mouseWheelSettings?.smoothZoom !== false ? 'translate-x-3.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* D. Yavaş Kaydırmada Takılma Önleyici */}
            <div className="flex items-center justify-between text-[11px]">
              <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {isTurkish ? 'Takılma Önleyici' : 'Prevent Stall'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMouseWheelSettings({
                    preventSlowScrollStall: !mouseWheelSettings?.preventSlowScrollStall,
                  })
                }
                className={`w-8 h-4.5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  mouseWheelSettings?.preventSlowScrollStall
                    ? 'bg-emerald-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    mouseWheelSettings?.preventSlowScrollStall ? 'translate-x-3.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* E. Tekerlek Yönünü Tersle */}
            <div className="flex items-center justify-between text-[11px]">
              <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                {isTurkish ? 'Tekerlek Yönünü Tersle' : 'Invert Direction'}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMouseWheelSettings({
                    invertZoomDirection: !mouseWheelSettings?.invertZoomDirection,
                  })
                }
                className={`w-8 h-4.5 rounded-full transition-colors relative p-0.5 cursor-pointer shrink-0 ${
                  mouseWheelSettings?.invertZoomDirection
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs transition-transform ${
                    mouseWheelSettings?.invertZoomDirection ? 'translate-x-3.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* F. Maksimum Zoom Sınırı */}
            <div className="flex flex-col gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center justify-between text-[11px]">
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  {isTurkish ? 'Maksimum Zoom Sınırı' : 'Max Zoom Limit'}
                </span>
                <span className="font-mono text-[10px] text-indigo-500 font-bold">
                  {Math.round((mouseWheelSettings?.maxZoomLimit ?? 30) * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: '500%', value: 5 },
                  { label: '1000%', value: 10 },
                  { label: '3000%', value: 30 },
                  { label: '5000%', value: 50 },
                ].map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setMouseWheelSettings({ maxZoomLimit: p.value })}
                    className={`py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer text-center ${
                      (mouseWheelSettings?.maxZoomLimit ?? 30) === p.value
                        ? 'bg-indigo-600 text-white'
                        : isDark
                        ? 'bg-[#121217] text-slate-300 hover:bg-[#202028]'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Canlı Test & Detaylı Ayarlar Modal Trigger */}
            <button
              type="button"
              onClick={() => {
                setIsMouseWheelSettingsOpen(true);
                onClose();
              }}
              className="w-full mt-0.5 py-1 px-2 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 text-indigo-500 hover:text-indigo-600 hover:bg-indigo-500/10 transition-colors cursor-pointer"
            >
              <span>{isTurkish ? 'Canlı Test Alanı & Detaylı Ayarlar' : 'Live Test Area & More Options'}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
