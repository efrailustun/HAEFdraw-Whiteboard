import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Keyboard,
  Search,
  Copy,
  ClipboardPaste,
  Scissors,
  RotateCcw,
  RotateCw,
  Trash2,
  Check,
  Sparkles,
  MousePointer,
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Pencil,
  Type,
  Image as ImageIcon,
  Frame,
  Move,
  ZoomIn,
  ArrowsUpFromLine,
  HelpCircle,
  Edit3,
  AlertCircle,
  RefreshCw,
  FileJson,
  Upload,
  Group,
  Ungroup,
  Grid,
  ListTree,
} from 'lucide-react';
import { EraserIcon } from './EraserIcon';
import { useStore } from '../store/useStore';
import {
  DEFAULT_SHORTCUTS,
  recordKeybindingFromEvent,
  ShortcutDef,
} from '../utils/keyboardUtils';

// Map icons to shortcut IDs
const SHORTCUT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  copy: Copy,
  paste: ClipboardPaste,
  cut: Scissors,
  duplicate: Sparkles,
  undo: RotateCcw,
  redo: RotateCw,
  'select-all': Check,
  delete: Trash2,
  'save-scene': FileJson,
  'open-scene': Upload,
  'list-overlay': ListTree,
  'tool-selection': MousePointer,
  'switch-selection-right-click': MousePointer,
  'tool-rect': Square,
  'tool-diamond': Diamond,
  'tool-ellipse': Circle,
  'tool-arrow': ArrowRight,
  'tool-line': Minus,
  'tool-draw': Pencil,
  'tool-text': Type,
  'tool-image': ImageIcon,
  'tool-eraser': EraserIcon,
  'tool-frame': Frame,
  'pan-canvas': Move,
  'zoom-wheel': ZoomIn,
  'zoom-in': ZoomIn,
  'zoom-out': ZoomIn,
  'zoom-reset': ZoomIn,
  'toggle-grid': Grid,
  'toggle-snap-grid': Grid,
  'nudge-1px': ArrowsUpFromLine,
  'nudge-10px': ArrowsUpFromLine,
  constrain: Sparkles,
  'edit-text': Type,
  cancel: X,
  group: Group,
  ungroup: Ungroup,
  'help-toggle': HelpCircle,
};

