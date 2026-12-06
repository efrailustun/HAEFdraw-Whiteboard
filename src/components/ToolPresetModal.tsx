import React, { useState, useEffect, useRef } from 'react';
import {
  Square,
  Diamond,
  Circle,
  ArrowRight,
  Minus,
  Type,
  X,
  Save,
  RotateCcw,
  Check,
  Ban,
  Sliders,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  PresetToolId,
  ToolPresetValues,
  StrokeStyle,
  ArrowType,
  Arrowhead,
  EdgeType,
  TextAlign,
} from '../types';
import rough from 'roughjs/bundled/rough.esm';

interface ToolMeta {
  id: PresetToolId;
  num: string;
  nameTr: string;
  nameEn: string;
  icon: React.ComponentType<{ className?: string }>;
  descriptionTr: string;
}

const PRESET_TOOLS: ToolMeta[] = [
  {
    id: 'rectangle',
    num: '2',
    nameTr: 'Dikdörtgen',
    nameEn: 'Rectangle',
    icon: Square,
    descriptionTr: '2 tuşu veya menüden seçildiğinde kullanılacak varsayılan dikdörtgen ayarları.',
  },
  {
    id: 'diamond',
    num: '3',
    nameTr: 'Eşkenar Dörtgen',
    nameEn: 'Diamond',
    icon: Diamond,
    descriptionTr: '3 tuşu veya menüden seçildiğinde kullanılacak varsayılan eşkenar dörtgen ayarları.',
  },
  {
    id: 'ellipse',
    num: '4',
    nameTr: 'Elips / Çember',
    nameEn: 'Ellipse',
    icon: Circle,
    descriptionTr: '4 tuşu veya menüden seçildiğinde kullanılacak varsayılan elips ayarları.',
  },
  {
    id: 'arrow',
    num: '5',
    nameTr: 'Ok',
    nameEn: 'Arrow',
    icon: ArrowRight,
    descriptionTr: '5 tuşu veya menüden seçildiğinde kullanılacak varsayılan bağlayıcı ok ayarları.',
  },
  {
    id: 'line',
    num: '6',
    nameTr: 'Çizgi',
    nameEn: 'Line',
    icon: Minus,
    descriptionTr: '6 tuşu veya menüden seçildiğinde kullanılacak varsayılan düz çizgi ayarları.',
  },
  {
    id: 'text',
    num: '8',
    nameTr: 'Metin',
    nameEn: 'Text',
    icon: Type,
    descriptionTr: '8 tuşu veya menüden seçildiğinde kullanılacak varsayılan metin kutusu ayarları.',
  },
];

const STROKE_PALETTE = [
  '#1e293b', // Black / Slate
  '#e03131', // Red
  '#2f9e44', // Green
  '#1971c2', // Blue
  '#f08c00', // Orange
  '#9c36b5', // Purple
  '#099268', // Teal
  '#f59f00', // Yellow
];

const BG_PALETTE = [
  'transparent',
  '#ffc9c9',
  '#b2f2bb',
  '#a5d8ff',
  '#ffec99',
  '#eebefa',
  '#c3fae8',
  '#fed85d',
];

const FONTS_LIST = [
  { id: 'excalifont', name: 'Excalifont (El Yazısı)' },
  { id: 'comic-shanns', name: 'Comic Shanns' },
  { id: 'nunito', name: 'Nunito (Modern)' },
  { id: 'lilita-one', name: 'Lilita One (Kalın)' },
  { id: 'caveat', name: 'Caveat (Doğal)' },
  { id: 'roboto-mono', name: 'Roboto Mono (Kod)' },
  { id: 'playfair-display', name: 'Playfair Display (Serif)' },
];

