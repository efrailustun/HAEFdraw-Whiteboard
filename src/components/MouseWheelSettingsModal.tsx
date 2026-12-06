import React, { useState } from 'react';
import {
  Mouse,
  Sliders,
  RotateCcw,
  X,
  Gauge,
  Sparkles,
  Zap,
  Check,
  ShieldCheck,
  Layers,
  ArrowUpDown,
  Maximize2,
} from 'lucide-react';
import { useStore, DEFAULT_MOUSE_WHEEL_SETTINGS } from '../store/useStore';
import { WheelMode } from '../types';

export const MouseWheelSettingsModal: React.FC = () => {
  const isMouseWheelSettingsOpen = useStore((s) => s.isMouseWheelSettingsOpen);
  const setIsMouseWheelSettingsOpen = useStore((s) => s.setIsMouseWheelSettingsOpen);
  const mouseWheelSettings = useStore((s) => s.mouseWheelSettings);
  const setMouseWheelSettings = useStore((s) => s.setMouseWheelSettings);
  const resetMouseWheelSettings = useStore((s) => s.resetMouseWheelSettings);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const [testZoom, setTestZoom] = useState(1.0);
  const isTurkish = language === 'Türkçe';

  if (!isMouseWheelSettingsOpen) return null;

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const ws = mouseWheelSettings || DEFAULT_MOUSE_WHEEL_SETTINGS;

  const handleTestWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    let delta = -e.deltaY;
    if (ws.invertZoomDirection) delta = -delta;

    if (ws.preventSlowScrollStall && Math.abs(delta) > 0 && Math.abs(delta) < 16) {
      delta = Math.sign(delta) * Math.max(16, Math.abs(delta) * 1.6);
    }

    const speed = ws.zoomSpeed ?? 1.0;
    const factor = Math.exp(delta * 0.0016 * speed);
    const clamped = Math.max(0.55, Math.min(1.85, factor));
    setTestZoom((prev) => Math.min(Math.max(prev * clamped, 0.2), 4.0));
  };

  const getSpeedLabel = (spd: number) => {
    if (spd <= 0.5) return isTurkish ? 'Çok Yavaş / Hassas' : 'Very Slow / Gentle';
    if (spd < 0.9) return isTurkish ? 'Yumuşak & Yavaş' : 'Gentle & Slow';
    if (spd <= 1.1) return isTurkish ? 'Akıcı & Doğal (Video Akışı)' : 'Fluid & Natural (Recommended)';
    if (spd <= 1.5) return isTurkish ? 'Hızlı' : 'Fast';
    return isTurkish ? 'Çok Hızlı' : 'Very Fast';
  };

  return (
    <div
      id="mouse-wheel-settings-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => setIsMouseWheelSettingsOpen(false)}
    >
      <div
        id="mouse-wheel-settings-container"
        className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border transition-all ${
          isDark
            ? 'bg-[#1e1e24] border-[#31313c] text-slate-100 shadow-black/70'
            : 'bg-white border-slate-200 text-slate-900 shadow-slate-300/50'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
              <Mouse className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
                {isTurkish ? 'Fare & Tekerlek Ayarları' : 'Mouse & Wheel Settings'}
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  {isTurkish ? 'Yakınlaştırma' : 'Zoom Engine'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isTurkish
                  ? 'Fare tekerleği hızını, takılma önleyiciyi ve hareket duyarlılığını özelleştirin.'
                  : 'Customize mouse wheel zoom speed, stall prevention, and gesture sensitivity.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsMouseWheelSettingsOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          {/* 1. Tekerlek Modu (Wheel Mode) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-500">
                <Layers className="w-3.5 h-3.5" />
                {isTurkish ? 'Tekerlek Davranış Modu' : 'Wheel Behavior Mode'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              <button
                onClick={() => setMouseWheelSettings({ wheelMode: 'zoom' })}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  ws.wheelMode === 'zoom'
                    ? isDark
                      ? 'bg-indigo-950/60 border-indigo-500/60 ring-1 ring-indigo-500/50 text-indigo-200'
                      : 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-400 text-indigo-900'
                    : isDark
                    ? 'bg-[#1e1e24] border-[#31313c] text-slate-300 hover:border-slate-600'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-xs font-bold">
                    {isTurkish ? 'Tekerlek ile Yakınlaştır' : 'Wheel Zooms Directly'}
                  </span>
                  {ws.wheelMode === 'zoom' && <Check className="w-4 h-4 text-indigo-500" />}
                </div>
                <p className="text-[11px] opacity-75">
                  {isTurkish
                    ? 'Tekerleği çevirdiğinizde doğrudan yakınlaşır. (Shift: Yatay Kaydırma)'
                    : 'Scrolling wheel directly zooms canvas in/out. (Shift: Horizontal pan)'}
                </p>
              </button>

              <button
                onClick={() => setMouseWheelSettings({ wheelMode: 'pan' })}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  ws.wheelMode === 'pan'
                    ? isDark
                      ? 'bg-indigo-950/60 border-indigo-500/60 ring-1 ring-indigo-500/50 text-indigo-200'
                      : 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-400 text-indigo-900'
                    : isDark
                    ? 'bg-[#1e1e24] border-[#31313c] text-slate-300 hover:border-slate-600'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-xs font-bold">
                    {isTurkish ? 'Tekerlek ile Tuvali Kaydır' : 'Wheel Pans Canvas'}
                  </span>
                  {ws.wheelMode === 'pan' && <Check className="w-4 h-4 text-indigo-500" />}
                </div>
                <p className="text-[11px] opacity-75">
                  {isTurkish
                    ? 'Tekerlek tuvali dikey kaydırır. Ctrl + Tekerlek ile yakınlaşır.'
                    : 'Wheel scrolls canvas up/down. Ctrl + Wheel zooms.'}
                </p>
              </button>
            </div>
          </div>

          {/* 2. Yakınlaştırma Hızı (Zoom Speed) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-500">
                <Gauge className="w-3.5 h-3.5" />
                {isTurkish ? 'Yakınlaştırma Hızı' : 'Zoom Speed Multiplier'}
              </span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-500">
                {(ws.zoomSpeed ?? 1.0).toFixed(2)}x ({getSpeedLabel(ws.zoomSpeed ?? 1.0)})
              </span>
            </div>

            <input
              type="range"
              min="0.2"
              max="2.5"
              step="0.05"
              value={ws.zoomSpeed ?? 1.0}
              onChange={(e) => setMouseWheelSettings({ zoomSpeed: parseFloat(e.target.value) })}
              className="w-full accent-indigo-600 cursor-pointer"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1 mb-3">
              <span>0.2x ({isTurkish ? 'Hassas' : 'Slow'})</span>
              <span>1.0x ({isTurkish ? 'Standart' : 'Normal'})</span>
              <span>2.5x ({isTurkish ? 'Çok Hızlı' : 'Fast'})</span>
            </div>

            {/* Quick Speed Presets */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">
                {isTurkish ? 'Hızlı Seçim:' : 'Presets:'}
              </span>
              {[
                { label: '0.5x', value: 0.5 },
                { label: '0.75x', value: 0.75 },
                { label: '1.0x', value: 1.0 },
                { label: '1.25x', value: 1.25 },
                { label: '1.5x', value: 1.5 },
                { label: '2.0x', value: 2.0 },
              ].map((p) => (
                <button
                  key={p.value}
                  onClick={() => setMouseWheelSettings({ zoomSpeed: p.value })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    Math.abs((ws.zoomSpeed ?? 1.0) - p.value) < 0.04
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-[#18181f] text-slate-300 hover:text-white hover:bg-[#202028]'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pürüzsüz & Akıcı Animasyonlu Yakınlaştırma (Smooth Lerp Zoom) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span className="text-xs font-bold">
                    {isTurkish
                      ? 'Pürüzsüz & Akıcı Animasyonlu Yakınlaştırma'
                      : 'Smooth & Fluid Animated Zoom'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-500 font-bold">
                    {isTurkish ? 'Figma Standardı' : 'Figma Standard'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {isTurkish
                    ? 'Tekerlek adımları arasındaki sert ve ani sıçramaları kaldırır; 60/120 FPS monitör yenileme hızıyla sinematik, akıcı ve pürüzsüz bir kayma hissi sağlar.'
                    : 'Eliminates discrete jarring steps between wheel notches with high-framerate lerp interpolation.'}
                </p>
              </div>

              <button
                onClick={() =>
                  setMouseWheelSettings({
                    smoothZoom: ws.smoothZoom === false ? true : false,
                  })
                }
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  ws.smoothZoom !== false
                    ? 'bg-indigo-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    ws.smoothZoom !== false ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 3. Yavaş / Hassas Kaydırmalarda Takılma Önleyici (Stall Prevention) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="text-xs font-bold">
                    {isTurkish
                      ? 'Yavaş / Hassas Kaydırmalarda Takılmayı Önle'
                      : 'Prevent Slow Scroll Stalling'}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-500 font-bold">
                    {isTurkish ? 'Önerilen' : 'Recommended'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {isTurkish
                    ? 'Logitech MX Master, serbest dönen tekerlekler veya hassas fare kaydırmalarında küçük tekerlek adımlarının takılmasını veya yanlışlıkla tuvali kaydırmasını önler; en ufak hareketi kesintisiz ve akıcı yakınlaştırmaya dönüştürür.'
                    : 'Prevents precision mouse wheels (Logitech MX Master, free-spinning wheels) from stalling or confusing slow wheel turns with trackpad pan.'}
                </p>
              </div>

              <button
                onClick={() =>
                  setMouseWheelSettings({
                    preventSlowScrollStall: !ws.preventSlowScrollStall,
                  })
                }
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                  ws.preventSlowScrollStall
                    ? 'bg-emerald-600'
                    : isDark
                    ? 'bg-slate-700'
                    : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    ws.preventSlowScrollStall ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 4. Pinch ve Ctrl + Tekerlek Hassasiyeti */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-500">
                <Zap className="w-3.5 h-3.5" />
                {isTurkish
                  ? 'Pinch & Ctrl + Tekerlek Hassasiyeti'
                  : 'Pinch & Ctrl + Wheel Sensitivity'}
              </span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-500">
                {(ws.pinchZoomSensitivity ?? 1.0).toFixed(2)}x
              </span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
              {isTurkish
                ? 'Dizüstü bilgisayar dokunmatik yüzeyinde (trackpad) iki parmakla kıstırma (pinch-to-zoom) ve klavyeden Ctrl basılıyken tekerlek hassasiyetini ayarlar.'
                : 'Adjusts sensitivity for trackpad two-finger pinch-to-zoom and keyboard Ctrl + Wheel actions.'}
            </p>

            <input
              type="range"
              min="0.3"
              max="2.5"
              step="0.05"
              value={ws.pinchZoomSensitivity ?? 1.0}
              onChange={(e) =>
                setMouseWheelSettings({
                  pinchZoomSensitivity: parseFloat(e.target.value),
                })
              }
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          {/* 5. Ters Çevirme (Invert Zoom Direction) */}
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <ArrowUpDown className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-bold">
                  {isTurkish ? 'Yakınlaştırma Yönünü Ters Çevir' : 'Invert Zoom Direction'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {isTurkish
                  ? 'Tekerleği yukarı itince uzaklaştır, aşağı çekince yakınlaştır.'
                  : 'Inverts scroll wheel direction (scrolling up zooms out instead of in).'}
              </p>
            </div>

            <button
              onClick={() =>
                setMouseWheelSettings({
                  invertZoomDirection: !ws.invertZoomDirection,
                })
              }
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shrink-0 ${
                ws.invertZoomDirection
                  ? 'bg-indigo-600'
                  : isDark
                  ? 'bg-slate-700'
                  : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  ws.invertZoomDirection ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 6. Maksimum Yakınlaştırma Sınırı (Max Zoom Ceiling) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-500">
                <Maximize2 className="w-3.5 h-3.5" />
                {isTurkish ? 'Maksimum Yakınlaştırma Sınırı' : 'Max Zoom Limit'}
              </span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-indigo-500/10 text-indigo-500">
                {Math.round((ws.maxZoomLimit ?? 30) * 100)}% ({(ws.maxZoomLimit ?? 30)}x)
              </span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2.5">
              {isTurkish
                ? 'Tuvalde yapabileceğiniz maksimum yakınlaştırma oranını belirler. İnce detaylar, mimari eskizler ve hassas hizalamalar için 3000% veya 5000% seçebilirsiniz.'
                : 'Sets the maximum zoom ceiling for precision work, architectural drafting, and fine detailing.'}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {[
                { label: '500% (5x)', value: 5, desc: isTurkish ? 'Standart' : 'Standard' },
                { label: '1000% (10x)', value: 10, desc: isTurkish ? 'Yüksek' : 'High' },
                { label: '2000% (20x)', value: 20, desc: isTurkish ? 'Gelişmiş' : 'Advanced' },
                { label: '3000% (30x)', value: 30, desc: isTurkish ? 'Önerilen' : 'Recommended' },
                { label: '5000% (50x)', value: 50, desc: isTurkish ? 'Ultra Detay' : 'Ultra Detail' },
              ].map((p) => {
                const isSelected = (ws.maxZoomLimit ?? 30) === p.value;
                return (
                  <button
                    key={p.value}
                    onClick={() => setMouseWheelSettings({ maxZoomLimit: p.value })}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? isDark
                          ? 'bg-indigo-950/60 border-indigo-500/70 ring-1 ring-indigo-500/50 text-indigo-200'
                          : 'bg-indigo-50 border-indigo-300 ring-1 ring-indigo-400 text-indigo-900 font-bold'
                        : isDark
                        ? 'bg-[#1e1e24] border-[#31313c] text-slate-300 hover:border-slate-600'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold">{p.label}</span>
                    <span className="text-[10px] opacity-70 mt-0.5">{p.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7. Canlı Test Alanı (Live Wheel Test Pad) */}
          <div
            onWheel={handleTestWheel}
            className={`p-4 rounded-2xl border text-center transition-all cursor-ns-resize select-none relative overflow-hidden ${
              isDark
                ? 'bg-[#181820] border-dashed border-[#3a3a4c] hover:border-indigo-500'
                : 'bg-slate-100 border-dashed border-slate-300 hover:border-indigo-500'
            }`}
          >
            <div className="flex items-center justify-center gap-2 mb-1 text-indigo-500">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">
                {isTurkish ? 'Canlı Tekerlek Test Alanı' : 'Live Wheel Test Area'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
              {isTurkish
                ? 'Fare tekerleğinizi bu kutunun üzerinde döndürerek hız ve hassasiyeti anında test edin:'
                : 'Scroll your mouse wheel over this box to test the zoom speed and smoothness live:'}
            </p>

            <div className="flex items-center justify-center py-2">
              <div
                className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex flex-col items-center justify-center font-bold shadow-lg transition-transform duration-75"
                style={{ transform: `scale(${testZoom})` }}
              >
                <Mouse className="w-5 h-5 mb-0.5" />
                <span className="text-xs font-mono">{Math.round(testZoom * 100)}%</span>
              </div>
            </div>

            <button
              onClick={() => setTestZoom(1.0)}
              className="mt-2 text-[11px] font-semibold text-indigo-500 hover:underline"
            >
              {isTurkish ? 'Testi %100 Yap' : 'Reset test zoom'}
            </button>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={() => {
              resetMouseWheelSettings();
              setTestZoom(1.0);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isTurkish ? 'Varsayılanlara Sıfırla' : 'Reset to Defaults'}</span>
          </button>

          <button
            onClick={() => setIsMouseWheelSettingsOpen(false)}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all active:scale-95 cursor-pointer"
          >
            {isTurkish ? 'Tamam / Kaydet' : 'Done / Save'}
          </button>
        </div>
      </div>
    </div>
  );
};
