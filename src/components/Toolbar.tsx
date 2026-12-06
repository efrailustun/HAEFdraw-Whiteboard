import React, { useRef, useState } from 'react';
import {
  Lock,
  Unlock,
  Hand,
  MousePointer2,
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Pencil,
  Type,
  StickyNote,
  Image as ImageIcon,
  Frame,
  MoreVertical,
  Trash2,
  Copy,
  CopyPlus,
  Download,
  FileJson,
  HelpCircle,
  Sliders,
  Shapes,
  CheckSquare,
  CheckCheck,
  Check,
  X,
  Star,
  Heart,
  AlertCircle,
  BadgeCheck,
} from 'lucide-react';
import { EraserIcon } from './EraserIcon';
import { useStore } from '../store/useStore';
import { Tool, CanvasElement, PresetToolId } from '../types';
import { screenToWorld, getElementBoundingBox } from '../utils/mathUtils';
import { renderElement } from '../utils/renderElement';
import rough from 'roughjs/bundled/rough.esm';

interface ToolDef {
  id: Tool;
  label: string;
  num?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const mainTools: ToolDef[] = [
  { id: 'selection', label: 'Selection', num: '1', icon: MousePointer2 },
  { id: 'rectangle', label: 'Rectangle', num: '2', icon: Square },
  { id: 'diamond', label: 'Diamond', num: '3', icon: Diamond },
  { id: 'ellipse', label: 'Ellipse', num: '4', icon: Circle },
  { id: 'arrow', label: 'Arrow', num: '5', icon: ArrowRight },
  { id: 'line', label: 'Line', num: '6', icon: Minus },
  { id: 'freedraw', label: 'Draw', num: '7', icon: Pencil },
  { id: 'text', label: 'Text', num: '8', icon: Type },
  { id: 'image', label: 'Insert Image', num: '9', icon: ImageIcon },
  { id: 'eraser', label: 'Eraser', num: 'Del', icon: EraserIcon },
  { id: 'sticky', label: 'Stick', icon: StickyNote },
  { id: 'checklist', label: 'List (Milanote)', num: 'L', icon: CheckSquare },
  { id: 'frame', label: 'Frame (Cage)', num: 'F', icon: Frame },
];

export const Toolbar: React.FC = () => {
  const activeTool = useStore((s) => s.activeTool);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const isToolLocked = useStore((s) => s.isToolLocked);
  const setIsToolLocked = useStore((s) => s.setIsToolLocked);
  const selectedId = useStore((s) => s.selectedId);
  const deleteSelected = useStore((s) => s.deleteSelected);
  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const copySelected = useStore((s) => s.copySelected);
  const clearCanvas = useStore((s) => s.clearCanvas);
  const hasElements = useStore((s) => s.elements.length > 0);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const toolPresets = useStore((s) => s.toolPresets);
  const setActivePresetModalTool = useStore((s) => s.setActivePresetModalTool);
  const isShapePanelOpen = useStore((s) => s.isShapePanelOpen);
  const toggleShapePanel = useStore((s) => s.toggleShapePanel);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showSymbolsMenu, setShowSymbolsMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [eraserToolbarAngle, setEraserToolbarAngle] = useState(0);
  const eraserToolbarPrevPos = useRef<{ x: number; y: number } | null>(null);

  const handleInsertSpecialMark = (markId: string) => {
    const st = useStore.getState();
    const panX = st.panX;
    const panY = st.panY;
    const zoom = st.zoom;

    const centerX = (window.innerWidth / 2 - panX) / zoom;
    const centerY = (window.innerHeight / 2 - panY) / zoom;

    let width = 75;
    let height = 75;
    let strokeColor = '#10b981';
    let backgroundColor = 'transparent';
    let fillStyle: 'hachure' | 'solid' = 'solid';

    if (markId === 'checkmark') {
      width = 75;
      height = 75;
      strokeColor = '#10b981';
    } else if (markId === 'cross') {
      width = 75;
      height = 75;
      strokeColor = '#ef4444';
    } else if (markId === 'badge-check') {
      width = 85;
      height = 85;
      strokeColor = '#10b981';
      backgroundColor = '#ecfdf5';
    } else if (markId === 'badge-cross') {
      width = 85;
      height = 85;
      strokeColor = '#ef4444';
      backgroundColor = '#fef2f2';
    } else if (markId === 'star') {
      width = 80;
      height = 80;
      strokeColor = '#f59e0b';
      backgroundColor = '#fef3c7';
    } else if (markId === 'heart') {
      width = 80;
      height = 75;
      strokeColor = '#ec4899';
      backgroundColor = '#fce7f3';
    } else if (markId === 'question') {
      width = 65;
      height = 80;
      strokeColor = '#3b82f6';
      backgroundColor = 'transparent';
    } else if (markId === 'exclamation') {
      width = 55;
      height = 80;
      strokeColor = '#f97316';
      backgroundColor = 'transparent';
    }

    const newEl: CanvasElement = {
      id: crypto.randomUUID(),
      type: 'rectangle',
      customShape: markId,
      x: Math.round(centerX - width / 2),
      y: Math.round(centerY - height / 2),
      width,
      height,
      strokeColor,
      backgroundColor,
      fillStyle,
      strokeWidth: 2.5,
      roughness: 1,
      seed: Math.floor(Math.random() * 2000000000) + 1,
      opacity: 100,
    };

    const nextElements = [...st.elements, newEl];
    st.setElements(nextElements);
    st.setSelectedId(newEl.id);
    st.setSelectedIds([newEl.id]);
    st.commitToHistory(nextElements);
    setShowSymbolsMenu(false);
  };

  const handleEraserToolbarMouseMove = (e: React.MouseEvent) => {
    if (!eraserToolbarPrevPos.current) {
      eraserToolbarPrevPos.current = { x: e.clientX, y: e.clientY };
      return;
    }
    const dx = e.clientX - eraserToolbarPrevPos.current.x;
    const dy = e.clientY - eraserToolbarPrevPos.current.y;
    if (Math.hypot(dx, dy) >= 2) {
      const targetDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
      setEraserToolbarAngle((prev) => {
        let diff = (targetDeg - prev) % 360;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        return prev + diff;
      });
      eraserToolbarPrevPos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleEraserToolbarMouseLeave = () => {
    setEraserToolbarAngle(0);
    eraserToolbarPrevPos.current = null;
  };

  const handleToolClick = async (toolId: Tool) => {
    if (toolId === 'image') {
      // Check if clipboard contains an image (e.g. screenshot taken by user)
      if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
        try {
          const items = await navigator.clipboard.read();
          for (const item of items) {
            const imgType = item.types.find((t) => t.startsWith('image/'));
            if (imgType) {
              const blob = await item.getType(imgType);
              if (blob) {
                window.dispatchEvent(
                  new CustomEvent('canvas:insert-image-blob', { detail: { blob } })
                );
                return;
              }
            }
          }
        } catch {
          // Permission not granted, no image, or unsupported - fallback to file input
        }
      }
      fileInputRef.current?.click();
      return;
    }

    if (toolId === 'frame') {
      const state = useStore.getState();
      const currentSelectedIds =
        state.selectedIds && state.selectedIds.length > 0
          ? state.selectedIds
          : state.selectedId
          ? [state.selectedId]
          : [];

      // If elements are currently selected, enclose them directly in a frame cage!
      if (currentSelectedIds.length > 0) {
        const selectedElements = state.elements.filter(
          (el) => currentSelectedIds.includes(el.id) && el.type !== 'frame'
        );
        if (selectedElements.length > 0) {
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;

          for (const el of selectedElements) {
            const bbox = getElementBoundingBox(el);
            if (bbox.minX < minX) minX = bbox.minX;
            if (bbox.minY < minY) minY = bbox.minY;
            if (bbox.maxX > maxX) maxX = bbox.maxX;
            if (bbox.maxY > maxY) maxY = bbox.maxY;
          }

          const paddingX = 24;
          const paddingTop = 32;
          const paddingBottom = 24;

          const frameX = Math.round(minX - paddingX);
          const frameY = Math.round(minY - paddingTop);
          const frameW = Math.round(maxX - minX + paddingX * 2);
          const frameH = Math.round(maxY - minY + paddingTop + paddingBottom);

          const existingFramesCount = state.elements.filter((el) => el.type === 'frame').length;
          const newFrame: CanvasElement = {
            id: crypto.randomUUID(),
            type: 'frame',
            x: frameX,
            y: frameY,
            width: frameW,
            height: frameH,
            strokeColor: '#3b82f6',
            backgroundColor: 'transparent',
            strokeWidth: 2,
            roughness: 0,
            seed: Math.floor(Math.random() * 2000000000) + 1,
            frameTitle: `Frame ${existingFramesCount + 1}`,
          };

          // Place frame beneath the selected elements
          const firstIndex = state.elements.findIndex((el) => currentSelectedIds.includes(el.id));
          const insertIdx = firstIndex !== -1 ? firstIndex : 0;
          const nextElements = [
            ...state.elements.slice(0, insertIdx),
            newFrame,
            ...state.elements.slice(insertIdx),
          ];

          state.setElements(nextElements);
          state.setSelectedId(newFrame.id);
          state.commitToHistory(nextElements);
          return;
        }
      }

      setActiveTool('frame');
      return;
    }

    if (toolId === 'checklist') {
      const state = useStore.getState();
      state.createChecklistElement();
      state.setActiveTool('selection');
      return;
    }

    setActiveTool(toolId);
    if (toolId === 'text') {
      window.dispatchEvent(new CustomEvent('canvas:open-text-box'));
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 380;
        let w = img.naturalWidth || 300;
        let h = img.naturalHeight || 200;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h / w) * maxDim);
            w = maxDim;
          } else {
            w = Math.round((w / h) * maxDim);
            h = maxDim;
          }
        }

