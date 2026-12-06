import React, { useState, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { CanvasElement } from '../types';
import { ShapeIcon } from './ShapeIcon';
import { getMatchingShapeId } from '../data/shapeDefinitions';
import {
  ListFilter,
  CheckSquare,
  Square,
  Layers,
  Search,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  X,
  Maximize2,
  Minimize2,
  Plus,
  Frame as FrameIcon,
  StickyNote,
  Type,
  MoveRight,
  Focus,
  Check,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
} from 'lucide-react';

export interface ExcalidrawListOverlayProps {
  appState?: any;
  elements?: CanvasElement[];
  onSelectElement?: (elementId: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const ExcalidrawListOverlay: React.FC<ExcalidrawListOverlayProps> = ({
  appState,
  elements: propsElements,
  onSelectElement,
  isOpen: propsIsOpen,
  onClose,
}) => {
  const storeElements = useStore((s) => s.elements);
  const elements = propsElements || storeElements;

  const storeIsListOverlayOpen = useStore((s) => s.isListOverlayOpen);
  const setIsListOverlayOpen = useStore((s) => s.setIsListOverlayOpen);
  const isVisible =
    propsIsOpen !== undefined
      ? propsIsOpen
      : appState !== undefined
      ? Boolean(appState)
      : storeIsListOverlayOpen;

  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const setSelectedId = useStore((s) => s.setSelectedId);
  const setSelectedIds = useStore((s) => s.setSelectedIds);
  const updateElement = useStore((s) => s.updateElement);
  const setElements = useStore((s) => s.setElements);
  const deleteElement = useStore((s) => s.deleteElement);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const zoom = useStore((s) => s.zoom);
  const setZoomAndPan = useStore((s) => s.setZoomAndPan);
  const language = useStore((s) => s.language);
  const isDark = useStore((s) => s.theme === 'dark' || (s.theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));

  const isTurkish = language === 'Türkçe';

  // Local state
  const [activeTab, setActiveTab] = useState<'elements' | 'todos' | 'frames'>('elements');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [isMinimized, setIsMinimized] = useState(false);
  const [newTodoText, setNewTodoText] = useState('');
  const [customTodos, setCustomTodos] = useState<Array<{ id: string; text: string; completed: boolean }>>([
    { id: 'todo-1', text: isTurkish ? 'Şema mimarisini tamamla' : 'Complete diagram architecture', completed: true },
    { id: 'todo-2', text: isTurkish ? 'Akış bağlantılarını doğrula' : 'Verify flow connections', completed: false },
  ]);

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      setIsListOverlayOpen(false);
    }
  };

  // Center & focus canvas on an element
  const handleFocusElement = (element: CanvasElement) => {
    setSelectedId(element.id);
    setSelectedIds([element.id]);
    if (onSelectElement) {
      onSelectElement(element.id);
    }

    if (typeof window !== 'undefined') {
      const elCenterX = element.x + element.width / 2;
      const elCenterY = element.y + element.height / 2;
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;

      const targetPanX = viewportW / 2 - elCenterX * zoom;
      const targetPanY = viewportH / 2 - elCenterY * zoom;
      setZoomAndPan(zoom, targetPanX, targetPanY);
    }
  };

  // Layer Reordering: Move up (higher z-index, bring forward)
  const handleMoveUp = (index: number) => {
    if (index >= elements.length - 1) return;
    const next = [...elements];
    const temp = next[index];
    next[index] = next[index + 1];
    next[index + 1] = temp;
    setElements(next);
    commitToHistory(next);
  };

  // Layer Reordering: Move down (lower z-index, send backward)
  const handleMoveDown = (index: number) => {
    if (index <= 0) return;
    const next = [...elements];
    const temp = next[index];
    next[index] = next[index - 1];
    next[index - 1] = temp;
    setElements(next);
    commitToHistory(next);
  };

  // Toggle visibility of element
  const handleToggleVisibility = (element: CanvasElement) => {
    const isHidden = element.opacity === 0;
    const newOpacity = isHidden ? 100 : 0;
    updateElement(element.id, { opacity: newOpacity });
    commitToHistory();
  };

  // Toggle lock of element
  const handleToggleLock = (element: CanvasElement) => {
    updateElement(element.id, { locked: !element.locked });
    commitToHistory();
  };

  // Filtered elements list
  const filteredElements = useMemo(() => {
    return elements.filter((el) => {
      // Type filter
      if (filterType === 'shapes' && !['rectangle', 'diamond', 'ellipse'].includes(el.type) && !el.customShape) {
        return false;
      }
      if (filterType === 'texts' && el.type !== 'text') {
        return false;
      }
      if (filterType === 'stickies' && el.type !== 'sticky') {
        return false;
      }
      if (filterType === 'arrows' && el.type !== 'arrow' && el.type !== 'line') {
        return false;
      }
      if (filterType === 'frames' && el.type !== 'frame') {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const textMatch = el.text?.toLowerCase().includes(q);
        const titleMatch = el.frameTitle?.toLowerCase().includes(q);
        const typeMatch = el.type.toLowerCase().includes(q);
        const customMatch = el.customShape?.toLowerCase().includes(q);
        return Boolean(textMatch || titleMatch || typeMatch || customMatch);
      }
      return true;
    });
  }, [elements, filterType, searchQuery]);

  // Frames list
  const frames = useMemo(() => {
    return elements.filter((el) => el.type === 'frame');
  }, [elements]);

  // Aggregate canvas sticky & checkbox items for Todo Tab
  const canvasTodoItems = useMemo(() => {
    const items: Array<{ id: string; elementId: string; text: string; completed: boolean; source: 'sticky' | 'shape' }> = [];

    elements.forEach((el) => {
      if (el.type === 'sticky' && el.text?.trim()) {
        const lines = el.text.split('\n');
        lines.forEach((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return;
          const isCheck = trimmed.startsWith('- [x]') || trimmed.startsWith('* [x]');
          const isUncheck = trimmed.startsWith('- [ ]') || trimmed.startsWith('* [ ]');
          const cleanText = trimmed.replace(/^[-*]\s*\[[ xX]\]\s*/, '').replace(/^[-*]\s*/, '');

          items.push({
            id: `${el.id}-${idx}`,
            elementId: el.id,
            text: cleanText,
            completed: isCheck,
            source: 'sticky',
          });
        });
      } else if (el.text && (el.text.includes('- [ ]') || el.text.includes('- [x]'))) {
        const lines = el.text.split('\n');
        lines.forEach((line, idx) => {
          const trimmed = line.trim();
          if (trimmed.startsWith('- [ ]') || trimmed.startsWith('- [x]')) {
            const isCompleted = trimmed.startsWith('- [x]');
            const cleanText = trimmed.replace(/^-\s*\[[ xX]\]\s*/, '');
            items.push({
              id: `${el.id}-${idx}`,
              elementId: el.id,
              text: cleanText,
              completed: isCompleted,
              source: 'shape',
            });
          }
        });
      }
    });

    return items;
  }, [elements]);

  // Add custom todo
  const handleAddCustomTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    const newId = `todo-${Date.now()}`;
    setCustomTodos((prev) => [...prev, { id: newId, text: newTodoText.trim(), completed: false }]);
    setNewTodoText('');
  };

  // Spawn todo list as a Sticky Note onto canvas
  const handleSpawnTodosOnCanvas = () => {
    const allTodoLines = [
      ...customTodos.map((t) => `${t.completed ? '- [x]' : '- [ ]'} ${t.text}`),
      ...canvasTodoItems.map((t) => `${t.completed ? '- [x]' : '- [ ]'} ${t.text}`),
    ];
    if (allTodoLines.length === 0) return;

    const content = allTodoLines.join('\n');
    const newSticky: CanvasElement = {
      id: crypto.randomUUID(),
      type: 'sticky',
      x: 100,
      y: 100,
      width: 220,
      height: Math.max(180, allTodoLines.length * 28 + 40),
      strokeColor: '#fef08a',
      backgroundColor: '#fef9c3',
      strokeWidth: 1,
      roughness: 0,
      seed: Math.floor(Math.random() * 2000000000) + 1,
      text: content,
      fontSize: 16,
      fontFamily: 'sans-serif',
      textAlign: 'left',
    };

    const next = [...elements, newSticky];
    setElements(next);
    commitToHistory(next);
    handleFocusElement(newSticky);
  };

  // Helper to get friendly element name
  const getElementName = (el: CanvasElement): string => {
    if (el.frameTitle) return el.frameTitle;
    if (el.text && el.text.trim()) {
      const firstLine = el.text.trim().split('\n')[0];
      return firstLine.length > 25 ? `${firstLine.slice(0, 25)}...` : firstLine;
    }
    if (el.customShape) {
      const names: Record<string, string> = {
        cylinder: isTurkish ? 'Silindir (Veritabanı)' : 'Cylinder (Database)',
        parallelogram: isTurkish ? 'Paralelkenar (Veri)' : 'Parallelogram (Data)',
        document: isTurkish ? 'Belge (Rapor)' : 'Document',
        hexagon: isTurkish ? 'Altıgen (Döngü)' : 'Hexagon',
        cloud: isTurkish ? 'Bulut (Ağ)' : 'Cloud',
        server: isTurkish ? 'Sunucu (Server)' : 'Server',
        queue: isTurkish ? 'Kuyruk (Queue)' : 'Queue',
        actor: isTurkish ? 'Aktör (Kullanıcı)' : 'Actor',
        capsule: isTurkish ? 'Kapsül' : 'Capsule',
        subroutine: isTurkish ? 'Alt Yordam' : 'Subroutine',
        trapezoid: isTurkish ? 'Yamuk' : 'Trapezoid',
        delay: isTurkish ? 'Gecikme' : 'Delay',
      };
      return names[el.customShape] || el.customShape;
    }
    const typeNames: Record<string, string> = {
      rectangle: el.edgeType === 'round' ? (isTurkish ? 'Yuvarlak Dikdörtgen' : 'Rounded Box') : (isTurkish ? 'Dikdörtgen' : 'Rectangle'),
      diamond: isTurkish ? 'Baklava (Karar)' : 'Diamond (Decision)',
      ellipse: isTurkish ? 'Daire / Elips' : 'Ellipse / Circle',
      arrow: isTurkish ? 'Bağlantı Oku' : 'Arrow Connector',
      line: isTurkish ? 'Çizgi' : 'Line',
      text: isTurkish ? 'Metin Alanı' : 'Text Block',
      sticky: isTurkish ? 'Yapışkan Not' : 'Sticky Note',
      freedraw: isTurkish ? 'Serbest Çizim' : 'Freehand Drawing',
      frame: isTurkish ? 'Çerçeve' : 'Frame',
      image: isTurkish ? 'Görsel' : 'Image',
    };
    return typeNames[el.type] || el.type;
  };

  if (!isVisible) {
    return null;
  }

  return (
    <aside
      id="excalidraw-list-overlay"
      aria-label={isTurkish ? 'Tuval Liste ve Katman Paneli' : 'Canvas List & Layer Overlay'}
      className={`fixed right-4 top-16 z-30 flex flex-col rounded-2xl border shadow-2xl backdrop-blur-xl transition-all duration-200 select-none ${
        isMinimized ? 'w-64' : 'w-80 max-h-[calc(100vh-5rem)]'
      } ${
        isDark
          ? 'bg-[#181822]/95 border-[#2e2e3e] text-slate-100 shadow-black/60'
          : 'bg-white/95 border-slate-200 text-slate-800 shadow-slate-300/60'
      }`}
    >
      {/* HEADER */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-500">
            <ListFilter className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold tracking-tight">
            {isTurkish ? 'Liste & Katmanlar' : 'List & Layers'}
          </span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            {elements.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* Minimize / Maximize */}
          <button
            type="button"
            onClick={() => setIsMinimized((prev) => !prev)}
            title={isMinimized ? (isTurkish ? 'Genişlet' : 'Expand') : (isTurkish ? 'Daralt' : 'Collapse')}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Close */}
          <button
            type="button"
            onClick={handleClose}
            title={isTurkish ? 'Kapat' : 'Close'}
            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* TABS */}
          <div className="flex items-center gap-1 p-1 mx-3 mt-2.5 rounded-xl bg-slate-100 dark:bg-[#12121a] text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('elements')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'elements'
                  ? 'bg-white dark:bg-[#252536] text-indigo-600 dark:text-indigo-400 font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isTurkish ? 'Öğeler' : 'Elements'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('todos')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'todos'
                  ? 'bg-white dark:bg-[#252536] text-indigo-600 dark:text-indigo-400 font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{isTurkish ? 'Görevler' : 'Todos'}</span>
              {(customTodos.length > 0 || canvasTodoItems.length > 0) && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('frames')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-all ${
                activeTab === 'frames'
                  ? 'bg-white dark:bg-[#252536] text-indigo-600 dark:text-indigo-400 font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FrameIcon className="w-3.5 h-3.5" />
              <span>{isTurkish ? 'Çerçeveler' : 'Frames'}</span>
              {frames.length > 0 && (
                <span className="text-[10px] opacity-75 font-normal">({frames.length})</span>
              )}
            </button>
          </div>

          {/* TAB 1: ELEMENTS & LAYERS */}
          {activeTab === 'elements' && (
            <div className="flex flex-col gap-2 p-3 overflow-hidden flex-1">
              {/* Search & Filter */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isTurkish ? 'Öğe veya metin ara...' : 'Search element or text...'}
                  className={`w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                    isDark
                      ? 'bg-[#12121a] border-[#2c2c3e] text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500'
                  }`}
                />
              </div>

              {/* Type Filter Chips */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[10px] font-medium custom-scrollbar">
                {[
                  { id: 'all', label: isTurkish ? 'Tümü' : 'All' },
                  { id: 'shapes', label: isTurkish ? 'Şekiller' : 'Shapes' },
                  { id: 'texts', label: isTurkish ? 'Metinler' : 'Texts' },
                  { id: 'stickies', label: isTurkish ? 'Notlar' : 'Stickies' },
                  { id: 'arrows', label: isTurkish ? 'Oklar' : 'Arrows' },
                  { id: 'frames', label: isTurkish ? 'Çerçeve' : 'Frames' },
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setFilterType(chip.id)}
                    className={`px-2 py-0.5 rounded-full shrink-0 border transition-all ${
                      filterType === chip.id
                        ? 'bg-indigo-500/15 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold'
                        : isDark
                        ? 'border-slate-800 text-slate-400 hover:text-slate-200'
                        : 'border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              {/* Elements List */}
              <div className="flex flex-col gap-1 overflow-y-auto max-h-[320px] pr-0.5 custom-scrollbar">
                {filteredElements.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    {searchQuery ? (isTurkish ? 'Eşleşen öğe bulunamadı' : 'No matching elements') : (isTurkish ? 'Tuval boş' : 'Canvas is empty')}
                  </div>
                ) : (
                  // Display from top to bottom (reverse elements array so topmost z-index is first)
                  [...filteredElements].reverse().map((element, displayIdx) => {
                    const actualIdx = elements.findIndex((el) => el.id === element.id);
                    const isSelected = selectedId === element.id || (selectedIds && selectedIds.includes(element.id));
                    const isHidden = element.opacity === 0;

                    return (
                      <div
                        key={element.id}
                        onClick={() => handleFocusElement(element)}
                        className={`group flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-500/15 border-indigo-500 ring-1 ring-indigo-500/30'
                            : isDark
                            ? 'bg-[#12121a]/60 border-[#252534] hover:bg-[#1a1a26] text-slate-300'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80 text-slate-700'
                        }`}
                      >
                        {/* Left Info: Icon + Name */}
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div
                            className="flex items-center justify-center w-6 h-6 rounded-lg shrink-0"
                            style={{
                              backgroundColor: element.backgroundColor && element.backgroundColor !== 'transparent' ? element.backgroundColor : 'rgba(99, 102, 241, 0.1)',
                              color: element.strokeColor && element.strokeColor !== 'transparent' ? element.strokeColor : '#6366f1',
                            }}
                          >
                            {element.type === 'sticky' ? (
                              <StickyNote className="w-3.5 h-3.5" />
                            ) : element.type === 'text' ? (
                              <Type className="w-3.5 h-3.5" />
                            ) : element.type === 'arrow' || element.type === 'line' ? (
                              <MoveRight className="w-3.5 h-3.5" />
                            ) : element.type === 'frame' ? (
                              <FrameIcon className="w-3.5 h-3.5" />
                            ) : (
                              <ShapeIcon shapeId={getMatchingShapeId(element)} className="w-3.5 h-3.5" />
                            )}
                          </div>

                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-[11px] truncate leading-tight">
                              {getElementName(element)}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono truncate">
                              {Math.round(element.x)}, {Math.round(element.y)} • {Math.round(element.width)}×{Math.round(element.height)}
                            </span>
                          </div>
                        </div>

                        {/* Right Actions: Eye, Lock, Up, Down, Delete */}
                        <div className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                          {/* Visibility */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleVisibility(element);
                            }}
                            title={isHidden ? (isTurkish ? 'Göster' : 'Show') : (isTurkish ? 'Gizle' : 'Hide')}
                            className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${
                              isHidden ? 'text-amber-500' : 'text-slate-400'
                            }`}
                          >
                            {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </button>

                          {/* Lock */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleLock(element);
                            }}
                            title={element.locked ? (isTurkish ? 'Kilidi Aç' : 'Unlock') : (isTurkish ? 'Kilitle' : 'Lock')}
                            className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${
                              element.locked ? 'text-rose-500' : 'text-slate-400'
                            }`}
                          >
                            {element.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          </button>

                          {/* Move Up in Z-index */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveUp(actualIdx);
                            }}
                            disabled={actualIdx >= elements.length - 1}
                            title={isTurkish ? 'Öne Getir (Z-Index +1)' : 'Bring Forward'}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-20 text-slate-400 transition-colors"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>

                          {/* Move Down in Z-index */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveDown(actualIdx);
                            }}
                            disabled={actualIdx <= 0}
                            title={isTurkish ? 'Arkaya Gönder (Z-Index -1)' : 'Send Backward'}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-20 text-slate-400 transition-colors"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteElement(element.id);
                              commitToHistory();
                            }}
                            title={isTurkish ? 'Sil' : 'Delete'}
                            className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 2: TODOS & CHECKLISTS */}
          {activeTab === 'todos' && (
            <div className="flex flex-col gap-2.5 p-3 overflow-hidden flex-1">
              {/* Add New Todo Form */}
              <form onSubmit={handleAddCustomTodo} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  placeholder={isTurkish ? 'Yeni görev ekle...' : 'Add new task...'}
                  className={`flex-1 px-3 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                    isDark
                      ? 'bg-[#12121a] border-[#2c2c3e] text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500'
                  }`}
                />
                <button
                  type="submit"
                  disabled={!newTodoText.trim()}
                  className="p-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition-colors cursor-pointer"
                  title={isTurkish ? 'Görevi Listeye Ekle' : 'Add Task to List'}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              {/* Action: Spawn as Sticky on Canvas */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  {isTurkish ? 'Görev Listesi' : 'Task Checklist'}
                </span>
                <button
                  type="button"
                  onClick={handleSpawnTodosOnCanvas}
                  className="flex items-center gap-1 text-[10px] font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                  title={isTurkish ? 'Görevleri tuvale yapışkan not olarak yerleştir' : 'Place tasks as sticky note on canvas'}
                >
                  <StickyNote className="w-3 h-3" />
                  <span>{isTurkish ? 'Tuvale Not Olarak Ekle' : 'Add to Canvas'}</span>
                </button>
              </div>

              {/* Todo Items */}
              <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[300px] pr-0.5 custom-scrollbar">
                {customTodos.map((todo) => (
                  <div
                    key={todo.id}
                    className={`flex items-center justify-between p-2 rounded-xl border text-xs transition-all ${
                      todo.completed
                        ? 'opacity-60 bg-emerald-500/5 border-emerald-500/20'
                        : isDark
                        ? 'bg-[#12121a]/60 border-[#252534]'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCustomTodos((prev) =>
                          prev.map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t))
                        );
                      }}
                      className="flex items-center gap-2 flex-1 text-left cursor-pointer"
                    >
                      {todo.completed ? (
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className={`text-[11px] leading-tight ${todo.completed ? 'line-through text-slate-400' : 'font-medium'}`}>
                        {todo.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomTodos((prev) => prev.filter((t) => t.id !== todo.id))}
                      className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                      title={isTurkish ? 'Sil' : 'Delete'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* Scanned Items from Canvas Shapes */}
                {canvasTodoItems.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-[10px] font-semibold text-slate-400 mb-1 block">
                      {isTurkish ? 'Tuvalden Algılanan Maddeler' : 'Detected from Canvas'}
                    </span>
                    {canvasTodoItems.map((item) => {
                      const targetEl = elements.find((el) => el.id === item.elementId);
                      return (
                        <div
                          key={item.id}
                          onClick={() => targetEl && handleFocusElement(targetEl)}
                          className={`flex items-center justify-between p-2 mb-1 rounded-xl border text-xs cursor-pointer transition-all ${
                            item.completed
                              ? 'opacity-60 bg-emerald-500/5 border-emerald-500/20'
                              : isDark
                              ? 'bg-[#12121a]/60 border-[#252534] hover:bg-[#1a1a26]'
                              : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {item.completed ? (
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className={`text-[11px] truncate leading-tight ${item.completed ? 'line-through text-slate-400' : 'font-medium'}`}>
                              {item.text}
                            </span>
                          </div>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">
                            {item.source === 'sticky' ? (isTurkish ? 'Not' : 'Sticky') : (isTurkish ? 'Şema' : 'Shape')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: FRAMES & OUTLINE */}
          {activeTab === 'frames' && (
            <div className="flex flex-col gap-2 p-3 overflow-hidden flex-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {isTurkish ? 'Tuval Çerçeveleri & Bölümler' : 'Whiteboard Frames & Sections'}
              </span>

              <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[320px] pr-0.5 custom-scrollbar">
                {frames.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    {isTurkish ? 'Henüz çerçeve eklenmedi ("F" tuşuna basarak çerçeve ekleyin)' : 'No frames yet (Press "F" to draw a frame)'}
                  </div>
                ) : (
                  frames.map((frame, idx) => {
                    const isSelected = selectedId === frame.id;
                    return (
                      <div
                        key={frame.id}
                        onClick={() => handleFocusElement(frame)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-blue-500/15 border-blue-500 ring-1 ring-blue-500/30'
                            : isDark
                            ? 'bg-[#12121a]/60 border-[#252534] hover:bg-[#1a1a26]'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex items-center justify-center w-6 h-6 rounded-lg bg-blue-500/10 text-blue-500 font-bold text-[10px]">
                            {idx + 1}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-[11px]">
                              {frame.frameTitle || `Frame ${idx + 1}`}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                              {Math.round(frame.width)} × {Math.round(frame.height)} px
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFocusElement(frame);
                          }}
                          className="flex items-center gap-1 text-[10px] font-semibold text-blue-500 hover:underline"
                        >
                          <Focus className="w-3 h-3" />
                          <span>{isTurkish ? 'Odaklan' : 'Jump to'}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* FOOTER */}
          <div className="flex items-center justify-between px-3.5 py-2 border-t border-slate-200/70 dark:border-slate-800/80 text-[10px] text-slate-400">
            <span>
              {isTurkish ? `${elements.length} öğe tuvalde` : `${elements.length} items on board`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const allIds = elements.map((el) => el.id);
                  setSelectedIds(allIds);
                }}
                className="hover:text-indigo-500 transition-colors font-medium cursor-pointer"
              >
                {isTurkish ? 'Tümünü Seç' : 'Select All'}
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
};

export default ExcalidrawListOverlay;
