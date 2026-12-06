import React from 'react';
import { useStore } from '../store/useStore';
import { getElementBoundingBox } from '../utils/mathUtils';
import {
  MousePointer2,
  Pencil,
  Square,
  Circle,
  Type,
  StickyNote,
  Eraser,
  Hand,
  ArrowRight,
} from 'lucide-react';

const getToolIcon = (tool?: string) => {
  switch (tool) {
    case 'freedraw':
      return <Pencil className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'rectangle':
      return <Square className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'ellipse':
      return <Circle className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'text':
      return <Type className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'sticky':
      return <StickyNote className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'eraser':
      return <Eraser className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'hand':
      return <Hand className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    case 'arrow':
    case 'line':
      return <ArrowRight className="w-2.5 h-2.5 inline-block mr-1 opacity-90" />;
    default:
      return null;
  }
};

export const RemoteCursors: React.FC = () => {
  const activeRoomId = useStore((s) => s.activeRoomId);
  const collaborators = useStore((s) => s.collaborators);
  const zoom = useStore((s) => s.zoom);
  const panX = useStore((s) => s.panX);
  const panY = useStore((s) => s.panY);
  const elements = useStore((s) => s.elements);

  if (!activeRoomId || collaborators.length === 0) return null;

  return (
    <div
      id="remote-collaborators-overlay"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {/* 1. Remote Selections Layer */}
      {collaborators.map((c) => {
        if (!c.selectedIds || c.selectedIds.length === 0) return null;
        const selectedEls = elements.filter((el) => c.selectedIds?.includes(el.id));
        if (selectedEls.length === 0) return null;

        return (
          <React.Fragment key={`selection-${c.id}`}>
            {selectedEls.map((el) => {
              const box = getElementBoundingBox(el);
              const padding = 4;
              const screenLeft = (box.minX - padding) * zoom + panX;
              const screenTop = (box.minY - padding) * zoom + panY;
              const screenWidth = (box.maxX - box.minX + padding * 2) * zoom;
              const screenHeight = (box.maxY - box.minY + padding * 2) * zoom;

              return (
                <div
                  key={`rem-sel-${c.id}-${el.id}`}
                  className="absolute pointer-events-none rounded-lg border-2 border-dashed transition-all duration-75"
                  style={{
                    left: `${screenLeft}px`,
                    top: `${screenTop}px`,
                    width: `${screenWidth}px`,
                    height: `${screenHeight}px`,
                    borderColor: c.color,
                    backgroundColor: `${c.color}15`,
                  }}
                >
                  {/* Remote User Selection Pill Tag */}
                  <div
                    className="absolute -top-6 left-0 px-2 py-0.5 rounded-md text-[10px] font-bold text-white shadow-sm flex items-center gap-1 whitespace-nowrap"
                    style={{ backgroundColor: c.color }}
                  >
                    <span>{c.name}</span>
                    <span className="opacity-80 font-normal">seçti</span>
                  </div>
                </div>
              );
            })}
          </React.Fragment>
        );
      })}

      {/* 2. Remote Live Cursors Layer */}
      {collaborators.map((c) => {
        if (!c.cursor) return null;
        const screenX = c.cursor.x * zoom + panX;
        const screenY = c.cursor.y * zoom + panY;

        // Skip rendering if cursor is way outside window viewport
        if (
          screenX < -100 ||
          screenY < -100 ||
          screenX > (typeof window !== 'undefined' ? window.innerWidth + 100 : 3000) ||
          screenY > (typeof window !== 'undefined' ? window.innerHeight + 100 : 3000)
        ) {
          return null;
        }

        return (
          <div
            key={`cursor-${c.id}`}
            className="absolute pointer-events-none will-change-transform"
            style={{
              transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
              transition: 'transform 0.06s cubic-bezier(0, 0, 0.2, 1)',
            }}
          >
            {/* SVG Mouse Pointer Cursor */}
            <svg
              className="w-5 h-5 -rotate-45 drop-shadow-md"
              viewBox="0 0 24 24"
              fill={c.color}
              stroke="white"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="M3 3l7 18 3-7 7-3L3 3z" />
            </svg>

            {/* Collaborator Name Tag */}
            <div
              className="absolute left-3.5 top-3.5 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white shadow-lg flex items-center gap-1 whitespace-nowrap ring-1 ring-white/30 backdrop-blur-xs"
              style={{ backgroundColor: c.color }}
            >
              {getToolIcon(c.activeTool)}
              <span>{c.name}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
