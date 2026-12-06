import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Undo2, Redo2, Keyboard, Sliders, Grid, Magnet, Map, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore';
import { PresetToolId } from '../types';

export const ZoomUndoBar: React.FC = () => {
  const zoomPercent = useStore((s) => Math.round(s.zoom * 100));
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const canUndo = useStore((s) => s.canUndo());
  const canRedo = useStore((s) => s.canRedo());
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);
  const activeTool = useStore((s) => s.activeTool);
  const selectedId = useStore((s) => s.selectedId);
  const elements = useStore((s) => s.elements);
  const toolPresets = useStore((s) => s.toolPresets);
  const setActivePresetModalTool = useStore((s) => s.setActivePresetModalTool);

  const showMinimap = useStore((s) => s.showMinimap);
  const toggleMinimap = useStore((s) => s.toggleMinimap);
  const autoShapeRecognition = useStore((s) => s.autoShapeRecognition);
  const toggleAutoShapeRecognition = useStore((s) => s.toggleAutoShapeRecognition);
  const showGrid = useStore((s) => s.showGrid);
  const snapToGrid = useStore((s) => s.snapToGrid);
  const smartGuides = useStore((s) => s.smartGuides);
  const gridSize = useStore((s) => s.gridSize);
  const toggleGrid = useStore((s) => s.toggleGrid);
  const toggleSnapToGrid = useStore((s) => s.toggleSnapToGrid);
  const toggleSmartGuides = useStore((s) => s.toggleSmartGuides);
  const setGridSize = useStore((s) => s.setGridSize);

  const [isGridMenuOpen, setIsGridMenuOpen] = React.useState(false);
  const gridMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (gridMenuRef.current && !gridMenuRef.current.contains(e.target as Node)) {
        setIsGridMenuOpen(false);
      }
    };
    if (isGridMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isGridMenuOpen]);

  const selectedElement = selectedId
    ? elements.find((el) => el.id === selectedId)
    : null;

  const targetPresetTool: PresetToolId | null =
    selectedElement &&
    ['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'text'].includes(selectedElement.type)
      ? (selectedElement.type as PresetToolId)
      : ['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'text'].includes(activeTool)
      ? (activeTool as PresetToolId)
      : null;

  const toolDisplayInfo: Record<PresetToolId, { name: string; num: string }> = {
    rectangle: { name: language === 'Türkçe' ? 'Dikdörtgen' : 'Rectangle', num: '2' },
    diamond: { name: language === 'Türkçe' ? 'Eşkenar Dörtgen' : 'Diamond', num: '3' },
    ellipse: { name: language === 'Türkçe' ? 'Elips' : 'Ellipse', num: '4' },
    arrow: { name: language === 'Türkçe' ? 'Ok' : 'Arrow', num: '5' },
    line: { name: language === 'Türkçe' ? 'Çizgi' : 'Line', num: '6' },
    text: { name: language === 'Türkçe' ? 'Metin' : 'Text', num: '8' },
  };

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const animRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, []);

  const animateZoomTo = (targetZoom: number, targetPanX?: number, targetPanY?: number) => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
    }
    const st = useStore.getState();
    const startZoom = st.zoom;
    const startPanX = st.panX;
    const startPanY = st.panY;
    const maxLimit = st.mouseWheelSettings?.maxZoomLimit ?? 30;
    const clampedTargetZoom = Math.min(Math.max(targetZoom, 0.02), maxLimit);
    const startTime = performance.now();
    const duration = 120;

    const cx = typeof window !== 'undefined' ? window.innerWidth / 2 : 0;
    const cy = typeof window !== 'undefined' ? window.innerHeight / 2 : 0;
    const worldX = (cx - startPanX) / startZoom;
    const worldY = (cy - startPanY) / startZoom;
    const finalPanX = targetPanX !== undefined ? targetPanX : cx - worldX * clampedTargetZoom;
    const finalPanY = targetPanY !== undefined ? targetPanY : cy - worldY * clampedTargetZoom;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic

      const currentZ = startZoom + (clampedTargetZoom - startZoom) * ease;
      const curPx = startPanX + (finalPanX - startPanX) * ease;
      const curPy = startPanY + (finalPanY - startPanY) * ease;

      useStore.getState().setZoomAndPan(currentZ, curPx, curPy);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        animRef.current = null;
      }
    };

    animRef.current = requestAnimationFrame(step);
  };

  const handleZoomIn = () => {
    const cur = useStore.getState().zoom;
    const maxLimit = useStore.getState().mouseWheelSettings?.maxZoomLimit ?? 30;
    animateZoomTo(Math.min(cur * 1.25, maxLimit));
  };

  const handleZoomOut = () => {
    const cur = useStore.getState().zoom;
    animateZoomTo(Math.max(cur / 1.25, 0.02));
  };

  const handleResetZoom = () => {
    animateZoomTo(1, 0, 0);
  };

  return (
    <>
      {/* Bottom Left Dock: History & Zoom */}
      <div
        id="bottom-left-toolbar"
        className={`fixed bottom-5 left-5 z-30 h-11 flex items-center gap-0.5 px-2 py-1 backdrop-blur-md border rounded-2xl transition-all duration-200 shadow-xl select-none ${
          isDark
            ? 'bg-[#181822]/90 border-[#31313c] text-slate-100 shadow-black/40'
            : 'bg-white/90 border-slate-200/90 text-slate-800 shadow-slate-300/40'
        }`}
      >
        {/* Undo & Redo controls */}
        <div className="flex items-center gap-0.5">
          <button
            id="btn-undo"
            onClick={undo}
            disabled={!canUndo}
            title="Geri Al (Ctrl+Z)"
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
              canUndo
                ? isDark
                  ? 'text-slate-300 hover:bg-[#282832] hover:text-white active:scale-95'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 active:scale-95'
                : isDark
                ? 'text-slate-600 cursor-not-allowed opacity-35'
                : 'text-slate-300 cursor-not-allowed opacity-40'
            }`}
          >
            <Undo2 className="w-4 h-4" />
            <span className="sr-only">Undo</span>
          </button>

          <button
            id="btn-redo"
            onClick={redo}
            disabled={!canRedo}
            title="Yinele (Ctrl+Y)"
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${
              canRedo
                ? isDark
                  ? 'text-slate-300 hover:bg-[#282832] hover:text-white active:scale-95'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 active:scale-95'
                : isDark
                ? 'text-slate-600 cursor-not-allowed opacity-35'
                : 'text-slate-300 cursor-not-allowed opacity-40'
            }`}
          >
            <Redo2 className="w-4 h-4" />
            <span className="sr-only">Redo</span>
          </button>
        </div>

        <div className={`w-[1px] h-4 mx-0.5 ${isDark ? 'bg-[#31313c]' : 'bg-slate-200'}`} />

        {/* Zoom controls */}
        <div className="flex items-center gap-0.5">
          <button
            id="btn-zoom-out"
            onClick={handleZoomOut}
            title="Uzaklaş"
            className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
              isDark
                ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ZoomOut className="w-4 h-4" />
            <span className="sr-only">Zoom Out</span>
          </button>

          <button
            id="btn-zoom-level"
            onClick={handleResetZoom}
            title="Yakınlaştırmayı %100 Yap"
            className={`px-1.5 h-8 flex items-center justify-center min-w-[54px] text-center font-mono text-[11px] font-semibold rounded-lg transition-colors ${
              isDark
                ? 'text-slate-200 hover:bg-[#282832]'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {zoomPercent}%
          </button>

          <button
            id="btn-zoom-in"
            onClick={handleZoomIn}
            title="Yakınlaş"
            className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
              isDark
                ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <ZoomIn className="w-4 h-4" />
            <span className="sr-only">Zoom In</span>
          </button>

          <button
            id="btn-reset-view"
            onClick={handleResetZoom}
            title="Görünümü Sıfırla (100% & Merkez)"
            className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
              isDark
                ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="sr-only">Reset View</span>
          </button>
        </div>
      </div>

      {/* Bottom Right Dock: Canvas Utilities & Helpers */}
      <div
        id="bottom-right-toolbar"
        className={`fixed bottom-5 right-5 z-30 h-11 flex items-center gap-0.5 px-2 py-1 backdrop-blur-md border rounded-2xl transition-all duration-200 shadow-xl select-none ${
          isDark
            ? 'bg-[#181822]/90 border-[#31313c] text-slate-100 shadow-black/40'
            : 'bg-white/90 border-slate-200/90 text-slate-800 shadow-slate-300/40'
        }`}
      >
        {/* Grid and Snapping Controls */}
        <div className="relative flex items-center">
          <button
            id="btn-toggle-grid"
            onClick={() => toggleGrid()}
            onContextMenu={(e) => {
              e.preventDefault();
              setIsGridMenuOpen((prev) => !prev);
            }}
            title={
              language === 'Türkçe'
                ? `Izgara: ${showGrid ? 'Açık' : 'Kapalı'} • Izgaraya Hizala: ${snapToGrid ? 'Açık' : 'Kapalı'} • Akıllı Kılavuz: ${smartGuides ? 'Açık' : 'Kapalı'} (Sağ tık: Ayarlar)`
                : `Grid: ${showGrid ? 'On' : 'Off'} • Grid Snap: ${snapToGrid ? 'On' : 'Off'} • Smart Guides: ${smartGuides ? 'On' : 'Off'} (Right-click: Options)`
            }
            className={`relative w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
              showGrid || snapToGrid || smartGuides
                ? isDark
                  ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'bg-indigo-50 text-indigo-600 border border-indigo-200 shadow-sm'
                : isDark
                ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Grid className="w-4 h-4" />
            {snapToGrid && (
              <span
                className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-500 ring-1 ring-emerald-400"
                title={language === 'Türkçe' ? 'Izgaraya hizalama aktif' : 'Snap to grid active'}
              />
            )}
            {smartGuides && !snapToGrid && (
              <span
                className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-rose-500 ring-1 ring-rose-400"
                title={language === 'Türkçe' ? 'Akıllı kılavuzlar aktif' : 'Smart guides active'}
              />
            )}
            <span className="sr-only">Grid</span>
          </button>

          {/* Small settings trigger button */}
          <button
            onClick={() => setIsGridMenuOpen((prev) => !prev)}
            title={language === 'Türkçe' ? 'Izgara Ayarları' : 'Grid Settings'}
            className={`ml-[-4px] mr-1 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-bold border transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#282832] border-[#3f3f4e] text-slate-300 hover:text-white'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            ⋮
          </button>

          {/* Grid settings popover */}
          {isGridMenuOpen && (
            <div
              ref={gridMenuRef}
              className={`absolute bottom-full right-0 mb-3 w-56 p-3 rounded-2xl border shadow-2xl z-50 backdrop-blur-md select-none animate-in fade-in zoom-in-95 duration-150 ${
                isDark
                  ? 'bg-[#1e1e24]/95 border-[#31313c] text-slate-100 shadow-black/60'
                  : 'bg-white/95 border-slate-200 text-slate-800 shadow-slate-300/60'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/50 dark:border-slate-700/50">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  <Grid className="w-3.5 h-3.5 text-indigo-500" />
                  {language === 'Türkçe' ? 'Izgara & Hizalama' : 'Grid & Snapping'}
                </span>
                <button
                  onClick={() => setIsGridMenuOpen(false)}
                  className="text-xs opacity-60 hover:opacity-100 p-0.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Toggle Grid Visibility */}
              <label className="flex items-center justify-between py-1.5 cursor-pointer text-xs font-medium">
                <span>{language === 'Türkçe' ? 'Izgarayı Göster' : 'Show Grid'}</span>
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={() => toggleGrid()}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </label>

              {/* Toggle Snap to Grid */}
              <label className="flex items-center justify-between py-1.5 cursor-pointer text-xs font-medium">
                <span className="flex items-center gap-1.5">
                  <Magnet className="w-3.5 h-3.5 text-emerald-500" />
                  {language === 'Türkçe' ? 'Izgaraya Hizala' : 'Snap to Grid'}
                </span>
                <input
                  type="checkbox"
                  checked={snapToGrid}
                  onChange={() => toggleSnapToGrid()}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
              </label>

              {/* Toggle Smart Guides (Akıllı Kılavuzlar) */}
              <label className="flex items-center justify-between py-1.5 cursor-pointer text-xs font-medium">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                  {language === 'Türkçe' ? 'Akıllı Kılavuzlar' : 'Smart Guides'}
                </span>
                <input
                  type="checkbox"
                  checked={smartGuides}
                  onChange={() => toggleSmartGuides()}
                  className="w-4 h-4 accent-rose-500 rounded cursor-pointer"
                />
              </label>

              {/* Grid Size Selection */}
              <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
                <div className="text-[11px] font-medium opacity-75 mb-1.5">
                  {language === 'Türkçe' ? 'Hücre Boyutu' : 'Grid Size'}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[10, 20, 40].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setGridSize(sz)}
                      className={`py-1 text-xs rounded-lg font-mono font-semibold transition-all cursor-pointer ${
                        gridSize === sz
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : isDark
                          ? 'bg-[#282832] text-slate-300 hover:bg-[#32323e]'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {sz}px
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Smart Shape Recognition Toggle */}
        <button
          id="btn-toggle-shape-rec"
          onClick={toggleAutoShapeRecognition}
          title={
            language === 'Türkçe'
              ? `Akıllı Şekil Tanıma ve Düzeltme: ${autoShapeRecognition ? 'Açık' : 'Kapalı'}`
              : `Auto Shape Recognition: ${autoShapeRecognition ? 'On' : 'Off'}`
          }
          className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
            autoShapeRecognition
              ? isDark
                ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-sm'
                : 'bg-amber-50 text-amber-600 border border-amber-200 shadow-sm'
              : isDark
              ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="sr-only">Shape Recognition</span>
        </button>

        {/* Minimap Toggle */}
        <button
          id="btn-toggle-minimap"
          onClick={toggleMinimap}
          title={language === 'Türkçe' ? 'Mini Harita Gezgini' : 'Toggle Minimap'}
          className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
            showMinimap
              ? isDark
                ? 'bg-[#3b387e] text-[#e0e7ff]'
                : 'bg-indigo-50 text-indigo-600'
              : isDark
              ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Map className="w-4 h-4" />
          <span className="sr-only">Toggle Minimap</span>
        </button>

        {/* Keyboard Shortcuts Dialog Button */}
        <button
          id="btn-keyboard-shortcuts"
          onClick={() => useStore.getState().setIsShortcutsModalOpen(true)}
          title={useStore.getState().language === 'Türkçe' ? 'Klavye Kısayolları (?)' : 'Keyboard Shortcuts (?)'}
          className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
            isDark
              ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span className="sr-only">Shortcuts</span>
        </button>

        {/* Preset SET Option if applicable */}
        {targetPresetTool && (
          <>
            <div className={`w-[1px] h-4 mx-0.5 ${isDark ? 'bg-[#31313c]' : 'bg-slate-200'}`} />
            <button
              id="bottom-bar-set-btn"
              onClick={() => setActivePresetModalTool(targetPresetTool)}
              title={
                language === 'Türkçe'
                  ? `${toolDisplayInfo[targetPresetTool].name} (${toolDisplayInfo[targetPresetTool].num}) Set Ayarları`
                  : `${toolDisplayInfo[targetPresetTool].name} (${toolDisplayInfo[targetPresetTool].num}) Presets`
              }
              className={`h-8 flex items-center gap-1 px-2 rounded-xl text-xs font-semibold border transition-all active:scale-95 shadow-sm ${
                toolPresets[targetPresetTool]
                  ? isDark
                    ? 'bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-300 border-indigo-500/40'
                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                  : isDark
                  ? 'bg-[#282832] hover:bg-[#32323e] text-slate-300 border-[#3f3f4e]'
                  : 'bg-slate-100 hover:bg-slate-200/70 text-slate-700 border-slate-200'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-[11px] font-bold">SET</span>
              <span className="text-[10px] opacity-75 font-mono">{toolDisplayInfo[targetPresetTool].num}</span>
            </button>
          </>
        )}
      </div>
    </>
  );
};
