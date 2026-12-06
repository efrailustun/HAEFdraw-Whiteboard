import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { MORPH_SHAPE_ITEMS, getMatchingShapeId, MorphShapeItem } from '../data/shapeDefinitions';
import { ShapeIcon } from './ShapeIcon';
import { Search } from 'lucide-react';

interface ShapeMorphPickerProps {
  onSelect?: () => void;
  compact?: boolean;
}

export const ShapeMorphPicker: React.FC<ShapeMorphPickerProps> = ({
  onSelect,
  compact = false,
}) => {
  const language = useStore((s) => s.language);
  const isDark = useStore((s) => s.theme === 'dark' || (s.theme === 'system' && typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));
  const selectedElement = useStore((s) => {
    const id = s.selectedIds?.[0] || s.selectedId;
    return id ? s.elements.find((el) => el.id === id) : null;
  });
  const morphSelectedShapes = useStore((s) => s.morphSelectedShapes);

  const [activeTab, setActiveTab] = useState<'all' | 'symbols' | 'basic' | 'flowchart' | 'architecture'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const currentShapeId = selectedElement ? getMatchingShapeId(selectedElement) : '';

  const handleSelectShape = (item: MorphShapeItem) => {
    morphSelectedShapes(item.type, item.customShape, item.edgeType);
    if (onSelect) {
      onSelect();
    }
  };

  const filteredItems = MORPH_SHAPE_ITEMS.filter((item) => {
    if (activeTab !== 'all' && item.category !== activeTab) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        item.labelTr.toLowerCase().includes(q) ||
        item.labelEn.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div
      className={`flex flex-col gap-2.5 p-3 rounded-2xl border shadow-xl select-none transition-all ${
        compact ? 'w-64 max-h-[320px]' : 'w-full'
      } ${
        isDark
          ? 'bg-[#1e1e28]/98 border-[#343444] text-slate-100 shadow-black/60'
          : 'bg-white/98 border-slate-200 text-slate-800 shadow-slate-300/60'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-slate-200/60 dark:border-slate-800/60">
        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <span>{language === 'Türkçe' ? 'Şekli Değiştir' : 'Change Shape'}</span>
        </span>
        <span className="text-[10px] text-indigo-500 font-medium">
          {selectedElement?.text ? (language === 'Türkçe' ? 'Metin korunur' : 'Keeps text') : ''}
        </span>
      </div>

      {/* Search Input (in non-compact or if desired) */}
      {!compact && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'Türkçe' ? 'Şekil ara...' : 'Search shape...'}
            className={`w-full pl-8 pr-2.5 py-1 text-xs rounded-lg border outline-none transition-all ${
              isDark
                ? 'bg-[#16161f] border-[#2c2c3a] text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500'
            }`}
          />
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#16161f] text-[10px] font-medium">
        {[
          { id: 'all' as const, tr: 'Tümü', en: 'All' },
          { id: 'symbols' as const, tr: 'İşaretler', en: 'Marks' },
          { id: 'basic' as const, tr: 'Temel', en: 'Basic' },
          { id: 'flowchart' as const, tr: 'Akış', en: 'Flow' },
          { id: 'architecture' as const, tr: 'Sistem', en: 'Arch' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-1 px-1.5 rounded-md text-center transition-all ${
              activeTab === tab.id
                ? 'bg-white dark:bg-[#2b2b3a] text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {language === 'Türkçe' ? tab.tr : tab.en}
          </button>
        ))}
      </div>

      {/* Grid of shapes */}
      <div className="grid grid-cols-4 gap-1.5 max-h-[220px] overflow-y-auto pr-0.5 custom-scrollbar">
        {filteredItems.map((item) => {
          const isSelected = item.id === currentShapeId;
          const label = language === 'Türkçe' ? item.labelTr : item.labelEn;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectShape(item)}
              title={label}
              className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-all duration-150 transform hover:scale-105 active:scale-95 group ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-500/30 font-semibold'
                  : isDark
                  ? 'border-[#2c2c3a] bg-[#16161f]/60 hover:bg-[#252533] text-slate-300 hover:border-slate-600'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-center w-7 h-7">
                <ShapeIcon
                  shapeId={item.id}
                  className={`w-6 h-6 transition-transform group-hover:scale-110 ${
                    isSelected ? 'text-indigo-600 dark:text-indigo-400 stroke-[2.2]' : 'stroke-[1.8]'
                  }`}
                />
              </div>
              <span className="text-[9px] line-clamp-1 text-center w-full leading-tight font-medium opacity-90">
                {label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
