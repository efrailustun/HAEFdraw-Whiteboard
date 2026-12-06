import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Map, ChevronDown, ChevronUp, Navigation2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { CanvasElement } from '../types';

export const Minimap: React.FC = () => {
  const elements = useStore((s) => s.elements);
  const zoom = useStore((s) => s.zoom);
  const panX = useStore((s) => s.panX);
  const panY = useStore((s) => s.panY);
  const setPan = useStore((s) => s.setPan);
  const showMinimap = useStore((s) => s.showMinimap);
  const toggleMinimap = useStore((s) => s.toggleMinimap);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [isCollapsed, setIsCollapsed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);

  const MAP_WIDTH = 200;
  const MAP_HEIGHT = 125;

  // Compute world bounding area covering both all elements and the current viewport
  const computeWorldBounds = useCallback(() => {
    const vpWorldLeft = -panX / zoom;
    const vpWorldTop = -panY / zoom;
    const vpWorldWidth = (typeof window !== 'undefined' ? window.innerWidth : 1200) / zoom;
    const vpWorldHeight = (typeof window !== 'undefined' ? window.innerHeight : 800) / zoom;
    const vpWorldRight = vpWorldLeft + vpWorldWidth;
    const vpWorldBottom = vpWorldTop + vpWorldHeight;

    let minX = vpWorldLeft;
    let minY = vpWorldTop;
    let maxX = vpWorldRight;
    let maxY = vpWorldBottom;

    for (const el of elements) {
      const elRight = el.x + Math.abs(el.width);
      const elBottom = el.y + Math.abs(el.height);
      if (el.x < minX) minX = el.x;
      if (el.y < minY) minY = el.y;
      if (elRight > maxX) maxX = elRight;
      if (elBottom > maxY) maxY = elBottom;
    }

    const padding = 150;
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;

    const width = Math.max(maxX - minX, 100);
    const height = Math.max(maxY - minY, 100);

    return { minX, minY, width, height, vpWorldLeft, vpWorldTop, vpWorldWidth, vpWorldHeight };
  }, [elements, zoom, panX, panY]);

  // Render elements & viewport indicator on the minimap canvas
  useEffect(() => {
    if (isCollapsed || !showMinimap) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bounds = computeWorldBounds();
    const scaleX = MAP_WIDTH / bounds.width;
    const scaleY = MAP_HEIGHT / bounds.height;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = (MAP_WIDTH - bounds.width * scale) / 2;
    const offsetY = (MAP_HEIGHT - bounds.height * scale) / 2;

    const animId = requestAnimationFrame(() => {
      ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Background grid / dot pattern indicator
    ctx.fillStyle = isDark ? '#18181f' : '#f8fafc';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    const worldToMap = (wx: number, wy: number) => ({
      x: offsetX + (wx - bounds.minX) * scale,
      y: offsetY + (wy - bounds.minY) * scale,
    });

    // Draw elements
    for (const el of elements) {
      const pos = worldToMap(el.x, el.y);
      const elW = Math.abs(el.width) * scale;
      const elH = Math.abs(el.height) * scale;

      ctx.save();
      if (el.type === 'frame') {
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 1;
        ctx.strokeRect(pos.x, pos.y, Math.max(elW, 2), Math.max(elH, 2));
      } else if (el.type === 'sticky') {
        ctx.fillStyle = el.backgroundColor || '#fed85d';
        ctx.fillRect(pos.x, pos.y, Math.max(elW, 3), Math.max(elH, 3));
      } else if (el.type === 'arrow' || el.type === 'line') {
        const start = worldToMap(el.x, el.y);
        const end = worldToMap(el.x + el.width, el.y + el.height);
        ctx.strokeStyle = isDark ? '#a5b4fc' : '#6366f1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      } else {
        ctx.fillStyle =
          el.backgroundColor && el.backgroundColor !== 'transparent'
            ? el.backgroundColor
            : isDark
            ? '#475569'
            : '#94a3b8';
        ctx.strokeStyle = el.strokeColor || (isDark ? '#e2e8f0' : '#334155');
        ctx.lineWidth = 1;
        if (el.type === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse(
            pos.x + elW / 2,
            pos.y + elH / 2,
            Math.max(elW / 2, 1.5),
            Math.max(elH / 2, 1.5),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(pos.x, pos.y, Math.max(elW, 2), Math.max(elH, 2));
          ctx.strokeRect(pos.x, pos.y, Math.max(elW, 2), Math.max(elH, 2));
        }
      }
      ctx.restore();
    }

    // Draw Viewport Vizör
    const vpPos = worldToMap(bounds.vpWorldLeft, bounds.vpWorldTop);
    const vpW = bounds.vpWorldWidth * scale;
    const vpH = bounds.vpWorldHeight * scale;

    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(99, 102, 241, 0.12)';
    ctx.fillRect(vpPos.x, vpPos.y, vpW, vpH);
    ctx.strokeStyle = isDark ? '#818cf8' : '#6366f1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vpPos.x, vpPos.y, vpW, vpH);
    ctx.restore();
    });

    return () => cancelAnimationFrame(animId);
  }, [elements, zoom, panX, panY, isDark, isCollapsed, showMinimap, computeWorldBounds]);

  const handleNavigate = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mapX = clientX - rect.left;
    const mapY = clientY - rect.top;

    const bounds = computeWorldBounds();
    const scaleX = MAP_WIDTH / bounds.width;
    const scaleY = MAP_HEIGHT / bounds.height;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (MAP_WIDTH - bounds.width * scale) / 2;
    const offsetY = (MAP_HEIGHT - bounds.height * scale) / 2;

    const clickedWorldX = bounds.minX + (mapX - offsetX) / scale;
    const clickedWorldY = bounds.minY + (mapY - offsetY) / scale;

    const viewW = (typeof window !== 'undefined' ? window.innerWidth : 1200) / zoom;
    const viewH = (typeof window !== 'undefined' ? window.innerHeight : 800) / zoom;

    const targetPanX = -(clickedWorldX - viewW / 2) * zoom;
    const targetPanY = -(clickedWorldY - viewH / 2) * zoom;

    setPan(Math.round(targetPanX), Math.round(targetPanY));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    e.preventDefault();
    isDraggingRef.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    handleNavigate(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    e.stopPropagation();
    e.preventDefault();
    handleNavigate(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
    }
  };

  if (!showMinimap) {
    return null;
  }

  return (
    <div
      id="minimap-container"
      className={`fixed bottom-20 right-5 z-20 rounded-2xl border backdrop-blur-md shadow-2xl transition-all duration-200 overflow-hidden flex flex-col ${
        isDark
          ? 'bg-[#1e1e24]/95 border-[#31313c] text-slate-200 shadow-black/50'
          : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-slate-300/50'
      }`}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200/60 dark:border-[#31313c]/60">
        <div className="flex items-center gap-1.5">
          <Navigation2 className="w-3.5 h-3.5 text-indigo-500 fill-indigo-500/20" />
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {language === 'Türkçe' ? 'Gezgin' : 'Navigator'}
          </span>
          <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-100 dark:bg-[#282832] text-slate-500">
            {elements.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? (language === 'Türkçe' ? 'Genişlet' : 'Expand') : (language === 'Türkçe' ? 'Daralt' : 'Collapse')}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas View */}
      {!isCollapsed && (
        <div className="relative p-1 bg-slate-50/50 dark:bg-[#121216]/50">
          <canvas
            ref={canvasRef}
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="rounded-xl block cursor-crosshair touch-none"
            style={{ width: `${MAP_WIDTH}px`, height: `${MAP_HEIGHT}px` }}
          />
        </div>
      )}
    </div>
  );
};