export const KeyboardShortcutsModal: React.FC = () => {
  const isOpen = useStore((s) => s.isShortcutsModalOpen);
  const setIsOpen = useStore((s) => s.setIsShortcutsModalOpen);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const keybindings = useStore((s) => s.keybindings) || {};
  const updateKeybinding = useStore((s) => s.updateKeybinding);
  const resetKeybindings = useStore((s) => s.resetKeybindings);
  const resetKeybinding = useStore((s) => s.resetKeybinding);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'edit' | 'tools' | 'navigation' | 'transform'>('all');
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [recordedKeysPreview, setRecordedKeysPreview] = useState<string[]>([]);
  const [conflictWarning, setConflictWarning] = useState<{ existingId: string; keys: string[] } | null>(null);
  const [savedSuccessId, setSavedSuccessId] = useState<string | null>(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const isTr = language === 'Türkçe';

  // Count customized shortcuts
  const customizedCount = useMemo(() => {
    let count = 0;
    for (const def of DEFAULT_SHORTCUTS) {
      if (!def.rebindable) continue;
      const current = keybindings[def.id];
      if (current && JSON.stringify(current) !== JSON.stringify(def.defaultKeys)) {
        count++;
      }
    }
    return count;
  }, [keybindings]);

  // Listener for recording new shortcut key combinations
  useEffect(() => {
    if (!recordingId) return;

    const handleKeyDownCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Cancel on Escape
      if (e.key === 'Escape') {
        setRecordingId(null);
        setConflictWarning(null);
        setRecordedKeysPreview([]);
        return;
      }

      // Modifier-only press: show preview of pressed modifier
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
        const tempMods: string[] = [];
        if (e.ctrlKey || e.metaKey) tempMods.push('Ctrl');
        if (e.altKey) tempMods.push('Alt');
        if (e.shiftKey) tempMods.push('Shift');
        setRecordedKeysPreview(tempMods);
        return;
      }

      const recorded = recordKeybindingFromEvent(e);
      if (!recorded || recorded.length === 0) return;

      // Check conflict with other shortcuts
      const conflictItem = DEFAULT_SHORTCUTS.find((item) => {
        if (item.id === recordingId) return false;
        const currentKeys = keybindings[item.id] || item.defaultKeys;
        return JSON.stringify(currentKeys) === JSON.stringify(recorded);
      });

      if (conflictItem) {
        setConflictWarning({ existingId: conflictItem.id, keys: recorded });
      } else {
        setConflictWarning(null);
      }

      // Apply keybinding
      updateKeybinding(recordingId, recorded);
      setSavedSuccessId(recordingId);
      setTimeout(() => setSavedSuccessId(null), 1400);
      setRecordingId(null);
      setRecordedKeysPreview([]);
    };

    window.addEventListener('keydown', handleKeyDownCapture, true);
    return () => window.removeEventListener('keydown', handleKeyDownCapture, true);
  }, [recordingId, keybindings, updateKeybinding]);

  // Close on Escape or click outside when NOT recording
  useEffect(() => {
    if (!isOpen || recordingId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, recordingId, setIsOpen]);

  // Filtered shortcuts based on category and search query
  const filteredShortcuts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return DEFAULT_SHORTCUTS.filter((item) => {
      const matchesCat = activeCategory === 'all' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;

      const label = (isTr ? item.labelTr : item.labelEn).toLowerCase();
      const desc = (isTr ? item.descTr : item.descEn).toLowerCase();
      const currentKeys = (keybindings[item.id] || item.defaultKeys).join(' ').toLowerCase();

      return (
        label.includes(q) ||
        desc.includes(q) ||
        currentKeys.includes(q) ||
        item.id.includes(q)
      );
    });
  }, [activeCategory, searchQuery, isTr, keybindings]);

  if (!isOpen) return null;

  const categories = [
    { id: 'all' as const, label: isTr ? 'Tümü' : 'All' },
    { id: 'edit' as const, label: isTr ? 'Pano & Düzen' : 'Edit & Clipboard' },
    { id: 'tools' as const, label: isTr ? 'Araçlar' : 'Tools' },
    { id: 'navigation' as const, label: isTr ? 'Tuval & Zoom' : 'View & Zoom' },
    { id: 'transform' as const, label: isTr ? 'Hassas Konum' : 'Transform' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !recordingId) setIsOpen(false);
      }}
    >
      <div
        className={`relative flex flex-col w-full max-w-2xl max-h-[90vh] rounded-3xl border shadow-2xl overflow-hidden transition-all duration-150 ${
          isDark
            ? 'bg-[#18181f]/95 border-[#2f2f3d] text-slate-100 shadow-black/80'
            : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-300/60'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-[#2a2a36] bg-[#14141a]' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center border shadow-xs ${
                isDark
                  ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-600'
              }`}
            >
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="shortcuts-modal-title" className="text-sm font-bold tracking-tight">
                  {isTr ? 'Klavye Kısayolları' : 'Keyboard Shortcuts'}
                </h2>
                {customizedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                    {customizedCount} {isTr ? 'özel kısayol' : 'customized'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {isTr
                  ? 'Kısayol tuşlarını istediğiniz tuş kombinasyonuyla özelleştirin'
                  : 'Click any shortcut to customize and rebind your preferred keys'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {customizedCount > 0 && (
              <button
                onClick={() => {
                  if (confirm(isTr ? 'Tüm kısayollar varsayılanlara sıfırlansın mı?' : 'Reset all shortcuts to defaults?')) {
                    resetKeybindings();
                  }
                }}
                title={isTr ? 'Tüm kısayolları varsayılana sıfırla' : 'Reset all shortcuts to defaults'}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-colors ${
                  isDark
                    ? 'border-[#333342] text-slate-300 hover:text-white hover:bg-[#262633]'
                    : 'border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <RefreshCw className="w-3 h-3 text-amber-500" />
                <span>{isTr ? 'Tümünü Sıfırla' : 'Reset All'}</span>
              </button>
            )}

            <button
              onClick={() => {
                setRecordingId(null);
                setIsOpen(false);
              }}
              title={isTr ? 'Kapat (Esc)' : 'Close (Esc)'}
              className={`p-1.5 rounded-xl border transition-colors ${
                isDark
                  ? 'border-transparent text-slate-400 hover:text-white hover:bg-[#282834]'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-200/80'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recording Banner if active */}
        {recordingId && (
          <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-5 py-3 flex items-center justify-between text-xs animate-in slide-in-from-top-2 duration-150 shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
              </span>
              <div>
                <span className="font-bold">
                  {isTr ? 'Yeni tuş kombinasyonuna basın:' : 'Press new key combination:'}{' '}
                </span>
                <span className="text-indigo-200">
                  {(() => {
                    const def = DEFAULT_SHORTCUTS.find((s) => s.id === recordingId);
                    return isTr ? def?.labelTr : def?.labelEn;
                  })()}
                </span>
                {recordedKeysPreview.length > 0 && (
                  <span className="ml-2 px-2 py-0.5 rounded bg-white/20 font-mono font-bold">
                    {recordedKeysPreview.join(' + ')} ...
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={() => {
                setRecordingId(null);
                setConflictWarning(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold transition-colors"
            >
              {isTr ? 'İptal (Esc)' : 'Cancel (Esc)'}
            </button>
          </div>
        )}

        {/* Conflict Warning Notification */}
        {conflictWarning && (
          <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-300 px-5 py-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {isTr
                  ? `"${conflictWarning.keys.join('+')}" kısayolu başka bir işlem için atanmıştı ve güncellendi.`
                  : `"${conflictWarning.keys.join('+')}" was previously assigned and has been updated.`}
              </span>
            </div>
            <button
              onClick={() => setConflictWarning(null)}
              className="text-amber-400 hover:text-amber-200 text-xs ml-2"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Search & Category Tabs */}
        <div className={`p-4 border-b flex flex-col gap-3 ${isDark ? 'border-[#2a2a36]' : 'border-slate-100'}`}>
          {/* Search bar */}
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${
              isDark
                ? 'bg-[#121217] border-[#2f2f3d] focus-within:border-indigo-500'
                : 'bg-slate-50 border-slate-200 focus-within:border-indigo-500'
            }`}
          >
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isTr
                  ? 'Kısayol ara veya tuşa göre filtrele (ör. copy, 1, V, zoom, sil)...'
                  : 'Search shortcuts or filter by key (e.g. copy, 1, V, zoom, delete)...'
              }
              className="w-full bg-transparent outline-none text-xs text-inherit placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-200 text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
            {categories.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isSelected
                      ? isDark
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-indigo-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-[#20202a] text-slate-300 hover:bg-[#282834]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Shortcuts List Content */}
        <div className="flex-1 overflow-y-auto p-4 max-h-[50vh]">
          {filteredShortcuts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>{isTr ? 'Eşleşen kısayol bulunamadı.' : 'No matching shortcuts found.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredShortcuts.map((item) => {
                const Icon = SHORTCUT_ICONS[item.id] || Sparkles;
                const currentKeys = keybindings[item.id] || item.defaultKeys;
                const isCustomized =
                  item.rebindable &&
                  JSON.stringify(currentKeys) !== JSON.stringify(item.defaultKeys);
                const isRecordingThis = recordingId === item.id;
                const wasSaved = savedSuccessId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`group relative flex items-center justify-between gap-3 p-3 rounded-2xl border transition-all ${
                      isRecordingThis
                        ? 'ring-2 ring-indigo-500 bg-indigo-500/10 border-indigo-500/40'
                        : wasSaved
                        ? 'ring-2 ring-emerald-500 bg-emerald-500/10 border-emerald-500/40'
                        : isCustomized
                        ? isDark
                          ? 'bg-[#22222e] border-indigo-500/40 hover:border-indigo-400'
                          : 'bg-indigo-50/40 border-indigo-200 hover:border-indigo-300'
                        : isDark
                        ? 'bg-[#1e1e27]/80 border-[#2b2b38] hover:border-[#3d3d4e]'
                        : 'bg-slate-50/80 border-slate-200/90 hover:border-slate-300'
                    }`}
                  >
                    {/* Left: icon & title */}
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center mt-0.5 transition-colors ${
                          isRecordingThis
                            ? 'bg-indigo-600 text-white animate-pulse'
                            : wasSaved
                            ? 'bg-emerald-600 text-white'
                            : isCustomized
                            ? 'bg-indigo-600 text-white'
                            : isDark
                            ? 'bg-[#282834] text-indigo-400'
                            : 'bg-white text-indigo-600 shadow-xs'
                        }`}
                      >
                        {wasSaved ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Icon className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold leading-tight truncate">
                            {isTr ? item.labelTr : item.labelEn}
                          </span>
                          {isCustomized && (
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-400" />
                          )}
                        </div>
                        <div className="text-[10.5px] text-slate-400 leading-snug line-clamp-1 mt-0.5">
                          {isTr ? item.descTr : item.descEn}
                        </div>
                      </div>
                    </div>

                    {/* Right: Key badges & edit triggers */}
                    <div className="flex items-center gap-1 shrink-0">
                      {isRecordingThis ? (
                        <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-[11px] font-bold animate-pulse shadow-sm">
                          <span>{isTr ? 'Tuşa basın...' : 'Press key...'}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!item.rebindable}
                          onClick={() => {
                            if (item.rebindable) {
                              setRecordingId(item.id);
                              setConflictWarning(null);
                            }
                          }}
                          title={
                            item.rebindable
                              ? isTr
                                ? 'Kısayolu değiştirmek için tıklayın'
                                : 'Click to change shortcut'
                              : isTr
                              ? 'Sabit tuş kombinasyonu'
                              : 'Fixed key sequence'
                          }
                          className={`flex items-center gap-1 p-1 rounded-xl transition-all ${
                            item.rebindable
                              ? 'cursor-pointer hover:scale-105 active:scale-95'
                              : 'cursor-default opacity-85'
                          }`}
                        >
                          {currentKeys.map((k, idx) => (
                            <React.Fragment key={idx}>
                              <kbd
                                className={`px-2 py-1 rounded-lg text-[10.5px] font-mono font-bold border tracking-wider select-none shadow-xs transition-all ${
                                  isCustomized
                                    ? isDark
                                      ? 'bg-indigo-900/60 border-indigo-500/60 text-indigo-100 shadow-indigo-900/40'
                                      : 'bg-indigo-100 border-indigo-300 text-indigo-900 shadow-indigo-200'
                                    : isDark
                                    ? 'bg-[#292936] border-[#3e3e52] text-slate-100 shadow-black/40'
                                    : 'bg-white border-slate-300 text-slate-800 shadow-slate-200'
                                }`}
                              >
                                {k}
                              </kbd>
                              {idx < currentKeys.length - 1 && (
                                <span className="text-slate-400 text-[10px] font-bold">+</span>
                              )}
                            </React.Fragment>
                          ))}

                          {item.rebindable && (
                            <span
                              className={`p-1 rounded-md opacity-40 group-hover:opacity-100 transition-opacity ml-0.5 ${
                                isDark
                                  ? 'text-slate-400 hover:text-white hover:bg-[#343444]'
                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                              }`}
                            >
                              <Edit3 className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      )}

                      {/* Reset single customized shortcut */}
                      {isCustomized && !isRecordingThis && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            resetKeybinding(item.id);
                          }}
                          title={isTr ? 'Varsayılan tuşa sıfırla' : 'Reset to default key'}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isDark
                              ? 'border-[#333342] text-slate-400 hover:text-amber-400 hover:bg-[#282834]'
                              : 'border-slate-200 text-slate-500 hover:text-amber-600 hover:bg-slate-100'
                          }`}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Bar */}
        <div
          className={`flex items-center justify-between px-5 py-3 border-t text-[11px] ${
            isDark ? 'border-[#2a2a36] bg-[#14141a] text-slate-400' : 'border-slate-100 bg-slate-50/70 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
            <span>
              {isTr
                ? 'İpucu: Değiştirmek istediğiniz kısayol tuşuna tıklayıp yeni tuşa basmanız yeterlidir.'
                : 'Tip: Simply click any shortcut key badge and press your new desired key combination.'}
            </span>
          </div>

          <button
            onClick={() => {
              setRecordingId(null);
              setIsOpen(false);
            }}
            className={`px-3 py-1.5 rounded-xl font-semibold border text-xs cursor-pointer transition-all ${
              isDark
                ? 'bg-[#22222e] border-[#363646] text-slate-200 hover:bg-[#2b2b3a]'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isTr ? 'Tamam' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