export const ToolPresetModal: React.FC = () => {
  const activePresetModalTool = useStore((s) => s.activePresetModalTool);
  const setActivePresetModalTool = useStore((s) => s.setActivePresetModalTool);
  const toolPresets = useStore((s) => s.toolPresets);
  const saveToolPreset = useStore((s) => s.saveToolPreset);
  const resetToolPreset = useStore((s) => s.resetToolPreset);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [selectedTool, setSelectedTool] = useState<PresetToolId>('rectangle');
  const [formValues, setFormValues] = useState<ToolPresetValues>({});
  const [savedSuccessMsg, setSavedSuccessMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const bgColorInputRef = useRef<HTMLInputElement | null>(null);

  // Sync selectedTool with activePresetModalTool when modal opens
  useEffect(() => {
    if (activePresetModalTool) {
      setSelectedTool(activePresetModalTool);
    }
  }, [activePresetModalTool]);

  // Load current values whenever selectedTool changes
  useEffect(() => {
    const st = useStore.getState();
    const existing = st.toolPresets[selectedTool];
    const defaultColor = isDark ? '#f8fafc' : '#1e293b';

    if (existing) {
      setFormValues({ ...existing });
    } else {
      // Sensible defaults
      if (selectedTool === 'text') {
        setFormValues({
          strokeColor: defaultColor,
          fontSize: 22,
          fontFamily: 'excalifont',
          textAlign: 'left',
          opacity: 100,
        });
      } else if (selectedTool === 'arrow') {
        setFormValues({
          strokeColor: defaultColor,
          strokeWidth: 2,
          strokeStyle: 'solid',
          arrowType: 'elbow',
          arrowheadStart: 'none',
          arrowheadEnd: 'arrow',
          roughness: 1.2,
          edgeType: 'round',
          opacity: 100,
        });
      } else if (selectedTool === 'line') {
        setFormValues({
          strokeColor: defaultColor,
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1.2,
          opacity: 100,
        });
      } else {
        // rectangle, diamond, ellipse
        setFormValues({
          strokeColor: defaultColor,
          backgroundColor: 'transparent',
          strokeWidth: 2,
          strokeStyle: 'solid',
          fillStyle: 'hachure',
          roughness: 1.2,
          edgeType: 'round',
          opacity: 100,
        });
      }
    }
    setSavedSuccessMsg(null);
  }, [selectedTool, isDark]);

  // Live Canvas Preview
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = 240;
    const h = 150;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);

    // Subtle background
    ctx.fillStyle = isDark ? '#1a1a22' : '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    const rc = rough.canvas(canvas);
    const stroke = formValues.strokeColor || (isDark ? '#f8fafc' : '#1e293b');
    const bg = formValues.backgroundColor || 'transparent';
    const strokeWidth = formValues.strokeWidth || 2;
    const roughness = formValues.roughness !== undefined ? formValues.roughness : 1.2;
    const strokeStyle = formValues.strokeStyle || 'solid';
    const fillStyle = formValues.fillStyle || 'hachure';
    const opacity = (formValues.opacity !== undefined ? formValues.opacity : 100) / 100;

    ctx.save();
    ctx.globalAlpha = opacity;

    const roughOptions: any = {
      stroke,
      strokeWidth,
      roughness,
      seed: 42,
    };

    if (strokeStyle === 'dashed') {
      roughOptions.strokeLineDash = [8, 8];
    } else if (strokeStyle === 'dotted') {
      roughOptions.strokeLineDash = [3, 4];
    }

    if (bg && bg !== 'transparent') {
      roughOptions.fill = bg;
      roughOptions.fillStyle = fillStyle;
    }

    if (selectedTool === 'rectangle') {
      const rx = 40;
      const ry = 30;
      const rw = 160;
      const rh = 90;
      if (formValues.edgeType === 'round') {
        roughOptions.roughness = Math.max(0.5, roughness);
      }
      rc.rectangle(rx, ry, rw, rh, roughOptions);
    } else if (selectedTool === 'diamond') {
      const cx = 120;
      const cy = 75;
      const pts: [number, number][] = [
        [cx, 25],
        [cx + 70, cy],
        [cx, 125],
        [cx - 70, cy],
      ];
      rc.polygon(pts, roughOptions);
    } else if (selectedTool === 'ellipse') {
      rc.ellipse(120, 75, 140, 85, roughOptions);
    } else if (selectedTool === 'arrow') {
      const arrowType = formValues.arrowType || 'elbow';
      const sx = 40;
      const sy = 90;
      const ex = 200;
      const ey = 55;

      if (arrowType === 'sharp') {
        rc.line(sx, sy, ex, ey, roughOptions);
      } else if (arrowType === 'round') {
        rc.curve(
          [
            [sx, sy],
            [120, 28],
            [ex, ey],
          ],
          roughOptions
        );
      } else {
        // elbow
        rc.linearPath(
          [
            [sx, sy],
            [120, sy],
            [120, ey],
            [ex, ey],
          ],
          roughOptions
        );
      }

      // Draw arrowhead at end
      if (formValues.arrowheadEnd === 'arrow' || !formValues.arrowheadEnd) {
        rc.line(ex - 14, ey - 7, ex, ey, roughOptions);
        rc.line(ex - 14, ey + 7, ex, ey, roughOptions);
      } else if (formValues.arrowheadEnd === 'triangle') {
        rc.polygon(
          [
            [ex, ey],
            [ex - 16, ey - 8],
            [ex - 16, ey + 8],
          ],
          { ...roughOptions, fill: stroke, fillStyle: 'solid' }
        );
      } else if (formValues.arrowheadEnd === 'dot' || formValues.arrowheadEnd === 'circle') {
        rc.circle(ex - 6, ey, 12, { ...roughOptions, fill: stroke, fillStyle: 'solid' });
      }
    } else if (selectedTool === 'line') {
      rc.line(35, 75, 205, 75, roughOptions);
    } else if (selectedTool === 'text') {
      const fontSize = formValues.fontSize || 22;
      const fontFamily = formValues.fontFamily || 'excalifont';
      const textAlign = formValues.textAlign || 'left';

      ctx.fillStyle = stroke;
      let fontCss = "'Caveat', cursive, sans-serif";
      if (fontFamily === 'comic-shanns') fontCss = "'Comic Neue', cursive, monospace";
      if (fontFamily === 'nunito') fontCss = "'Nunito', sans-serif";
      if (fontFamily === 'lilita-one') fontCss = "'Lilita One', cursive, sans-serif";
      if (fontFamily === 'caveat') fontCss = "'Caveat', cursive, sans-serif";
      if (fontFamily === 'roboto-mono') fontCss = "'Roboto Mono', monospace";
      if (fontFamily === 'playfair-display') fontCss = "'Playfair Display', serif";

      ctx.font = `600 ${fontSize}px ${fontCss}`;
      ctx.textAlign = textAlign;
      ctx.textBaseline = 'middle';

      let tx = 40;
      if (textAlign === 'center') tx = 120;
      if (textAlign === 'right') tx = 200;

      ctx.fillText('Örnek Metin (Aa 123)', tx, 75);
    }

    ctx.restore();
  }, [formValues, selectedTool, isDark]);

  if (!activePresetModalTool) return null;

  const currentToolMeta = PRESET_TOOLS.find((t) => t.id === selectedTool)!;
  const isCustomSaved = Boolean(toolPresets[selectedTool]);

  const handleSave = () => {
    saveToolPreset(selectedTool, formValues);
    const toolName = language === 'Türkçe' ? currentToolMeta.nameTr : currentToolMeta.nameEn;
    setSavedSuccessMsg(
      language === 'Türkçe'
        ? `"${toolName} (${currentToolMeta.num})" ayarlarınız hafızaya kaydedildi! Bundan sonra çizimlerinizde otomatik kullanılacak.`
        : `"${toolName} (${currentToolMeta.num})" settings saved to memory! It will be used automatically.`
    );
    setTimeout(() => {
      setSavedSuccessMsg(null);
    }, 3500);
  };

  const handleReset = () => {
    resetToolPreset(selectedTool);
    const defaultColor = isDark ? '#f8fafc' : '#1e293b';

    if (selectedTool === 'text') {
      setFormValues({
        strokeColor: defaultColor,
        fontSize: 22,
        fontFamily: 'excalifont',
        textAlign: 'left',
        opacity: 100,
      });
    } else if (selectedTool === 'arrow') {
      setFormValues({
        strokeColor: defaultColor,
        strokeWidth: 2,
        strokeStyle: 'solid',
        arrowType: 'elbow',
        arrowheadStart: 'none',
        arrowheadEnd: 'arrow',
        roughness: 1.2,
        edgeType: 'round',
        opacity: 100,
      });
    } else if (selectedTool === 'line') {
      setFormValues({
        strokeColor: defaultColor,
        strokeWidth: 2,
        strokeStyle: 'solid',
        roughness: 1.2,
        opacity: 100,
      });
    } else {
      setFormValues({
        strokeColor: defaultColor,
        backgroundColor: 'transparent',
        strokeWidth: 2,
        strokeStyle: 'solid',
        fillStyle: 'hachure',
        roughness: 1.2,
        edgeType: 'round',
        opacity: 100,
      });
    }

    setSavedSuccessMsg(
      language === 'Türkçe'
        ? 'Varsayılan fabrika ayarlarına dönüldü.'
        : 'Restored factory default settings.'
    );
    setTimeout(() => {
      setSavedSuccessMsg(null);
    }, 2500);
  };

  const handleCopyFromCanvas = () => {
    const st = useStore.getState();
    const targetElement = st.selectedId
      ? st.elements.find((el) => el.id === st.selectedId && el.type === selectedTool)
      : null;

    if (targetElement) {
      if (selectedTool === 'text') {
        setFormValues({
          strokeColor: targetElement.strokeColor,
          fontSize: targetElement.fontSize || 22,
          fontFamily: targetElement.fontFamily || 'excalifont',
          textAlign: targetElement.textAlign || 'left',
          opacity: targetElement.opacity !== undefined ? targetElement.opacity : 100,
        });
      } else {
        setFormValues({
          strokeColor: targetElement.strokeColor,
          backgroundColor: targetElement.backgroundColor,
          strokeWidth: targetElement.strokeWidth,
          strokeStyle: targetElement.strokeStyle || 'solid',
          fillStyle: targetElement.fillStyle || 'hachure',
          roughness: targetElement.roughness !== undefined ? targetElement.roughness : 1.2,
          edgeType: targetElement.edgeType || 'round',
          opacity: targetElement.opacity !== undefined ? targetElement.opacity : 100,
          arrowType: targetElement.arrowType,
          arrowheadStart: targetElement.arrowheadStart,
          arrowheadEnd: targetElement.arrowheadEnd,
        });
      }
    } else {
      // Copy from current global store state
      if (selectedTool === 'text') {
        setFormValues({
          strokeColor: st.strokeColor,
          fontSize: st.fontSize,
          fontFamily: st.fontFamily,
          textAlign: st.textAlign,
          opacity: st.opacity,
        });
      } else {
        setFormValues({
          strokeColor: st.strokeColor,
          backgroundColor: st.backgroundColor,
          strokeWidth: st.strokeWidth,
          strokeStyle: st.strokeStyle,
          fillStyle: st.fillStyle,
          roughness: st.roughness,
          edgeType: st.edgeType,
          opacity: st.opacity,
          arrowType: st.arrowType,
          arrowheadStart: st.arrowheadStart,
          arrowheadEnd: st.arrowheadEnd,
        });
      }
    }
    setSavedSuccessMsg(
      language === 'Türkçe'
        ? 'Mevcut çizim özellikleri forma aktarıldı.'
        : 'Current canvas properties copied to form.'
    );
    setTimeout(() => {
      setSavedSuccessMsg(null);
    }, 2500);
  };

  const isShape =
    selectedTool === 'rectangle' ||
    selectedTool === 'diamond' ||
    selectedTool === 'ellipse';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden transition-colors ${
          isDark
            ? 'bg-[#18181f] border-[#2c2c38] text-slate-100 shadow-black/80'
            : 'bg-white border-slate-200 text-slate-800 shadow-slate-300/80'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'border-[#2c2c38] bg-[#1e1e27]' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  {language === 'Türkçe'
                    ? 'Öğe Seti ve Özel Ayarlar'
                    : 'Tool Preset & Custom Settings'}
                </h2>
                <span className="text-[11px] font-semibold font-mono px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                  2, 3, 4, 5, 6, 8
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {language === 'Türkçe'
                  ? 'Kendi ayarlarınızı belirleyin, hafızada saklansın ve her çizimde kullanılsın.'
                  : 'Define your custom settings, keep them saved in memory for future drawings.'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setActivePresetModalTool(null)}
            className="p-1.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-[#282834] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            title="Kapat (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tool Selector Tabs (2, 3, 4, 5, 6, 8) */}
        <div
          className={`flex items-center gap-1.5 px-6 py-2.5 overflow-x-auto border-b select-none scrollbar-none ${
            isDark ? 'border-[#2c2c38] bg-[#14141a]' : 'border-slate-100 bg-slate-100/60'
          }`}
        >
          {PRESET_TOOLS.map((t) => {
            const Icon = t.icon;
            const isSelected = selectedTool === t.id;
            const hasSaved = Boolean(toolPresets[t.id]);

            return (
              <button
                key={t.id}
                onClick={() => setSelectedTool(t.id)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSelected
                    ? isDark
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
                      : 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : isDark
                    ? 'bg-[#1e1e27] hover:bg-[#282834] text-slate-300'
                    : 'bg-white hover:bg-slate-200/70 text-slate-700 border border-slate-200/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>
                  {t.num}: {language === 'Türkçe' ? t.nameTr : t.nameEn}
                </span>
                {hasSaved && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-emerald-500'
                    }`}
                    title="Özel set kayıtlı"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Body content with scroll */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Status banner */}
          <div
            className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${
              isCustomSaved
                ? isDark
                  ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : isDark
                ? 'bg-slate-800/40 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-200/80 text-slate-600'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  isCustomSaved
                    ? 'bg-emerald-500 text-white'
                    : isDark
                    ? 'bg-slate-700 text-slate-300'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {currentToolMeta.num}
              </div>
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>
                    {language === 'Türkçe' ? currentToolMeta.nameTr : currentToolMeta.nameEn} (
                    {currentToolMeta.num})
                  </span>
                  {isCustomSaved ? (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      {language === 'Türkçe' ? 'Özel Set Hafızada Aktif' : 'Custom Preset Active'}
                    </span>
                  ) : (
                    <span className="text-[11px] font-normal text-slate-400">
                      ({language === 'Türkçe' ? 'Fabrika Varsayılanı' : 'Default Preset'})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {currentToolMeta.descriptionTr}
                </div>
              </div>
            </div>

            <button
              onClick={handleCopyFromCanvas}
              title="Mevcut çizim veya tuval ayarlarını forma aktar"
              className="text-xs px-2.5 py-1 rounded-lg border font-medium border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {language === 'Türkçe' ? 'Tuvalden Al' : 'Copy Canvas'}
            </button>
          </div>

          {/* Success Toast */}
          {savedSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
              <Check className="w-4 h-4" />
              <span>{savedSuccessMsg}</span>
            </div>
          )}

          {/* Grid Layout: Controls (Left) & Live Preview (Right) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Form controls (7 cols) */}
            <div className="md:col-span-7 space-y-4">
              {/* Stroke Color */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  {selectedTool === 'text'
                    ? language === 'Türkçe'
                      ? 'Metin Rengi (Stroke Color)'
                      : 'Text Color'
                    : language === 'Türkçe'
                    ? 'Çizgi Rengi (Stroke Color)'
                    : 'Stroke Color'}
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {STROKE_PALETTE.map((color) => {
                    const isSelected =
                      (formValues.strokeColor || '').toLowerCase() === color.toLowerCase();
                    return (
                      <button
                        key={color}
                        onClick={() => setFormValues((prev) => ({ ...prev, strokeColor: color }))}
                        className={`w-7 h-7 rounded-lg border transition-transform flex items-center justify-center ${
                          isSelected
                            ? 'scale-110 ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#18181f]'
                            : 'hover:scale-105 border-black/10 dark:border-white/10'
                        }`}
                        style={{ backgroundColor: color }}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                  {/* Custom color input */}
                  <div className="relative">
                    <button
                      onClick={() => colorInputRef.current?.click()}
                      className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-mono font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Özel Renk Seç"
                    >
                      #
                    </button>
                    <input
                      ref={colorInputRef}
                      type="color"
                      value={formValues.strokeColor || '#1e293b'}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, strokeColor: e.target.value }))
                      }
                      className="sr-only"
                    />
                  </div>
                  <span className="text-xs font-mono text-slate-400 ml-1">
                    {formValues.strokeColor || '#1e293b'}
                  </span>
                </div>
              </div>

              {/* Background Color (Shapes only) */}
              {isShape && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe' ? 'Dolgu Rengi (Background)' : 'Background Color'}
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Transparent */}
                    <button
                      onClick={() =>
                        setFormValues((prev) => ({ ...prev, backgroundColor: 'transparent' }))
                      }
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-transform ${
                        !formValues.backgroundColor || formValues.backgroundColor === 'transparent'
                          ? 'scale-110 ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#18181f] border-slate-400'
                          : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                      }`}
                      title="Şeffaf / Dolgusuz"
                    >
                      <Ban className="w-3.5 h-3.5 text-rose-500" />
                    </button>

                    {BG_PALETTE.filter((c) => c !== 'transparent').map((color) => {
                      const isSelected = formValues.backgroundColor === color;
                      return (
                        <button
                          key={color}
                          onClick={() =>
                            setFormValues((prev) => ({ ...prev, backgroundColor: color }))
                          }
                          className={`w-7 h-7 rounded-lg border transition-transform flex items-center justify-center ${
                            isSelected
                              ? 'scale-110 ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#18181f]'
                              : 'hover:scale-105 border-black/10 dark:border-white/10'
                          }`}
                          style={{ backgroundColor: color }}
                        >
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-slate-800 stroke-[3]" />
                          )}
                        </button>
                      );
                    })}

                    <div className="relative">
                      <button
                        onClick={() => bgColorInputRef.current?.click()}
                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-mono font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Özel Dolgu Rengi"
                      >
                        #
                      </button>
                      <input
                        ref={bgColorInputRef}
                        type="color"
                        value={
                          formValues.backgroundColor &&
                          formValues.backgroundColor !== 'transparent'
                            ? formValues.backgroundColor
                            : '#ffffff'
                        }
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, backgroundColor: e.target.value }))
                        }
                        className="sr-only"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Stroke Width (Shapes, Line, Arrow) */}
              {selectedTool !== 'text' && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe' ? 'Çizgi Kalınlığı (Width)' : 'Stroke Width'}
                  </label>
                  <div className="flex items-center gap-2">
                    {[
                      { label: 'İnce (1.5px)', val: 1.5, h: 'h-[1.5px]' },
                      { label: 'Orta (2.5px)', val: 2.5, h: 'h-[2.5px]' },
                      { label: 'Kalın (4px)', val: 4, h: 'h-[4px]' },
                    ].map((w) => {
                      const isSelected = (formValues.strokeWidth || 2) === w.val;
                      return (
                        <button
                          key={w.val}
                          onClick={() => setFormValues((prev) => ({ ...prev, strokeWidth: w.val }))}
                          className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-medium border flex items-center justify-center gap-2 transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span
                            className={`w-4 ${w.h} ${
                              isSelected ? 'bg-white' : 'bg-slate-700 dark:bg-slate-300'
                            }`}
                          />
                          <span>{w.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Stroke Style (Solid, Dashed, Dotted) */}
              {selectedTool !== 'text' && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe' ? 'Çizgi Stili' : 'Stroke Style'}
                  </label>
                  <div className="flex items-center gap-2">
                    {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => {
                      const isSelected = (formValues.strokeStyle || 'solid') === st;
                      const label =
                        st === 'solid' ? 'Düz' : st === 'dashed' ? 'Kesikli' : 'Noktalı';
                      return (
                        <button
                          key={st}
                          onClick={() => setFormValues((prev) => ({ ...prev, strokeStyle: st }))}
                          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-medium border transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fill Style (Shapes only) */}
              {isShape && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe' ? 'Dolgu Deseni (Fill Style)' : 'Fill Style'}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: 'hachure', label: 'Tarama' },
                      { id: 'solid', label: 'Dolu' },
                      { id: 'cross-hatch', label: 'Çapraz' },
                      { id: 'dots', label: 'Noktalı' },
                    ].map((f) => {
                      const isSelected = (formValues.fillStyle || 'hachure') === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() =>
                            setFormValues((prev) => ({ ...prev, fillStyle: f.id as any }))
                          }
                          className={`py-1.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sloppiness / Roughness (Shapes, Arrow, Line) */}
              {selectedTool !== 'text' && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe'
                      ? 'Çizim Hissiyatı (Sloppiness)'
                      : 'Roughness / Sloppiness'}
                  </label>
                  <div className="flex items-center gap-2">
                    {[
                      { label: 'Mimar (0)', val: 0, desc: 'Düzgün' },
                      { label: 'Sanatçı (1.2)', val: 1.2, desc: 'Doğal' },
                      { label: 'Karikatürist (2.5)', val: 2.5, desc: 'Serbest' },
                    ].map((r) => {
                      const isSelected = (formValues.roughness ?? 1.2) === r.val;
                      return (
                        <button
                          key={r.val}
                          onClick={() => setFormValues((prev) => ({ ...prev, roughness: r.val }))}
                          className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div>{r.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Edge Type (Rectangle, Diamond) */}
              {(selectedTool === 'rectangle' || selectedTool === 'diamond') && (
                <div>
                  <label className="block text-xs font-semibold mb-2">
                    {language === 'Türkçe' ? 'Köşeler' : 'Corners'}
                  </label>
                  <div className="flex items-center gap-2">
                    {(['round', 'sharp'] as EdgeType[]).map((edge) => {
                      const isSelected = (formValues.edgeType || 'round') === edge;
                      return (
                        <button
                          key={edge}
                          onClick={() => setFormValues((prev) => ({ ...prev, edgeType: edge }))}
                          className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-medium border transition-all ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {edge === 'round' ? 'Yuvarlak' : 'Keskin'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Arrow Controls (Arrow only) */}
              {selectedTool === 'arrow' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-2">
                      {language === 'Türkçe' ? 'Ok Tipi' : 'Arrow Type'}
                    </label>
                    <div className="flex items-center gap-2">
                      {[
                        { id: 'sharp', label: 'Düz' },
                        { id: 'round', label: 'Kavisli' },
                        { id: 'elbow', label: 'Dirsek (Elbow)' },
                      ].map((t) => {
                        const isSelected = (formValues.arrowType || 'elbow') === t.id;
                        return (
                          <button
                            key={t.id}
                            onClick={() =>
                              setFormValues((prev) => ({ ...prev, arrowType: t.id as ArrowType }))
                            }
                            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        {language === 'Türkçe' ? 'Başlangıç Ucu' : 'Start Arrowhead'}
                      </label>
                      <select
                        value={formValues.arrowheadStart || 'none'}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            arrowheadStart: e.target.value as Arrowhead,
                          }))
                        }
                        className={`w-full py-1.5 px-3 rounded-xl border text-xs font-medium outline-none ${
                          isDark
                            ? 'bg-[#1e1e27] border-[#2c2c38] text-white'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <option value="none">Yok</option>
                        <option value="arrow">Ok</option>
                        <option value="triangle">Üçgen</option>
                        <option value="dot">Nokta</option>
                        <option value="bar">Çizgi (Bar)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        {language === 'Türkçe' ? 'Bitiş Ucu' : 'End Arrowhead'}
                      </label>
                      <select
                        value={formValues.arrowheadEnd || 'arrow'}
                        onChange={(e) =>
                          setFormValues((prev) => ({
                            ...prev,
                            arrowheadEnd: e.target.value as Arrowhead,
                          }))
                        }
                        className={`w-full py-1.5 px-3 rounded-xl border text-xs font-medium outline-none ${
                          isDark
                            ? 'bg-[#1e1e27] border-[#2c2c38] text-white'
                            : 'bg-white border-slate-200 text-slate-800'
                        }`}
                      >
                        <option value="none">Yok</option>
                        <option value="arrow">Ok</option>
                        <option value="triangle">Üçgen</option>
                        <option value="dot">Nokta</option>
                        <option value="bar">Çizgi (Bar)</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              {/* Text Controls (Text only) */}
              {selectedTool === 'text' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-2">
                      {language === 'Türkçe' ? 'Font Ailesi' : 'Font Family'}
                    </label>
                    <select
                      value={formValues.fontFamily || 'excalifont'}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, fontFamily: e.target.value }))
                      }
                      className={`w-full py-2 px-3 rounded-xl border text-xs font-medium outline-none ${
                        isDark
                          ? 'bg-[#1e1e27] border-[#2c2c38] text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {FONTS_LIST.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-2">
                      {language === 'Türkçe' ? 'Font Boyutu' : 'Font Size'}
                    </label>
                    <div className="flex items-center gap-2">
                      {[
                        { label: 'S (16px)', val: 16 },
                        { label: 'M (22px)', val: 22 },
                        { label: 'L (32px)', val: 32 },
                        { label: 'XL (44px)', val: 44 },
                      ].map((fs) => {
                        const isSelected = (formValues.fontSize || 22) === fs.val;
                        return (
                          <button
                            key={fs.val}
                            onClick={() =>
                              setFormValues((prev) => ({ ...prev, fontSize: fs.val }))
                            }
                            className={`flex-1 py-1.5 px-2 rounded-xl text-xs font-medium border text-center transition-all ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {fs.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-2">
                      {language === 'Türkçe' ? 'Metin Hizalama' : 'Text Alignment'}
                    </label>
                    <div className="flex items-center gap-2">
                      {(['left', 'center', 'right'] as TextAlign[]).map((align) => {
                        const isSelected = (formValues.textAlign || 'left') === align;
                        const Icon =
                          align === 'left'
                            ? AlignLeft
                            : align === 'center'
                            ? AlignCenter
                            : AlignRight;
                        const label =
                          align === 'left' ? 'Sola' : align === 'center' ? 'Ortala' : 'Sağa';
                        return (
                          <button
                            key={align}
                            onClick={() => setFormValues((prev) => ({ ...prev, textAlign: align }))}
                            className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* Opacity Slider */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold">
                    {language === 'Türkçe' ? 'Opaklık (Saydamlık)' : 'Opacity'}
                  </label>
                  <span className="text-xs font-mono text-slate-400">
                    {formValues.opacity !== undefined ? formValues.opacity : 100}%
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={formValues.opacity !== undefined ? formValues.opacity : 100}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, opacity: Number(e.target.value) }))
                  }
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Live Canvas Preview (5 cols) */}
            <div className="md:col-span-5 flex flex-col">
              <label className="block text-xs font-semibold mb-2">
                {language === 'Türkçe' ? 'Canlı Önizleme' : 'Live Preview'}
              </label>
              <div
                className={`flex-1 flex flex-col items-center justify-center p-4 rounded-2xl border min-h-[220px] ${
                  isDark
                    ? 'bg-[#121217] border-[#2c2c38]'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="w-[240px] h-[150px] rounded-xl shadow-inner border border-black/5 dark:border-white/5"
                />
                <div className="text-[11px] text-slate-400 text-center mt-3">
                  {language === 'Türkçe'
                    ? 'Çizim yaparken nesneniz bu şekilde görünecektir.'
                    : 'Your element will look like this when drawn.'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-t ${
            isDark ? 'border-[#2c2c38] bg-[#1e1e27]' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <div className="flex items-center gap-2">
            {isCustomSaved && (
              <button
                onClick={handleReset}
                title="Bu öğenin ayarlarını varsayılana sıfırla"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{language === 'Türkçe' ? 'Varsayılana Sıfırla' : 'Reset to Default'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActivePresetModalTool(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {language === 'Türkçe' ? 'Kapat' : 'Close'}
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {language === 'Türkçe' ? 'Hafızaya Kaydet (SET)' : 'Save to Memory (SET)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
