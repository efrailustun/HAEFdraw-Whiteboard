import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Search,
  Shapes,
  GripVertical,
  Plus,
  Workflow,
  ArrowRight,
  LayoutTemplate,
  Server,
  Sparkles,
  HelpCircle,
  Check,
  CheckCheck,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  SHAPE_TEMPLATES,
  ShapeTemplateDef,
  TemplateCategory,
} from '../data/shapeTemplates';
import { CanvasElement } from '../types';
import { screenToWorld } from '../utils/mathUtils';
import { collaborationManager } from '../services/collaborationService';

export const ShapeTemplatesPanel: React.FC = () => {
  const isShapePanelOpen = useStore((s) => s.isShapePanelOpen);
  const setIsShapePanelOpen = useStore((s) => s.setIsShapePanelOpen);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);
  const commitToHistory = useStore((s) => s.commitToHistory);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const isTurkish = language === 'Türkçe';

  // Keyboard shortcut: Escape closes panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isShapePanelOpen) {
        setIsShapePanelOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isShapePanelOpen, setIsShapePanelOpen]);

  // Focus search input when panel opens
  useEffect(() => {
    if (isShapePanelOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isShapePanelOpen]);

  const categories = useMemo(() => {
    return [
      { id: 'all' as TemplateCategory, label: isTurkish ? 'Tümü' : 'All', icon: Shapes },
      { id: 'symbols' as TemplateCategory, label: isTurkish ? 'Özel İşaretler' : 'Special Marks', icon: CheckCheck },
      { id: 'flowchart' as TemplateCategory, label: isTurkish ? 'Akış Şeması' : 'Flowchart', icon: Workflow },
      { id: 'arrows' as TemplateCategory, label: isTurkish ? 'Oklar' : 'Arrows', icon: ArrowRight },
      { id: 'templates' as TemplateCategory, label: isTurkish ? 'Hazır Akışlar' : 'Templates', icon: LayoutTemplate },
      { id: 'architecture' as TemplateCategory, label: isTurkish ? 'Sistem & Mimari' : 'System', icon: Server },
    ];
  }, [isTurkish]);

  const filteredTemplates = useMemo(() => {
    return SHAPE_TEMPLATES.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase().trim();
      const inName = item.name.toLowerCase().includes(q);
      const inNameTr = item.nameTr.toLowerCase().includes(q);
      const inDesc = item.description.toLowerCase().includes(q);
      const inDescTr = item.descriptionTr.toLowerCase().includes(q);
      const inBadge = item.badge?.toLowerCase().includes(q);

      return inName || inNameTr || inDesc || inDescTr || inBadge;
    });
  }, [selectedCategory, searchQuery]);

  const showToast = (message: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(message);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  // Helper to instantiate template elements and insert into canvas
  const insertTemplateAtCenter = (template: ShapeTemplateDef) => {
    const rawElements = template.elements;
    if (!rawElements || rawElements.length === 0) return;

    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;

    // Viewport center
    const centerScreenX = window.innerWidth / 2;
    const centerScreenY = window.innerHeight / 2;
    const centerWorld = screenToWorld(
      centerScreenX,
      centerScreenY,
      currentPanX,
      currentPanY,
      currentZoom
    );

    // Calculate bounding box of template elements
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    rawElements.forEach((el) => {
      const x = el.x || 0;
      const y = el.y || 0;
      const w = el.width || 0;
      const h = el.height || 0;
      const elMinX = Math.min(x, x + w);
      const elMaxX = Math.max(x, x + w);
      const elMinY = Math.min(y, y + h);
      const elMaxY = Math.max(y, y + h);
      if (elMinX < minX) minX = elMinX;
      if (elMaxX > maxX) maxX = elMaxX;
      if (elMinY < minY) minY = elMinY;
      if (elMaxY > maxY) maxY = elMaxY;
    });

    const templateW = maxX - minX || 120;
    const templateH = maxY - minY || 60;
    const templateCenterX = minX + templateW / 2;
    const templateCenterY = minY + templateH / 2;

    // Small random offset so repeated clicks don't stack exactly on top
    const jitterX = (Math.random() - 0.5) * 30;
    const jitterY = (Math.random() - 0.5) * 30;

    const dx = centerWorld.x - templateCenterX + jitterX;
    const dy = centerWorld.y - templateCenterY + jitterY;

    // Map IDs if arrows bind to shapes
    const idMap = new Map<string, string>();
    rawElements.forEach((el) => {
      if (el.id) {
        idMap.set(el.id, crypto.randomUUID());
      }
    });

    const newGroupId = rawElements.length > 1 ? crypto.randomUUID() : undefined;

    const instantiated: CanvasElement[] = rawElements.map((el) => {
      const newId = (el.id && idMap.get(el.id)) || crypto.randomUUID();
      const startBinding = el.startBinding
        ? {
            ...el.startBinding,
            elementId: idMap.get(el.startBinding.elementId) || el.startBinding.elementId,
          }
        : undefined;
      const endBinding = el.endBinding
        ? {
            ...el.endBinding,
            elementId: idMap.get(el.endBinding.elementId) || el.endBinding.elementId,
          }
        : undefined;

      const elementGroupId = newGroupId
        ? [...(el.groupIds || []), newGroupId]
        : el.groupIds;

      return {
        id: newId,
        type: el.type || 'rectangle',
        x: (el.x || 0) + dx,
        y: (el.y || 0) + dy,
        width: el.width || 120,
        height: el.height || 60,
        strokeColor: el.strokeColor || '#3b82f6',
        backgroundColor: el.backgroundColor || 'transparent',
        strokeWidth: el.strokeWidth ?? 2,
        roughness: el.roughness ?? 1,
        seed: Math.floor(Math.random() * 2000000000) + 1,
        strokeStyle: el.strokeStyle || 'solid',
        arrowType: el.arrowType,
        arrowheadStart: el.arrowheadStart,
        arrowheadEnd: el.arrowheadEnd,
        midPoint: el.midPoint,
        elbowPoints: el.elbowPoints,
        fillStyle: el.fillStyle || 'solid',
        text: el.text,
        fontSize: el.fontSize,
        fontFamily: el.fontFamily,
        textAlign: el.textAlign || 'center',
        bold: el.bold,
        italic: el.italic,
        edgeType: el.edgeType || 'round',
        customShape: el.customShape,
        frameTitle: el.frameTitle,
        startBinding,
        endBinding,
        groupIds: elementGroupId,
      } as CanvasElement;
    });

    const currentElements = useStore.getState().elements;
    const updated = [...currentElements, ...instantiated];
    useStore.getState().setElements(updated);
    const newIds = instantiated.map((e) => e.id);
    useStore.getState().setSelectedIds(newIds);
    useStore.getState().setSelectedId(newIds[0] || null);
    commitToHistory(updated);

    if (useStore.getState().activeRoomId) {
      instantiated.forEach((el) => {
        collaborationManager.syncElement(el);
      });
    }

    const tplName = isTurkish ? template.nameTr : template.name;
    showToast(isTurkish ? `Eklendi: ${tplName}` : `Added ${tplName} to canvas`);
  };

  const handleDragStart = (e: React.DragEvent, template: ShapeTemplateDef) => {
    const payload = JSON.stringify({
      type: 'shape-template',
      templateId: template.id,
      elements: template.elements,
    });

    e.dataTransfer.setData('application/vnd.shape-template', payload);
    e.dataTransfer.setData('application/json', payload);
    e.dataTransfer.effectAllowed = 'copy';

    // Ghost drag preview image or default drag behavior
    const dragPreview = document.createElement('div');
    dragPreview.style.position = 'absolute';
    dragPreview.style.top = '-1000px';
    dragPreview.style.padding = '8px 14px';
    dragPreview.style.background = isDark ? '#1e1e24' : '#ffffff';
    dragPreview.style.border = '2px solid #6366f1';
    dragPreview.style.borderRadius = '12px';
    dragPreview.style.color = isDark ? '#ffffff' : '#1e293b';
    dragPreview.style.fontSize = '12px';
    dragPreview.style.fontWeight = '600';
    dragPreview.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.3)';
    dragPreview.innerText = isTurkish ? `+ ${template.nameTr}` : `+ ${template.name}`;
    document.body.appendChild(dragPreview);
    e.dataTransfer.setDragImage(dragPreview, 20, 20);
    setTimeout(() => {
      document.body.removeChild(dragPreview);
    }, 0);
  };

  if (!isShapePanelOpen) {
    return null;
  }

  return (
    <aside
      aria-label="Shape Templates Panel"
      className={`fixed top-14 left-3 bottom-4 w-[340px] sm:w-[360px] z-40 flex flex-col rounded-2xl border shadow-2xl backdrop-blur-xl transition-all duration-200 animate-in slide-in-from-left-4 overflow-hidden ${
        isDark
          ? 'bg-[#18181f]/95 border-[#2c2c38] text-slate-100 shadow-black/60'
          : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-slate-300/50'
      }`}
    >
      {/* Toast Alert */}
      {toastMessage && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-lg animate-in fade-in slide-in-from-top-1">
          <Check className="w-3.5 h-3.5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div
        className={`px-4 pt-3.5 pb-3 border-b flex items-center justify-between gap-2 select-none ${
          isDark ? 'border-[#2c2c38]' : 'border-slate-100'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-500">
            <Shapes className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold leading-tight flex items-center gap-1.5">
              <span>{isTurkish ? 'Şekil & Şablon Kitaplığı' : 'Shapes & Templates'}</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500">
                {filteredTemplates.length}
              </span>
            </h2>
            <p className="text-[11px] text-slate-400 leading-none mt-0.5">
              {isTurkish
                ? 'Sürükle-bırak veya tıklayarak ekle'
                : 'Drag & drop or click to insert'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsShapePanelOpen(false)}
          title={isTurkish ? 'Kapat (Esc)' : 'Close (Esc)'}
          className={`flex items-center justify-center w-7 h-7 rounded-lg transition-colors ${
            isDark
              ? 'text-slate-400 hover:bg-[#282834] hover:text-white'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search Bar */}
      <div className="px-3 pt-2.5 pb-2">
        <div
          className={`relative flex items-center rounded-xl border transition-all ${
            isDark
              ? 'bg-[#22222c] border-[#313140] focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/30'
              : 'bg-slate-50 border-slate-200 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/30'
          }`}
        >
          <Search className="w-3.5 h-3.5 ml-3 text-slate-400 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isTurkish
                ? 'Şekil, akış şeması veya şablon ara...'
                : 'Search flowchart shapes, arrows...'
            }
            className="w-full py-1.5 pl-2 pr-7 text-xs bg-transparent outline-none placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="px-3 pb-2 flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all select-none ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 scale-100'
                  : isDark
                  ? 'bg-[#22222c] text-slate-300 hover:bg-[#2c2c3a] hover:text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Templates Grid List */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2.5 custom-scrollbar">
        {filteredTemplates.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4 text-slate-400">
            <Shapes className="w-8 h-8 opacity-30 mb-2 stroke-[1.5]" />
            <p className="text-xs font-semibold text-slate-500">
              {isTurkish ? 'Eşleşen şablon bulunamadı' : 'No templates match your search'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isTurkish
                ? 'Farklı bir arama terimi veya kategori deneyin'
                : 'Try searching for "decision", "arrow", or "database"'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filteredTemplates.map((template) => {
              const title = isTurkish ? template.nameTr : template.name;
              const desc = isTurkish ? template.descriptionTr : template.description;

              return (
                <div
                  key={template.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, template)}
                  onClick={() => insertTemplateAtCenter(template)}
                  title={isTurkish ? `${title} • Tıkla veya Tuvale Sürükle` : `${title} • Click or Drag to Canvas`}
                  className={`group relative flex flex-col rounded-xl border p-2 cursor-grab active:cursor-grabbing transition-all duration-150 transform hover:-translate-y-0.5 select-none ${
                    isDark
                      ? 'bg-[#202029]/80 border-[#2e2e3c] hover:border-indigo-500/70 hover:bg-[#252532] hover:shadow-lg hover:shadow-black/40'
                      : 'bg-white border-slate-200/90 hover:border-indigo-500/70 hover:bg-slate-50/80 hover:shadow-md hover:shadow-slate-200/60'
                  }`}
                >
                  {/* Badge */}
                  {template.badge && (
                    <span className="absolute top-1.5 right-1.5 text-[8.5px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border border-indigo-500/20">
                      {template.badge}
                    </span>
                  )}

                  {/* SVG Shape Preview */}
                  <div className="w-full h-14 flex items-center justify-center mb-1.5 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-black/20 group-hover:scale-[1.02] transition-transform">
                    <svg
                      viewBox="0 0 60 48"
                      className="w-full h-full p-1"
                      dangerouslySetInnerHTML={{ __html: template.previewSvg }}
                    />
                  </div>

                  {/* Template Meta */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11.5px] font-bold tracking-tight text-slate-800 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                        {title}
                      </span>
                      <GripVertical className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>

                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                      {desc}
                    </p>
                  </div>

                  {/* Hover action overlay indicator */}
                  <div className="absolute inset-0 rounded-xl bg-indigo-600/5 dark:bg-indigo-400/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-indigo-500/30" />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div
        className={`px-3 py-2 border-t flex items-center justify-between text-[10.5px] text-slate-400 select-none ${
          isDark ? 'border-[#2c2c38] bg-[#14141a]' : 'border-slate-100 bg-slate-50/80'
        }`}
      >
        <span className="flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>{isTurkish ? 'Tuvale doğrudan sürükleyin' : 'Drag directly onto canvas'}</span>
        </span>
        <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-200/50 dark:bg-zinc-800 text-slate-500">
          Esc: {isTurkish ? 'Kapat' : 'Close'}
        </span>
      </div>
    </aside>
  );
};
