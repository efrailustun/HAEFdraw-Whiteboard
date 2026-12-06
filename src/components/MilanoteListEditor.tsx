import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { CanvasElement, ChecklistItem, ChecklistStyle } from '../types';
import {
  CheckSquare,
  List,
  ListOrdered,
  Plus,
  Trash2,
  X,
  Check,
  RotateCcw,
  Palette,
  GripVertical,
} from 'lucide-react';

interface MilanoteListEditorProps {
  element: CanvasElement;
  onClose: () => void;
  screenPos?: { x: number; y: number };
}

const MILANOTE_PALETTE = [
  { nameTr: 'Klasik Beyaz', nameEn: 'Classic White', color: '#ffffff' },
  { nameTr: 'Güneş Sarısı', nameEn: 'Sunny Yellow', color: '#fef08a' },
  { nameTr: 'Nane Yeşili', nameEn: 'Mint Green', color: '#bbf7d0' },
  { nameTr: 'Gökyüzü Mavisi', nameEn: 'Sky Blue', color: '#bae6fd' },
  { nameTr: 'Lavanta Moru', nameEn: 'Lavender', color: '#e9d5ff' },
  { nameTr: 'Gül Pembesi', nameEn: 'Blush Pink', color: '#fbcfe8' },
  { nameTr: 'Koyu Grafit', nameEn: 'Dark Graphite', color: '#1e1e28' },
];