        const { panX, panY, zoom } = useStore.getState();
        const worldCenter = screenToWorld(
          window.innerWidth / 2,
          window.innerHeight / 2,
          panX,
          panY,
          zoom
        );

        const newImageElement: CanvasElement = {
          id: crypto.randomUUID(),
          type: 'image',
          x: Math.round(worldCenter.x - w / 2),
          y: Math.round(worldCenter.y - h / 2),
          width: w,
          height: h,
          strokeColor: '#1e293b',
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 0,
          seed: Math.floor(Math.random() * 2000000000) + 1,
          imageUrl: dataUrl,
        };

        useStore.getState().addElement(newImageElement);
        useStore.getState().setSelectedId(newImageElement.id);
        useStore.getState().commitToHistory();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Quick export PNG from menu
  const handleExportPNG = () => {
    const elements = useStore.getState().elements;
    if (elements.length === 0) {
      alert('Canvas is empty.');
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
    const dpr = 2;
    exportCanvas.width = width * dpr;
    exportCanvas.height = height * dpr;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.fillStyle = canvasBackgroundColor || (isDark ? '#121212' : '#ffffff');
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(-minX + padding, -minY + padding);
    const rc = rough.canvas(exportCanvas);
    for (const el of elements) {
      renderElement(rc, ctx, el);
    }
    ctx.restore();

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `excalidraw-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    setShowMoreMenu(false);
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileChange}
        className="sr-only hidden"
      />

      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 group pointer-events-auto"
        style={{
          marginTop: -50,
        }}
      >
        {/* 1. Normal Durum: Arka Plandaki Neon Mavi Işık (Hover'da solarak yerini RGB'ye bırakır) */}
        <div
          className="absolute -inset-[2px] rounded-2xl pointer-events-none neon-blue-light transition-opacity duration-300 opacity-100 group-hover:opacity-0"
        />

        {/* 2. Hover Durumu: Arka Planda Dönen RGB Gökkuşağı Animasyonu Halesi (Ambient Glow Aura) */}
        <div
          className="absolute -inset-[5px] rounded-2xl pointer-events-none rgb-rainbow-wave transition-opacity duration-300 opacity-0 group-hover:opacity-100"
          style={{
            filter: 'blur(10px)',
          }}
        />

        {/* 3. Hover Durumu: Çerçeve Çevresinde Dönen Keskin RGB Gökkuşağı Sınırı */}
        <div
          className="absolute -inset-[1.5px] rounded-2xl pointer-events-none rgb-rainbow-border transition-opacity duration-300 opacity-0 group-hover:opacity-100"
        />

        {/* 4. Ana Araç Çubuğu: 100% Opak Temiz İç Yüzey (İçinde asla RGB oynamaz) */}
        <div
          id="top-toolbar"
          style={{
            paddingLeft: 10,
            paddingRight: 10,
            paddingTop: 4,
            paddingBottom: 4,
          }}
          className={`relative z-10 h-11 w-max max-w-[95vw] flex items-center gap-1 rounded-2xl select-none shadow-2xl transition-colors duration-200 ${
            isDark
              ? 'bg-[#181822] text-slate-100'
              : 'bg-white text-slate-800'
          }`}
        >
        {/* Tool lock toggle */}
        <button
          id="tool-lock"
          onClick={() => setIsToolLocked((prev) => !prev)}
          title={
            isToolLocked
              ? language === 'Türkçe'
                ? 'Araçlar aktif kalır (Sağ tık çift tıklama ile seçime geç)'
                : 'Tools stay active (Double right-click to selection)'
              : language === 'Türkçe'
              ? 'Araçları kilitle'
              : 'Lock tool'
          }
          className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-all ${
            isToolLocked
              ? isDark
                ? 'bg-[#3b387e] text-[#a5b4fc]'
                : 'bg-[#ececfd] text-[#4f46e5]'
              : isDark
              ? 'text-slate-400 hover:bg-[#282832] hover:text-slate-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isToolLocked ? (
            <Lock className="w-4 h-4" />
          ) : (
            <Unlock className="w-4 h-4" />
          )}
          <span className="sr-only">Lock tool</span>
        </button>

        {/* Divider */}
        <div
          className={`w-[1px] h-5 mx-0.5 ${
            isDark ? 'bg-[#31313c]' : 'bg-slate-200'
          }`}
        />

        {/* Hand / Pan tool */}
        <button
          id="tool-hand"
          onClick={() => setActiveTool('hand')}
          title="Hand (Panning tool - Space)"
          className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-all ${
            activeTool === 'hand'
              ? isDark
                ? 'bg-[#3b387e] text-[#a5b4fc] font-semibold'
                : 'bg-[#ececfd] text-[#4f46e5] font-semibold'
              : isDark
              ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 active:scale-95'
          }`}
        >
          <Hand className="w-4 h-4" />
          <span className="sr-only">Hand</span>
        </button>

        {/* Numbered tools 1 to 0 and Stick note tool */}
        {mainTools.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          const isSticky = tool.id === 'sticky';

          if (isSticky) {
            return (
              <button
                key={tool.id}
                id={`tool-${tool.id}`}
                onClick={() => handleToolClick(tool.id)}
                title="Sticky note (Stick)"
                className={`group relative flex flex-col items-center justify-center min-w-[36px] h-8 px-1.5 rounded-xl transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-[#3b387e] text-[#a5b4fc] font-semibold shadow-sm'
                      : 'bg-[#ececfd] text-[#4f46e5] font-semibold shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                    : 'text-slate-700 hover:bg-slate-100 active:scale-95'
                }`}
              >
                <Icon className="w-3.5 h-3.5 transition-transform group-hover:scale-105" />
                <span
                  className={`text-[8px] font-semibold leading-none tracking-tight mt-0.5 ${
                    isActive
                      ? isDark
                        ? 'text-[#a5b4fc]'
                        : 'text-[#4f46e5]'
                      : isDark
                      ? 'text-slate-400 group-hover:text-slate-200'
                      : 'text-slate-500 group-hover:text-slate-700'
                  }`}
                >
                  Stick
                </span>
                <span className="sr-only">Sticky note (Stick)</span>
              </button>
            );
          }

          const isPresetTool = ['2', '3', '4', '5', '6', '8'].includes(tool.num || '');
          const hasSavedPreset = isPresetTool && Boolean(toolPresets[tool.id as PresetToolId]);

          return (
            <button
              key={tool.id}
              id={`tool-${tool.id}`}
              onClick={() => handleToolClick(tool.id)}
              onContextMenu={
                isPresetTool
                  ? (e) => {
                      e.preventDefault();
                      setActivePresetModalTool(tool.id as PresetToolId);
                    }
                  : undefined
              }
              onDoubleClick={
                isPresetTool
                  ? (e) => {
                      e.preventDefault();
                      setActivePresetModalTool(tool.id as PresetToolId);
                    }
                  : undefined
              }
              title={
                tool.num === '2'
                  ? language === 'Türkçe'
                    ? 'Dikdörtgen (2) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Rectangle (2) • Right-click: Set custom preset'
                  : tool.num === '3'
                  ? language === 'Türkçe'
                    ? 'Eşkenar Dörtgen (3) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Diamond (3) • Right-click: Set custom preset'
                  : tool.num === '4'
                  ? language === 'Türkçe'
                    ? 'Elips (4) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Ellipse (4) • Right-click: Set custom preset'
                  : tool.num === '5'
                  ? language === 'Türkçe'
                    ? 'Ok (5) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Arrow (5) • Right-click: Set custom preset'
                  : tool.num === '6'
                  ? language === 'Türkçe'
                    ? 'Çizgi (6) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Line (6) • Right-click: Set custom preset'
                  : tool.num === '8'
                  ? language === 'Türkçe'
                    ? 'Metin (8) • Sağ tık / SET: Kendi ayarlarını belirle ve hafızada tut'
                    : 'Text (8) • Right-click: Set custom preset'
                  : tool.id === 'eraser'
                  ? language === 'Türkçe'
                    ? 'Silgi (Delete tuşu) - Dokunarak sil'
                    : 'Eraser (Delete)'
                  : `${tool.label} (${tool.num})`
              }
              onMouseMove={tool.id === 'eraser' ? handleEraserToolbarMouseMove : undefined}
              onMouseLeave={tool.id === 'eraser' ? handleEraserToolbarMouseLeave : undefined}
              className={`group relative flex items-center justify-center w-8 h-8 rounded-xl transition-all ${
                isActive
                  ? isDark
                    ? 'bg-[#3b387e] text-[#a5b4fc] font-semibold shadow-sm'
                    : 'bg-[#ececfd] text-[#4f46e5] font-semibold shadow-sm'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                  : 'text-slate-700 hover:bg-slate-100 active:scale-95'
              }`}
            >
              <Icon
                className="w-4 h-4 transition-transform group-hover:scale-105"
                style={
                  tool.id === 'eraser'
                    ? {
                        transform: `rotate(${eraserToolbarAngle}deg)`,
                        transition: 'transform 0.12s cubic-bezier(0.2, 0.9, 0.3, 1)',
                      }
                    : undefined
                }
              />
              {hasSavedPreset && (
                <span
                  className="absolute top-1 left-1 w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm"
                  title={language === 'Türkçe' ? 'Özel set hafızada aktif' : 'Custom preset active'}
                />
              )}
              {tool.num && (
                <span
                  className={`absolute right-1 bottom-0.5 text-[9px] font-mono leading-none ${
                    isActive
                      ? isDark
                        ? 'text-[#a5b4fc] font-bold'
                        : 'text-[#4f46e5] font-bold'
                      : isDark
                      ? 'text-slate-500'
                      : 'text-slate-400'
                  }`}
                >
                  {tool.num}
                </span>
              )}
              <span className="sr-only">{tool.label}</span>
            </button>
          );
        })}

        {/* Selection actions if an element is selected */}
        {selectedId && (
          <>
            <div
              className={`w-[1px] h-5 mx-0.5 ${
                isDark ? 'bg-[#31313c]' : 'bg-slate-200'
              }`}
            />
            <button
              onClick={async () => {
                await copySelected();
              }}
              title="Kopyala (Ctrl+C)"
              className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors ${
                isDark
                  ? 'text-slate-300 hover:bg-[#282832] hover:text-indigo-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
              }`}
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={duplicateSelected}
              title="Çoğalt (Ctrl+D)"
              className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors ${
                isDark
                  ? 'text-slate-300 hover:bg-[#282832] hover:text-indigo-400'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600'
              }`}
            >
              <CopyPlus className="w-4 h-4" />
            </button>
            <button
              onClick={deleteSelected}
              title="Sil (Del)"
              className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors ${
                isDark
                  ? 'text-slate-300 hover:bg-red-950/40 hover:text-red-400'
                  : 'text-slate-600 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Shape Library & Templates Panel Toggle */}
        <button
          id="tool-shape-library"
          onClick={() => {
            toggleShapePanel();
            setShowSymbolsMenu(false);
            useStore.getState().setIsPropertiesPanelHidden(true);
          }}
          title={
            language === 'Türkçe'
              ? 'Şekil ve Akış Şeması Şablonları (Kitaplık)'
              : 'Shape Templates & Flowchart Library'
          }
          className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150 ${
            isShapePanelOpen
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/40 scale-105'
              : isDark
              ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Shapes className="w-4 h-4" />
          <span className="sr-only">Templates</span>
        </button>

        {/* Special Marks / Symbols Popover */}
        <div className="relative">
          <button
            id="tool-symbols"
            onClick={() => {
              setShowSymbolsMenu((prev) => !prev);
              setShowMoreMenu(false);
              useStore.getState().setIsPropertiesPanelHidden(true);
            }}
            title={
              language === 'Türkçe'
                ? 'Özel İşaretler ("Okey" ✓, "X" ✗, vb.)'
                : 'Special Marks (Checkmark ✓, Cross ✗, etc.)'
            }
            className={`group relative flex items-center justify-center w-8 h-8 rounded-xl transition-all duration-150 ${
              showSymbolsMenu
                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/40 scale-105'
                : isDark
                ? 'text-slate-300 hover:bg-[#282832] hover:text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCheck className={`w-4 h-4 transition-transform group-hover:scale-110 ${showSymbolsMenu ? 'text-white' : 'text-emerald-500'}`} />
            <span className="sr-only">Özel İşaretler</span>
          </button>

          {showSymbolsMenu && (
            <div
              className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-64 border shadow-2xl rounded-2xl p-3 flex flex-col gap-2 z-50 animate-in fade-in select-none ${
                isDark
                  ? 'bg-[#1e1e24] border-[#31313c] text-slate-100 shadow-black/70'
                  : 'bg-white border-slate-200 text-slate-800 shadow-slate-300/70'
              }`}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/60 dark:border-slate-800/60">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === 'Türkçe' ? 'Özel İşaretler' : 'Special Marks'}</span>
                </span>
                <span className="text-[10px] text-slate-400">1-tıkla ekle</span>
              </div>

              {/* Grid of Marks */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'checkmark', label: 'Okey (✓)', color: '#10b981', bg: '#ecfdf5', icon: Check },
                  { id: 'cross', label: 'X İşareti (✗)', color: '#ef4444', bg: '#fef2f2', icon: X },
                  { id: 'badge-check', label: 'Onay Rozeti', color: '#10b981', bg: '#ecfdf5', icon: BadgeCheck },
                  { id: 'badge-cross', label: 'Hata Rozeti', color: '#ef4444', bg: '#fef2f2', icon: X },
                  { id: 'star', label: 'Yıldız (★)', color: '#f59e0b', bg: '#fef3c7', icon: Star },
                  { id: 'heart', label: 'Kalp (♥)', color: '#ec4899', bg: '#fce7f3', icon: Heart },
                  { id: 'question', label: 'Soru (?)', color: '#3b82f6', bg: '#eff6ff', icon: HelpCircle },
                  { id: 'exclamation', label: 'Ünlem (!)', color: '#f97316', bg: '#fff7ed', icon: AlertCircle },
                ].map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleInsertSpecialMark(item.id)}
                      title={item.label}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl border border-transparent transition-all group ${
                        isDark
                          ? 'hover:bg-[#282834] hover:border-slate-700 active:scale-95'
                          : 'hover:bg-slate-50 hover:border-slate-200 active:scale-95'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shadow-xs transition-transform group-hover:scale-110"
                        style={{ backgroundColor: item.bg, color: item.color }}
                      >
                        <ItemIcon className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <span className="text-[9px] mt-1 font-medium text-slate-600 dark:text-slate-300 truncate max-w-[50px]">
                        {item.id === 'checkmark' ? 'Okey' : item.id === 'cross' ? 'Çarpı' : item.id === 'star' ? 'Yıldız' : item.id === 'heart' ? 'Kalp' : item.id === 'question' ? 'Soru' : item.id === 'exclamation' ? 'Ünlem' : item.id === 'badge-check' ? 'Rozet ✓' : 'Rozet ✗'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Footer action to open full template library */}
              <button
                type="button"
                onClick={() => {
                  setShowSymbolsMenu(false);
                  toggleShapePanel();
                }}
                className={`w-full py-1.5 px-2 mt-0.5 rounded-xl text-[11px] font-medium text-center transition-colors ${
                  isDark
                    ? 'bg-[#282834] hover:bg-[#323242] text-indigo-300'
                    : 'bg-indigo-50/70 hover:bg-indigo-100 text-indigo-600'
                }`}
              >
                {language === 'Türkçe' ? 'Tüm Şablonları & Simgeleri Aç →' : 'Open All Shapes & Templates →'}
              </button>
            </div>
          )}
        </div>

        {/* Divider */}
        <div
          className={`w-[1px] h-5 mx-0.5 ${
            isDark ? 'bg-[#31313c]' : 'bg-slate-200'
          }`}
        />

        {/* More actions menu */}
        <div className="relative">
          <button
            id="tool-more"
            onClick={() => {
              setShowMoreMenu((prev) => !prev);
              useStore.getState().setIsPropertiesPanelHidden(true);
            }}
            title="More Options"
            className={`flex items-center justify-center w-8 h-8 rounded-xl transition-colors ${
              showMoreMenu
                ? isDark
                  ? 'bg-[#2a2a35] text-white'
                  : 'bg-slate-200 text-slate-900'
                : isDark
                ? 'text-slate-400 hover:bg-[#282832] hover:text-slate-200'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MoreVertical className="w-4 h-4" />
            <span className="sr-only">More</span>
          </button>

          {showMoreMenu && (
            <div
              className={`absolute right-0 bottom-full mb-2 w-48 border shadow-xl rounded-2xl p-1.5 flex flex-col gap-1 text-xs z-50 animate-in fade-in ${
                isDark
                  ? 'bg-[#1e1e24] border-[#31313c] text-slate-100 shadow-black/60'
                  : 'bg-white border-slate-200 text-slate-800 shadow-slate-200/60'
              }`}
              onMouseLeave={() => setShowMoreMenu(false)}
            >
              <button
                onClick={handleExportPNG}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded-xl text-left transition-colors ${
                  isDark
                    ? 'hover:bg-[#2a2a35] text-slate-200'
                    : 'hover:bg-indigo-50 hover:text-indigo-600 text-slate-700'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export as PNG</span>
              </button>

              <button
                onClick={() => {
                  fileInputRef.current?.click();
                  setShowMoreMenu(false);
                }}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded-xl text-left transition-colors ${
                  isDark
                    ? 'hover:bg-[#2a2a35] text-slate-200'
                    : 'hover:bg-indigo-50 hover:text-indigo-600 text-slate-700'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Insert Image</span>
              </button>

              <div
                className={`w-full h-[1px] my-0.5 ${
                  isDark ? 'bg-[#31313c]' : 'bg-slate-100'
                }`}
              />

              <button
                onClick={() => {
                  if (confirm('Clear the entire canvas?')) {
                    clearCanvas();
                  }
                  setShowMoreMenu(false);
                }}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded-xl text-left transition-colors ${
                  isDark
                    ? 'text-red-400 hover:bg-red-950/40'
                    : 'text-red-600 hover:bg-red-50'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Canvas</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  </>
  );
};