export const MilanoteListEditor: React.FC<MilanoteListEditorProps> = ({
  element,
  onClose,
  screenPos,
}) => {
  const language = useStore((s) => s.language);
  const theme = useStore((s) => s.theme);
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const updateElement = useStore((s) => s.updateElement);
  const addChecklistItem = useStore((s) => s.addChecklistItem);
  const toggleChecklistItem = useStore((s) => s.toggleChecklistItem);
  const updateChecklistItem = useStore((s) => s.updateChecklistItem);
  const removeChecklistItem = useStore((s) => s.removeChecklistItem);
  const setChecklistStyle = useStore((s) => s.setChecklistStyle);
  const setChecklistTitle = useStore((s) => s.setChecklistTitle);
  const setAllChecklistItemsCompleted = useStore((s) => s.setAllChecklistItemsCompleted);

  const [newItemText, setNewItemText] = useState('');
  const itemInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const items = element.checklistItems || [];
  const completedCount = items.filter((it) => it.completed).length;
  const totalCount = items.length;
  const currentStyle: ChecklistStyle = element.checklistStyle || 'checkbox';

  // Handle escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleAddNewItem = (text?: string) => {
    const itemText = text !== undefined ? text : newItemText.trim();
    addChecklistItem(element.id, itemText || undefined);
    setNewItemText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs select-none animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md rounded-2xl border shadow-2xl flex flex-col overflow-hidden transition-all duration-200 transform scale-100 ${
          isDark
            ? 'bg-[#1e1e28] border-[#383848] text-slate-100 shadow-black/80'
            : 'bg-white border-slate-200 text-slate-800 shadow-slate-300/80'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-[#2e2e3e]">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-500">
              <CheckSquare className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-xs font-bold leading-tight">
                {language === 'Türkçe' ? 'Milanote Liste Düzenleyici' : 'Milanote List Editor'}
              </h3>
              <p className="text-[10px] text-slate-400">
                {totalCount > 0
                  ? `${completedCount} / ${totalCount} ${
                      language === 'Türkçe' ? 'tamamlandı' : 'completed'
                    }`
                  : language === 'Türkçe'
                  ? 'Henüz madde yok'
                  : 'No items yet'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#282838] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Title Input & List Style Selector */}
        <div className="p-4 flex flex-col gap-3">
          {/* Title row */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {language === 'Türkçe' ? 'Liste Başlığı' : 'List Title'}
            </label>
            <input
              type="text"
              value={element.checklistTitle || ''}
              placeholder={language === 'Türkçe' ? 'Örn: Yapılacaklar, Sprint Planı...' : 'E.g: To-do List, Sprint...'}
              onChange={(e) => setChecklistTitle(element.id, e.target.value)}
              className={`w-full px-3 py-1.5 text-xs font-semibold rounded-lg border outline-none transition-all ${
                isDark
                  ? 'bg-[#151520] border-[#313142] text-slate-100 focus:border-indigo-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-500'
              }`}
            />
          </div>

          {/* List Style Buttons */}
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {language === 'Türkçe' ? 'Liste Stili' : 'List Style'}
            </label>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#151520]">
              <button
                type="button"
                onClick={() => setChecklistStyle(element.id, 'checkbox')}
                title={language === 'Türkçe' ? 'Onay Kutusu (Checkbox)' : 'Checkbox List'}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  currentStyle === 'checkbox'
                    ? 'bg-white dark:bg-[#2b2b3a] text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{language === 'Türkçe' ? 'Kutu' : 'Check'}</span>
              </button>

              <button
                type="button"
                onClick={() => setChecklistStyle(element.id, 'bullet')}
                title={language === 'Türkçe' ? 'Madde İmleri (Bullet)' : 'Bullet List'}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  currentStyle === 'bullet'
                    ? 'bg-white dark:bg-[#2b2b3a] text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{language === 'Türkçe' ? 'Madde' : 'Bullet'}</span>
              </button>

              <button
                type="button"
                onClick={() => setChecklistStyle(element.id, 'number')}
                title={language === 'Türkçe' ? 'Numaralı Liste' : 'Numbered List'}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  currentStyle === 'number'
                    ? 'bg-white dark:bg-[#2b2b3a] text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                <span>{language === 'Türkçe' ? 'Sayı' : 'Number'}</span>
              </button>
            </div>
          </div>

          {/* Card Color Palette */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Palette className="w-3.5 h-3.5" />
              <span>{language === 'Türkçe' ? 'Kart Rengi' : 'Card Color'}</span>
            </span>
            <div className="flex items-center gap-1.5">
              {MILANOTE_PALETTE.map((pal) => {
                const isSelected =
                  (element.backgroundColor || '#ffffff').toLowerCase() === pal.color.toLowerCase();
                return (
                  <button
                    key={pal.color}
                    type="button"
                    onClick={() => updateElement(element.id, { backgroundColor: pal.color })}
                    title={language === 'Türkçe' ? pal.nameTr : pal.nameEn}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      isSelected ? 'ring-2 ring-indigo-500 scale-110' : 'hover:scale-105'
                    }`}
                    style={{
                      backgroundColor: pal.color,
                      borderColor: pal.color === '#ffffff' ? '#cbd5e1' : 'transparent',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Items List Scroll Container */}
          <div className="mt-2 flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1">
            {items.map((item, index) => {
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all ${
                    item.completed
                      ? 'bg-slate-50/50 dark:bg-[#161622]/40 border-slate-200/50 dark:border-slate-800/60 opacity-80'
                      : isDark
                      ? 'bg-[#191924] border-[#2c2c3c]'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {/* Checkbox toggle button */}
                  <button
                    type="button"
                    onClick={() => toggleChecklistItem(element.id, item.id)}
                    className={`flex items-center justify-center w-5 h-5 rounded-md border transition-all ${
                      item.completed
                        ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                        : isDark
                        ? 'border-slate-600 hover:border-emerald-400 bg-transparent'
                        : 'border-slate-300 hover:border-emerald-500 bg-white'
                    }`}
                  >
                    {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  {/* Text input */}
                  <input
                    ref={(el) => (itemInputRefs.current[item.id] = el)}
                    type="text"
                    value={item.text}
                    onChange={(e) => updateChecklistItem(element.id, item.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddNewItem('');
                      } else if (e.key === 'Backspace' && !item.text && items.length > 1) {
                        e.preventDefault();
                        removeChecklistItem(element.id, item.id);
                      }
                    }}
                    placeholder={language === 'Türkçe' ? 'Madde yazın...' : 'Type an item...'}
                    className={`flex-1 px-2 py-1 text-xs bg-transparent outline-none transition-all ${
                      item.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : isDark
                        ? 'text-slate-100'
                        : 'text-slate-800'
                    }`}
                  />

                  {/* Delete Item Button */}
                  <button
                    type="button"
                    onClick={() => removeChecklistItem(element.id, item.id)}
                    title={language === 'Türkçe' ? 'Maddeyi Sil' : 'Delete item'}
                    className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Quick Add Row */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newItemText.trim()) {
                  e.preventDefault();
                  handleAddNewItem();
                }
              }}
              placeholder={language === 'Türkçe' ? '+ Yeni madde ekle (Enter)...' : '+ Add new item (Enter)...'}
              className={`flex-1 px-3 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                isDark
                  ? 'bg-[#151520] border-[#313142] text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500'
              }`}
            />
            <button
              type="button"
              onClick={() => handleAddNewItem()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{language === 'Türkçe' ? 'Ekle' : 'Add'}</span>
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-[#171720] border-t border-slate-200/80 dark:border-[#2e2e3e]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAllChecklistItemsCompleted(element.id, true)}
              className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              {language === 'Türkçe' ? 'Tümünü Tamamla' : 'Check All'}
            </button>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <button
              type="button"
              onClick={() => setAllChecklistItemsCompleted(element.id, false)}
              className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline"
            >
              {language === 'Türkçe' ? 'Sıfırla' : 'Uncheck All'}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-[#2b2b3a] hover:bg-slate-300 dark:hover:bg-[#38384c] text-xs font-semibold transition-colors"
          >
            {language === 'Türkçe' ? 'Kapat' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
