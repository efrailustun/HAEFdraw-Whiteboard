import React, { useRef, useEffect, useCallback, useState } from 'react';
import rough from 'roughjs/bundled/rough.esm';
import { useStore, getMemoryClipboard, setMemoryClipboard } from '../store/useStore';
import { CanvasElement, Point, TextAlign, PointBinding, Arrowhead, Tool } from '../types';
import {
  screenToWorld,
  worldToScreen,
  isPointInElement,
  ResizeHandle,
  getResizeHandleAtPoint,
  calculateImageProportionalResize,
  getArrowHandleAtPoint,
  findArrowHandleUnderPoint,
  ArrowHandleType,
  measureTextDimensions,
  getElbowPoints,
  isElbowSegmentVertical,
  updateElbowSegment,
  removeElbowSegment,
  distance,
  getArrowPoints,
  findClosestSnapPoint,
  findNearbySnapElement,
  updateBoundArrows,
  updateArrowGeometry,
  getArrowMidpoint,
  getArrowTextPosition,
  projectPointOntoArrow,
  isPointInArrowText,
  doesElementIntersectBox,
  BoundingBox,
  getElementBoundingBox,
  getElementBaseBoundingBox,
  getGroupBoundingBox,
  getGroupResizeHandleAtPoint,
  getRotateHandlePoint,
  isPointNearRotateHandle,
  rotatePoint,
  getElementsInsideFrame,
} from '../utils/mathUtils';
import {
  renderElement,
  renderSelectionOverlay,
  renderGroupSelectionOverlay,
  renderSnapPoints,
  getFontFamilyString,
  getFormattedDateText,
  calculateStickyMinHeight,
  getHighContrastTextColor,
} from '../utils/renderElement';
import { convertHtmlToMarkdown, isRichHtml, detectFontFamilyFromHtml } from '../utils/htmlToMarkdown';
import { measureFormattedMarkdownDimensions, calculateSmartTextDimensions } from '../utils/markdownCanvasUtils';
import { matchesKeybinding } from '../utils/keyboardUtils';
import {
  SmartGuide,
  calculateMovingSmartSnap,
  calculateDrawingSmartSnap,
  renderSmartGuides,
} from '../utils/smartGuidesUtils';
import {
  Lock,
  Unlock,
  Group,
  Ungroup,
  Copy,
  CopyPlus,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  ArrowUp,
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  Bold,
  Italic,
  Underline,
  Code,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Check,
  ChevronDown,
  CheckSquare,
} from 'lucide-react';
import { RichInlineEditor } from './RichInlineEditor';
import { smoothPoints, detectGeometricShape } from '../utils/shapeRecognition';
import { EraserIcon } from './EraserIcon';
import { collaborationManager } from '../services/collaborationService';
import { RemoteCursors } from './RemoteCursors';
import { ShapeIcon } from './ShapeIcon';
import { ShapeMorphPicker } from './ShapeMorphPicker';
import { getMatchingShapeId } from '../data/shapeDefinitions';
import { MilanoteListEditor } from './MilanoteListEditor';
import { getChecklistItemAtPoint, calculateChecklistMinHeight, DEFAULT_CHECKLIST_ITEMS } from '../utils/checklistUtils';

interface InlineTextEditorState {
  elementId?: string;
  worldX: number;
  worldY: number;
  screenX: number;
  screenY: number;
  text: string;
  fontSize?: number;
  fontFamily?: string;
  textAlign?: TextAlign;
  strokeColor?: string;
  isArrowText?: boolean;
  isStickyText?: boolean;
  isFrameTitle?: boolean;
  stickyWidth?: number;
  stickyHeight?: number;
}

const getEraserCursor = (isDark: boolean) => {
  // 30% scale eraser cursor for the workspace canvas (15x13 with hotspot at tip: 7 1)
  // Contrast colors: dark theme gets white fill with dark outline, light theme gets dark/black fill with white outline
  const fill = isDark ? '%23ffffff' : '%230f172a';
  const stroke = isDark ? '%230f172a' : '%23ffffff';
  return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='13' viewBox='0 0 49 42' style='fill-rule:evenodd;clip-rule:evenodd;'%3E%3Cg transform='matrix(1,0,0,1,-473.099255,-476.095066)'%3E%3Cpath fill='${fill}' stroke='${stroke}' stroke-width='1.5' d='M503.417,476.095C511.174,500.775 521.885,507.112 521.885,507.112C521.885,507.112 522.438,512.719 517.031,517.649C517.031,517.413 508.811,515.399 497.5,515.399C486.189,515.399 477.969,517.413 477.969,517.649C472.562,512.719 473.115,507.112 473.115,507.112C473.115,507.112 483.826,500.775 491.583,476.095L503.417,476.095ZM498.052,480.731C498.434,480.731 498.745,481.037 498.752,481.419C498.876,498.596 503.828,502.35 516.051,509.273C516.217,509.367 516.338,509.525 516.384,509.711C516.431,509.896 516.4,510.092 516.298,510.254L515.528,511.477C515.327,511.795 514.91,511.898 514.584,511.709L502.553,504.734C502.005,504.417 501.383,504.249 500.75,504.249L494.25,504.249C493.617,504.249 492.995,504.417 492.447,504.734L480.416,511.709C480.09,511.898 479.673,511.795 479.472,511.477L478.702,510.254C478.6,510.092 478.569,509.896 478.616,509.711C478.662,509.525 478.783,509.367 478.949,509.273C491.172,502.35 496.124,498.596 496.248,481.419C496.255,481.037 496.566,480.731 496.948,480.731L498.052,480.731Z'/%3E%3C/g%3E%3C/svg%3E") 7 1, crosshair`;
};

interface EraserPoint {
  x: number;
  y: number;
  time: number;
}

export const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const frameTitleInputRef = useRef<HTMLInputElement | null>(null);

  // Zustand state
  const elements = useStore((s) => s.elements);
  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const activeTool = useStore((s) => s.activeTool);
  const isToolLocked = useStore((s) => s.isToolLocked);
  const zoom = useStore((s) => s.zoom);
  const panX = useStore((s) => s.panX);
  const panY = useStore((s) => s.panY);
  const strokeColor = useStore((s) => s.strokeColor);
  const textColorLight = useStore((s) => s.textColorLight);
  const textColorDark = useStore((s) => s.textColorDark);
  const backgroundColor = useStore((s) => s.backgroundColor);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const theme = useStore((s) => s.theme);
  const strokeWidth = useStore((s) => s.strokeWidth);
  const roughness = useStore((s) => s.roughness);
  const fillStyle = useStore((s) => s.fillStyle);
  const fontSize = useStore((s) => s.fontSize);
  const fontFamily = useStore((s) => s.fontFamily);
  const textAlign = useStore((s) => s.textAlign);
  const opacity = useStore((s) => s.opacity);
  const language = useStore((s) => s.language);
  const showGrid = useStore((s) => s.showGrid);
  const snapToGrid = useStore((s) => s.snapToGrid);
  const smartGuides = useStore((s) => s.smartGuides);
  const gridSize = useStore((s) => s.gridSize);
  const previewVersion = useStore((s) => s.previewVersion);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Store actions
  const setActiveTool = useStore((s) => s.setActiveTool);
  const setZoom = useStore((s) => s.setZoom);
  const setPan = useStore((s) => s.setPan);
  const setSelectedId = useStore((s) => s.setSelectedId);
  const setSelectedIds = useStore((s) => s.setSelectedIds);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const deleteSelected = useStore((s) => s.deleteSelected);
  const deleteElement = useStore((s) => s.deleteElement);
  const deleteElements = useStore((s) => s.deleteElements);
  const duplicateSelected = useStore((s) => s.duplicateSelected);

  // Local interaction state
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [cursorStyle, setCursorStyle] = useState<string>('default');
  const [inlineText, setInlineText] = useState<InlineTextEditorState | null>(null);
  const [isShapeMorphOpen, setIsShapeMorphOpen] = useState(false);
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null);
  const [hoverPointerPos, setHoverPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [endpointTooltip, setEndpointTooltip] = useState<{ x: number; y: number; text?: string } | null>(null);
  const [activeSnap, setActiveSnap] = useState<{
    point: Point;
    elementId: string;
    anchorRatio: { x: number; y: number };
  } | null>(null);
  const activeSnapRef = useRef<{
    point: Point;
    elementId: string;
    anchorRatio: { x: number; y: number };
  } | null>(null);
  const [snapTargetElementId, setSnapTargetElementId] = useState<string | null>(null);
  const snapTargetElementIdRef = useRef<string | null>(null);
  const lastPointerPosRef = useRef<Point | null>(null);
  const activeGridSnapRef = useRef<{ x: number; y: number } | null>(null);
  const activeSmartGuidesRef = useRef<SmartGuide[]>([]);
  const stopWheelZoomRef = useRef<(() => void) | null>(null);

  // Dynamic movement-direction rotating Eraser cursor refs
  const eraserCursorContainerRef = useRef<HTMLDivElement | null>(null);
  const eraserCursorRotatorRef = useRef<HTMLDivElement | null>(null);
  const eraserMotionRef = useRef<{
    lastX: number;
    lastY: number;
    currentAngle: number;
    isVisible: boolean;
  }>({
    lastX: 0,
    lastY: 0,
    currentAngle: 0,
    isVisible: false,
  });

  const updateEraserCursor = useCallback(
    (clientX: number, clientY: number) => {
      if (activeTool !== 'eraser' || isSpacePressed) return;
      const containerEl = eraserCursorContainerRef.current;
      const rotatorEl = eraserCursorRotatorRef.current;
      if (!containerEl || !rotatorEl) return;

      if (!eraserMotionRef.current.isVisible) {
        eraserMotionRef.current.isVisible = true;
        containerEl.style.opacity = '1';
        eraserMotionRef.current.lastX = clientX;
        eraserMotionRef.current.lastY = clientY;
      }

      // Instantaneous zero-latency position tracking
      containerEl.style.transform = `translate3d(${clientX}px, ${clientY}px, 0)`;

      // Direction calculation
      const dx = clientX - eraserMotionRef.current.lastX;
      const dy = clientY - eraserMotionRef.current.lastY;
      const dist = Math.hypot(dx, dy);

      // If moved by at least 2.5px, rotate towards motion vector
      if (dist >= 2.5) {
        // Eraser SVG points upwards (12 o'clock, -Y).
        // Math.atan2(dy, dx) returns angle where 0 is right (+X), 90 is down (+Y).
        // Adding 90 degrees aligns the eraser tip with the direction of travel!
        const targetDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

        // Calculate shortest angular rotation distance
        let diff = (targetDeg - eraserMotionRef.current.currentAngle) % 360;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;

        const newAngle = eraserMotionRef.current.currentAngle + diff;
        eraserMotionRef.current.currentAngle = newAngle;
        eraserMotionRef.current.lastX = clientX;
        eraserMotionRef.current.lastY = clientY;

        rotatorEl.style.transform = `rotate(${newAngle}deg)`;
      }
    },
    [activeTool, isSpacePressed]
  );

  useEffect(() => {
    if (activeTool === 'eraser' && !isSpacePressed && lastPointerPosRef.current) {
      updateEraserCursor(lastPointerPosRef.current.x, lastPointerPosRef.current.y);
    }
  }, [activeTool, isSpacePressed, updateEraserCursor]);

  useEffect(() => {
    if (!selectedId && (!selectedIds || selectedIds.length === 0)) {
      setIsShapeMorphOpen(false);
    }
  }, [selectedId, selectedIds]);

  const marqueeBoxRef = useRef<{ minX: number; minY: number; maxX: number; maxY: number } | null>(null);
  const panningButtonRef = useRef<number | null>(null);
  const rightClickDidPanRef = useRef<boolean>(false);

  // Right mouse button double-click detection refs
  const lastRightClickTimeRef = useRef<number>(0);
  const lastRightClickPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rightDoubleClickedRecentlyRef = useRef<boolean>(false);

  // Hovered arrow handle tracker for curvature and endpoint adjustments
  const hoveredArrowHandleRef = useRef<{
    elementId: string;
    handle: ArrowHandleType;
  } | null>(null);
  const isRightClickAdjustingArrowRef = useRef<boolean>(false);
  const activeArrowPointerIdRef = useRef<number | null>(null);
  const arrowHandlePreviousToolRef = useRef<Tool | null>(null);

  // Hovered image lock button state (shows floating lock button near top-left of image on hover)
  const [hoveredImageId, setHoveredImageId] = useState<string | null>(null);
  const isMouseOverLockButtonRef = useRef(false);

  const handleToggleImageLock = (e: React.MouseEvent, elementId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const target = useStore.getState().elements.find((el) => el.id === elementId);
    if (!target) return;
    const nextLocked = !target.locked;
    useStore.getState().updateElement(elementId, { locked: nextLocked });
    if (nextLocked) {
      // Kilitleme yapıldıktan sonra image seçilemez olsun
      const { selectedId, selectedIds, setSelectedId, setSelectedIds } = useStore.getState();
      if (selectedId === elementId) {
        setSelectedId(null);
      }
      if (selectedIds.includes(elementId)) {
        setSelectedIds(selectedIds.filter((id) => id !== elementId));
      }
    }
    useStore.getState().commitToHistory();
    renderCanvas();
  };

  // Eraser animation trail and pending deletion tracker
  const eraserTrailRef = useRef<{ points: EraserPoint[] } | null>(null);
  const erasingElementIdsRef = useRef<Set<string>>(new Set());
  const trailAnimIdRef = useRef<number | null>(null);

  // Cleanup trail animation on unmount
  useEffect(() => {
    return () => {
      if (trailAnimIdRef.current) {
        cancelAnimationFrame(trailAnimIdRef.current);
      }
    };
  }, []);

  // Listen for toolbar text icon click to immediately show and focus the dashed text editor
  useEffect(() => {
    const handleOpenTextBox = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(rect.width / 2 - 140);
      const screenY = Math.round(rect.height / 2 - 18);
      const st = useStore.getState();
      const worldPos = screenToWorld(screenX, screenY, st.panX, st.panY, st.zoom);

      setInlineText({
        worldX: worldPos.x,
        worldY: worldPos.y,
        screenX,
        screenY,
        text: '',
        fontSize: st.fontSize,
        fontFamily: st.fontFamily,
        textAlign: st.textAlign,
        strokeColor: st.strokeColor,
      });

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }, 30);
    };

    window.addEventListener('canvas:open-text-box', handleOpenTextBox);
    return () => window.removeEventListener('canvas:open-text-box', handleOpenTextBox);
  }, []);

  // Listen for whiteboard:format-text alignment changes to update active inline text editor in real time
  useEffect(() => {
    const handleFormatEvent = (e: Event) => {
      const customEvt = e as CustomEvent<{ command: string; align?: TextAlign }>;
      if (customEvt.detail?.command === 'align' && customEvt.detail.align) {
        const alignVal = customEvt.detail.align;
        setInlineText((prev) => (prev ? { ...prev, textAlign: alignVal } : null));
        if (inlineText?.elementId) {
          useStore.getState().updateElement(inlineText.elementId, { textAlign: alignVal });
        }
      }
    };
    window.addEventListener('whiteboard:format-text', handleFormatEvent);
    return () => window.removeEventListener('whiteboard:format-text', handleFormatEvent);
  }, [inlineText?.elementId]);

  // Active interaction refs to avoid stale closures in event listeners
  const interactionRef = useRef<{
    mode:
      | 'none'
      | 'drawing'
      | 'dragging'
      | 'panning'
      | 'erasing'
      | 'resizing'
      | 'arrow-handle'
      | 'selecting'
      | 'sliding-arrow-text'
      | 'rotating'
      | 'group-resizing'
      | 'group-rotating';
    startClient: Point;
    startPan: Point;
    startWorld: Point;
    currentElementId: string | null;
    elementStartPos?: Point;
    elementsStartPositions?: Map<string, Point>;
    resizeHandle?: ResizeHandle;
    arrowHandle?: ArrowHandleType;
    originalElement?: CanvasElement;
    originalElements?: CanvasElement[];
    originalGroupBoundingBox?: {
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
      width: number;
      height: number;
    };
    groupCenter?: Point;
    startAngle?: number;
  }>({
    mode: 'none',
    startClient: { x: 0, y: 0 },
    startPan: { x: 0, y: 0 },
    startWorld: { x: 0, y: 0 },
    currentElementId: null,
  });

  // Right-click context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // Keep dimensions in ref for render and math
  const dimensionsRef = useRef<{ width: number; height: number }>({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  // Focus textarea or frame title input when inline text editing starts (only on open, not on every keystroke)
  const inlineTextActiveRef = useRef(false);
  useEffect(() => {
    if (inlineText && !inlineTextActiveRef.current) {
      inlineTextActiveRef.current = true;
      requestAnimationFrame(() => {
        if (inlineText.isFrameTitle) {
          if (frameTitleInputRef.current) {
            frameTitleInputRef.current.focus();
            frameTitleInputRef.current.select();
          }
        } else if (textareaRef.current) {
          textareaRef.current.focus();
          if (inlineText.elementId) {
            textareaRef.current.select();
          }
        }
      });
    } else if (!inlineText) {
      inlineTextActiveRef.current = false;
    }
  }, [Boolean(inlineText), inlineText?.isFrameTitle]);

  // Render loop using requestAnimationFrame
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const { width, height } = dimensionsRef.current;
    const dpr = window.devicePixelRatio || 1;

    // Reset transform & clear canvas
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);

    // Apply device pixel ratio scale
    context.scale(dpr, dpr);

    // Paint solid background color (no dots)
    const storeState = useStore.getState();
    const currentElements = storeState.previewVersion ? storeState.previewVersion.elements : storeState.elements;
    const currentSelectedId = storeState.selectedId;
    const currentZoom = storeState.zoom;
    const currentPanX = storeState.panX;
    const currentPanY = storeState.panY;
    const currentBgColor = storeState.canvasBackgroundColor || canvasBackgroundColor;

    context.save();
    context.fillStyle = currentBgColor;
    context.fillRect(0, 0, width, height);
    context.restore();

    // Render Grid if enabled
    if (storeState.showGrid) {
      const gSize = storeState.gridSize || 20;
      let effectiveStep = gSize;
      while (effectiveStep * currentZoom < 14) {
        effectiveStep *= 2;
      }

      const minWorldX = -currentPanX / currentZoom;
      const minWorldY = -currentPanY / currentZoom;
      const maxWorldX = (width - currentPanX) / currentZoom;
      const maxWorldY = (height - currentPanY) / currentZoom;

      const startWorldX = Math.floor(minWorldX / effectiveStep) * effectiveStep;
      const startWorldY = Math.floor(minWorldY / effectiveStep) * effectiveStep;

      context.save();
      const normalDotColor = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.14)';
      const majorDotColor = isDark ? 'rgba(255, 255, 255, 0.38)' : 'rgba(0, 0, 0, 0.32)';

      // 1. Batch normal grid dots into a single path call
      context.beginPath();
      for (let wx = startWorldX; wx <= maxWorldX + effectiveStep; wx += effectiveStep) {
        const sx = Math.round(wx * currentZoom + currentPanX);
        if (sx < -5 || sx > width + 5) continue;
        const isMajorX = Math.round(wx / gSize) % 5 === 0;

        for (let wy = startWorldY; wy <= maxWorldY + effectiveStep; wy += effectiveStep) {
          const sy = Math.round(wy * currentZoom + currentPanY);
          if (sy < -5 || sy > height + 5) continue;
          const isMajorY = Math.round(wy / gSize) % 5 === 0;

          if (!isMajorX || !isMajorY) {
            context.rect(sx - 0.75, sy - 0.75, 1.5, 1.5);
          }
        }
      }
      context.fillStyle = normalDotColor;
      context.fill();

      // 2. Batch major grid dots into a single path call
      context.beginPath();
      for (let wx = startWorldX; wx <= maxWorldX + effectiveStep; wx += effectiveStep) {
        const sx = Math.round(wx * currentZoom + currentPanX);
        if (sx < -5 || sx > width + 5) continue;
        if (Math.round(wx / gSize) % 5 !== 0) continue;

        for (let wy = startWorldY; wy <= maxWorldY + effectiveStep; wy += effectiveStep) {
          const sy = Math.round(wy * currentZoom + currentPanY);
          if (sy < -5 || sy > height + 5) continue;
          if (Math.round(wy / gSize) % 5 === 0) {
            context.rect(sx - 1, sy - 1, 2, 2);
          }
        }
      }
      context.fillStyle = majorDotColor;
      context.fill();
      context.restore();
    }

    // Apply camera transformation: translate then scale
    context.save();
    context.translate(currentPanX, currentPanY);
    context.scale(currentZoom, currentZoom);

    // Initialize Rough.js canvas
    const rc = rough.canvas(canvas);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    // Render all elements in order
    for (const element of currentElements) {
      // If currently inline editing this standalone text element, hide it from canvas rendering
      if (inlineText && inlineText.elementId === element.id && element.type === 'text') continue;
      const isEditingArrowText = Boolean(
        inlineText &&
          inlineText.elementId === element.id &&
          (element.type === 'arrow' || element.type === 'line')
      );

      const isPendingDelete = erasingElementIdsRef.current.has(element.id);
      if (isPendingDelete) {
        context.save();
        context.globalAlpha = 0.2;
        renderElement(
          rc,
          context,
          element,
          currentBgColor,
          isEditingArrowText,
          currentElements,
          inlineText
        );
        context.restore();
      } else {
        renderElement(
          rc,
          context,
          element,
          currentBgColor,
          isEditingArrowText,
          currentElements,
          inlineText
        );
      }
    }

    // Render selection highlight overlay for all selected elements
    const activeSelectedIds =
      storeState.selectedIds && storeState.selectedIds.length > 0
        ? storeState.selectedIds
        : currentSelectedId
        ? [currentSelectedId]
        : [];

    const activeSelectedElements = currentElements.filter(
      (el) =>
        activeSelectedIds.includes(el.id) &&
        !erasingElementIdsRef.current.has(el.id)
    );

    if (activeSelectedElements.length > 1) {
      renderGroupSelectionOverlay(context, activeSelectedElements, currentZoom);
    } else if (activeSelectedElements.length === 1) {
      const selectedElement = activeSelectedElements[0];
      if (
        !(
          inlineText &&
          inlineText.elementId === selectedElement.id &&
          !inlineText.isArrowText &&
          !inlineText.isFrameTitle
        )
      ) {
        const isHandleHovered =
          hoveredArrowHandleRef.current?.elementId === selectedElement.id;
        renderSelectionOverlay(
          context,
          selectedElement,
          currentZoom,
          isHandleHovered ? hoveredArrowHandleRef.current?.handle : null
        );
      }
    }

    // If an unselected arrow's handle is hovered over by mouse, render handles so circles are visible and editable
    if (
      hoveredArrowHandleRef.current &&
      !activeSelectedIds.includes(hoveredArrowHandleRef.current.elementId)
    ) {
      const hoverEl = currentElements.find(
        (el) => el.id === hoveredArrowHandleRef.current!.elementId
      );
      if (hoverEl && (hoverEl.type === 'arrow' || hoverEl.type === 'line')) {
        renderSelectionOverlay(
          context,
          hoverEl,
          currentZoom,
          hoveredArrowHandleRef.current.handle
        );
      }
    }

    // Render active marquee selection rectangle
    if (interactionRef.current.mode === 'selecting' && marqueeBoxRef.current) {
      const { minX, minY, maxX, maxY } = marqueeBoxRef.current;
      const boxW = maxX - minX;
      const boxH = maxY - minY;
      if (boxW > 1 || boxH > 1) {
        context.save();
        const isDarkTheme =
          storeState.theme === 'dark' ||
          (storeState.theme === 'system' &&
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches);
        context.fillStyle = isDarkTheme
          ? 'rgba(99, 102, 241, 0.18)'
          : 'rgba(79, 70, 229, 0.12)';
        context.fillRect(minX, minY, boxW, boxH);
        context.strokeStyle = isDarkTheme ? '#818cf8' : '#4f46e5';
        context.lineWidth = 1.5 / currentZoom;
        context.setLineDash([5 / currentZoom, 4 / currentZoom]);
        context.strokeRect(minX, minY, boxW, boxH);
        context.restore();
      }
    }

    // Render snap points ONLY when dragging arrow start/end handles or drawing an arrow/line,
    // and strictly on the shape (2,3,4,8) that the handle has reached/snapped onto.
    if (snapTargetElementId) {
      renderSnapPoints(context, currentElements, activeSnap, snapTargetElementId, currentZoom);
    }

    // Render eraser trail if active or fading out
    if (eraserTrailRef.current && eraserTrailRef.current.points.length > 0) {
      const trail = eraserTrailRef.current;
      const points = trail.points;
      const now = performance.now();
      const RETENTION_MS = 50; // starts disappearing along the path from back to front after 0.05s (50ms)
      const FADE_OUT_MS = 25; // smooth tail removal transition (0.025s)

      // Trim points that have completely expired beyond RETENTION_MS + FADE_OUT_MS
      while (points.length >= 2 && now - points[1].time >= RETENTION_MS + FADE_OUT_MS) {
        points.shift();
      }

      // Smoothly advance the tail along the path once it passes RETENTION_MS
      if (points.length >= 2 && points[0] && points[1] && now - points[0].time > RETENTION_MS) {
        const age0 = now - points[0].time;
        const age1 = now - points[1].time;
        const span = age0 - age1;
        if (span > 0) {
          const fraction = Math.min(1, Math.max(0, (age0 - RETENTION_MS) / span));
          points[0].x = points[0].x + (points[1].x - points[0].x) * fraction;
          points[0].y = points[0].y + (points[1].y - points[0].y) * fraction;
          points[0].time = now - RETENTION_MS;
        }
      }

      // Check if last single point has completed its lifespan
      if (points.length === 1 && points[0] && now - points[0].time >= RETENTION_MS + FADE_OUT_MS) {
        points.shift();
      }

      if (points.length > 0) {
        context.save();
        context.lineCap = 'round';
        context.lineJoin = 'round';

        // 8px screen thickness constant across zoom levels
        const strokeWidth = 8 / currentZoom;
        context.lineWidth = strokeWidth;

        const isDarkCanvas =
          theme === 'dark' ||
          (theme === 'system' &&
            typeof window !== 'undefined' &&
            window.matchMedia?.('(prefers-color-scheme: dark)').matches) ||
          currentBgColor === '#121212';

        const baseRgb = isDarkCanvas ? '220, 225, 240' : '175, 180, 195';
        const baseOpacity = isDarkCanvas ? 0.65 : 0.72;

        let globalAlpha = 1;
        if (points.length === 1 && points[0] && now - points[0].time > RETENTION_MS) {
          globalAlpha = Math.max(0, 1 - (now - points[0].time - RETENTION_MS) / FADE_OUT_MS);
        }

        context.strokeStyle = `rgba(${baseRgb}, ${baseOpacity * globalAlpha})`;
        context.fillStyle = `rgba(${baseRgb}, ${baseOpacity * globalAlpha})`;

        if (points.length === 1 && points[0]) {
          context.beginPath();
          context.arc(points[0].x, points[0].y, strokeWidth / 2, 0, Math.PI * 2);
          context.fill();
        } else if (points.length === 2 && points[0] && points[1]) {
          context.beginPath();
          context.moveTo(points[0].x, points[0].y);
          context.lineTo(points[1].x, points[1].y);
          context.stroke();
        } else if (points.length > 2 && points[0]) {
          // ONE single continuous quadratic bezier stroke so there are ZERO overlapping internal joint dots
          context.beginPath();
          context.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < points.length - 1; i++) {
            if (points[i] && points[i + 1]) {
              const midX = (points[i].x + points[i + 1].x) / 2;
              const midY = (points[i].y + points[i + 1].y) / 2;
              context.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
            }
          }
          const lastPoint = points[points.length - 1];
          if (lastPoint) {
            context.lineTo(lastPoint.x, lastPoint.y);
          }
          context.stroke();
        }

        context.restore();
      }
    }

    // Draw active grid snap point indicator if snapping to grid
    if (activeGridSnapRef.current && storeState.snapToGrid) {
      const { x: snapX, y: snapY } = activeGridSnapRef.current;
      context.save();
      context.strokeStyle = isDark ? '#818cf8' : '#6366f1';
      context.lineWidth = 1.5 / currentZoom;
      const r = 6 / currentZoom;
      context.beginPath();
      context.moveTo(snapX - r, snapY);
      context.lineTo(snapX + r, snapY);
      context.moveTo(snapX, snapY - r);
      context.lineTo(snapX, snapY + r);
      context.stroke();
      context.beginPath();
      context.arc(snapX, snapY, 3 / currentZoom, 0, Math.PI * 2);
      context.fillStyle = isDark ? '#a5b4fc' : '#4f46e5';
      context.fill();
      context.restore();
    }

    // Draw active smart guide lines if element-to-element smart guides are active
    if (activeSmartGuidesRef.current.length > 0 && storeState.smartGuides) {
      renderSmartGuides(context, activeSmartGuidesRef.current, currentZoom, isDark);
    }

    // Restore camera transformation
    context.restore();
  }, [
    elements,
    selectedId,
    selectedIds,
    zoom,
    panX,
    panY,
    inlineText,
    activeSnap,
    snapTargetElementId,
    canvasBackgroundColor,
    theme,
    showGrid,
    snapToGrid,
    smartGuides,
    gridSize,
  ]);

  const renderCanvasRef = useRef(renderCanvas);
  renderCanvasRef.current = renderCanvas;

  // Single-frame throttled render scheduler
  // Guarantees at most 1 canvas render per display refresh frame during rapid continuous events
  const isRenderScheduledRef = useRef(false);
  const requestCanvasRender = useCallback(() => {
    if (isRenderScheduledRef.current) return;
    isRenderScheduledRef.current = true;
    requestAnimationFrame(() => {
      isRenderScheduledRef.current = false;
      renderCanvasRef.current();
    });
  }, []);

  // Stop trail animation loop
  const stopTrailLoop = useCallback(() => {
    if (trailAnimIdRef.current) {
      cancelAnimationFrame(trailAnimIdRef.current);
      trailAnimIdRef.current = null;
    }
  }, []);

  // Continuous animation loop so trail points smoothly fade and disappear along the path
  const startTrailLoop = useCallback(() => {
    if (trailAnimIdRef.current) return;
    const loop = () => {
      if (eraserTrailRef.current && eraserTrailRef.current.points.length > 0) {
        renderCanvasRef.current();
        trailAnimIdRef.current = requestAnimationFrame(loop);
      } else {
        trailAnimIdRef.current = null;
        renderCanvasRef.current();
      }
    };
    trailAnimIdRef.current = requestAnimationFrame(loop);
  }, []);

  // Trigger render immediately on relevant state changes
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  // Keep inlineText color in sync if strokeColor, textColor, or theme changes while editing
  useEffect(() => {
    if (inlineText) {
      const isDark =
        theme === 'dark' ||
        (theme === 'system' &&
          typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      const curColor = isDark ? textColorDark : textColorLight;
      const targetCol = strokeColor || curColor;
      setInlineText((prev) => (prev ? { ...prev, strokeColor: targetCol } : null));
    }
  }, [strokeColor, textColorLight, textColorDark, theme]);

  // ResizeObserver for dynamic high-DPI canvas sizing
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const handleResize = (entries: ResizeObserverEntry[]) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) continue;

        dimensionsRef.current = { width, height };
        const dpr = window.devicePixelRatio || 1;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        renderCanvas();
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [renderCanvas]);

  // Wheel event for silky-smooth, interpolated zooming and panning (Figma/Miro standard)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let targetZoom = useStore.getState().zoom;
    let anchorMouseX = 0;
    let anchorMouseY = 0;
    let anchorWorldX = 0;
    let anchorWorldY = 0;
    let rafId: number | null = null;
    let lastWheelTime = 0;

    const stopAnimation = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
    stopWheelZoomRef.current = stopAnimation;

    const startSmoothAnimation = () => {
      if (rafId !== null) return;

      const step = () => {
        const state = useStore.getState();
        const curZoom = state.zoom;
        const diffZoom = targetZoom - curZoom;

        // Snappy completion threshold
        if (Math.abs(diffZoom) < 0.0005) {
          const finalPanX = anchorMouseX - anchorWorldX * targetZoom;
          const finalPanY = anchorMouseY - anchorWorldY * targetZoom;
          state.setZoomAndPan(targetZoom, finalPanX, finalPanY);
          requestCanvasRender();
          rafId = null;
          return;
        }

        // Snappy, fluid lerp interpolation (0.38): fast initial follow with butter-smooth glide
        const nextZoom = curZoom + diffZoom * 0.38;
        // Keep pivot anchor locked 100% stationary under the mouse cursor
        const nextPanX = anchorMouseX - anchorWorldX * nextZoom;
        const nextPanY = anchorMouseY - anchorWorldY * nextZoom;

        state.setZoomAndPan(nextZoom, nextPanX, nextPanY);
        requestCanvasRender();

        rafId = requestAnimationFrame(step);
      };

      rafId = requestAnimationFrame(step);
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const st = useStore.getState();
      const currentZoom = st.zoom;
      const currentPanX = st.panX;
      const currentPanY = st.panY;
      const ws = st.mouseWheelSettings || {
        wheelMode: 'zoom',
        zoomSpeed: 1.0,
        preventSlowScrollStall: true,
        pinchZoomSensitivity: 1.0,
        invertZoomDirection: false,
        smoothZoom: true,
      };

      const now = performance.now();
      const timeDiff = now - lastWheelTime;
      lastWheelTime = now;

      // Dynamic acceleration for flicking: rapid successive wheel ticks gain natural momentum
      let flickAccel = 1.0;
      if (timeDiff < 75) {
        flickAccel = Math.min(2.2, 1.0 + (75 - timeDiff) / 32);
      }

      // Exact world point currently under the mouse cursor using current rendered canvas state
      const worldXUnderMouse = (mouseX - currentPanX) / currentZoom;
      const worldYUnderMouse = (mouseY - currentPanY) / currentZoom;

      // 1. Pinch gesture on trackpad OR Ctrl/Cmd + wheel zoom:
      if (e.ctrlKey || e.metaKey) {
        let delta = -e.deltaY;
        if (e.deltaMode === 1) delta *= 20;
        else if (e.deltaMode === 2) delta *= 400;

        if (ws.invertZoomDirection) delta = -delta;

        const sensitivity = (ws.pinchZoomSensitivity ?? 1.0) * (ws.zoomSpeed ?? 1.0);
        const rawFactor = Math.exp(Math.max(-0.4, Math.min(0.4, delta * 0.005 * sensitivity)));
        const factor = Math.max(0.65, Math.min(1.55, rawFactor));
        const maxLimit = ws.maxZoomLimit ?? 30;
        const baseZoom = rafId !== null ? targetZoom : currentZoom;
        const newTargetZoom = Math.min(Math.max(baseZoom * factor, 0.02), maxLimit);
        if (Math.abs(newTargetZoom - baseZoom) < 0.00001) return;

        anchorMouseX = mouseX;
        anchorMouseY = mouseY;
        anchorWorldX = worldXUnderMouse;
        anchorWorldY = worldYUnderMouse;
        targetZoom = newTargetZoom;

        if (ws.smoothZoom !== false) {
          startSmoothAnimation();
        } else {
          stopAnimation();
          const nextPanX = mouseX - worldXUnderMouse * newTargetZoom;
          const nextPanY = mouseY - worldYUnderMouse * newTargetZoom;
          st.setZoomAndPan(newTargetZoom, nextPanX, nextPanY);
          requestCanvasRender();
        }
        return;
      }

      // 2. Horizontal pan with Shift key
      if (e.shiftKey) {
        stopAnimation();
        let dx = e.deltaX !== 0 ? e.deltaX : e.deltaY;
        if (e.deltaMode === 1) dx *= 24;
        st.setPan(currentPanX - dx, currentPanY);
        requestCanvasRender();
        return;
      }

      // 3. Wheel Mode is 'pan' (classic mode: wheel scrolls canvas, Ctrl+wheel zooms):
      if (ws.wheelMode === 'pan') {
        stopAnimation();
        let dx = e.deltaX;
        let dy = e.deltaY;
        if (e.deltaMode === 1) {
          dx *= 24;
          dy *= 24;
        } else if (e.deltaMode === 2) {
          dx *= 600;
          dy *= 600;
        }
        st.setPan(currentPanX - dx, currentPanY - dy);
        requestCanvasRender();
        return;
      }

      // 4. Wheel Mode is 'zoom' (default):
      // Distinguish deliberate horizontal trackpad gestures from single-axis mouse wheels
      const isExplicitTrackpadPan = !ws.preventSlowScrollStall
        ? Math.abs(e.deltaX) > 0 || (!Number.isInteger(e.deltaY) && Math.abs(e.deltaY) < 50)
        : Math.abs(e.deltaX) > 2.0 && Math.abs(e.deltaY) < 4.0;

      if (isExplicitTrackpadPan) {
        stopAnimation();
        st.setPan(currentPanX - e.deltaX, currentPanY - e.deltaY);
        requestCanvasRender();
        return;
      }

      // 5. Mouse wheel zoom with dynamic velocity & smooth glide:
      let delta = -e.deltaY;
      if (e.deltaMode === 1) delta *= 22; // lines mode (Firefox)
      else if (e.deltaMode === 2) delta *= 500; // pages mode

      if (ws.invertZoomDirection) {
        delta = -delta;
      }

      // Prevent slow/precision scrolling stall: ensure gentle slow turns don't get stuck
      if (ws.preventSlowScrollStall && Math.abs(delta) > 0 && Math.abs(delta) < 16) {
        delta = Math.sign(delta) * Math.max(16, Math.abs(delta) * 1.6);
      }

      const speedMultiplier = ws.zoomSpeed ?? 1.0;
      // Responsive base power (0.0016) with dynamic flick momentum for fast sweeping zoom
      const rawFactor = Math.exp(delta * 0.0016 * speedMultiplier * flickAccel);
      const factor = Math.max(0.55, Math.min(1.85, rawFactor));
      const maxLimit = ws.maxZoomLimit ?? 30;
      const baseZoom = rafId !== null ? targetZoom : currentZoom;
      const newTargetZoom = Math.min(Math.max(baseZoom * factor, 0.02), maxLimit);
      if (Math.abs(newTargetZoom - baseZoom) < 0.00001) return;

      anchorMouseX = mouseX;
      anchorMouseY = mouseY;
      anchorWorldX = worldXUnderMouse;
      anchorWorldY = worldYUnderMouse;
      targetZoom = newTargetZoom;

      if (ws.smoothZoom !== false) {
        startSmoothAnimation();
      } else {
        stopAnimation();
        const nextPanX = mouseX - worldXUnderMouse * newTargetZoom;
        const nextPanY = mouseY - worldYUnderMouse * newTargetZoom;
        st.setZoomAndPan(newTargetZoom, nextPanX, nextPanY);
        requestCanvasRender();
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', handleWheel);
      stopAnimation();
      stopWheelZoomRef.current = null;
    };
  }, [requestCanvasRender]);

  // Keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl instanceof HTMLInputElement ||
        targetEl instanceof HTMLTextAreaElement ||
        targetEl?.isContentEditable ||
        Boolean(targetEl?.closest?.('[contenteditable="true"]')) ||
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl?.isContentEditable ||
        Boolean(activeEl?.closest?.('[contenteditable="true"]'))
      ) {
        return;
      }

      // "Tuşlara bastığında özellikler çalışmasın"
      // Keep properties panel hidden and don't activate properties on key press
      useStore.getState().setIsPropertiesPanelHidden(true);

      if (e.key === 'Shift') {
        updateActiveInteractionWithShift(true);
      }

      if (e.code === 'Space' && !e.repeat) {
        setIsSpacePressed(true);
      }

      // Escape: Cancel active erasing or interactions, deselect elements, switch to selection
      if (e.key === 'Escape') {
        if (interactionRef.current.mode === 'erasing') {
          erasingElementIdsRef.current.clear();
          if (eraserTrailRef.current) {
            eraserTrailRef.current = null;
          }
          if (trailAnimIdRef.current) {
            cancelAnimationFrame(trailAnimIdRef.current);
            trailAnimIdRef.current = null;
          }
          interactionRef.current = {
            mode: 'none',
            startClient: { x: 0, y: 0 },
            startPan: { x: 0, y: 0 },
            startWorld: { x: 0, y: 0 },
            currentElementId: null,
          };
          renderCanvas();
          return;
        }

        setContextMenu(null);
        useStore.getState().setSelectedId(null);
        useStore.getState().setSelectedIds([]);
        useStore.getState().setActiveTool('selection');
        useStore.getState().setIsPropertiesPanelHidden(true);
        renderCanvas();
        return;
      }

      const keybindings = useStore.getState().keybindings || {};

      // Toggle Grid
      const toggleGridKeys = keybindings['toggle-grid'] || ['Ctrl', "'"];
      if (
        matchesKeybinding(e, toggleGridKeys) ||
        ((e.ctrlKey || e.metaKey) && (e.key === "'" || e.key === '`')) ||
        (e.shiftKey && e.key.toLowerCase() === 'g')
      ) {
        e.preventDefault();
        useStore.getState().toggleGrid();
        renderCanvas();
        return;
      }

      // Toggle Snap to Grid
      const toggleSnapKeys = keybindings['toggle-snap-grid'] || ['Ctrl', 'Shift', "'"];
      if (
        matchesKeybinding(e, toggleSnapKeys) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "'" || e.key === '`'))
      ) {
        e.preventDefault();
        useStore.getState().toggleSnapToGrid();
        renderCanvas();
        return;
      }

      // User request: "eraser komutu sadece delete tuşu ile aktif olsun 0 ve e tuşuyla aktif olmasını kaldır"
      // Neither '0' nor 'e' / 'E' must ever activate eraser or delete
      if (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          return;
        }
      }
      if (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') {
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          return;
        }
      }

      // Delete key: Activates eraser tool exclusively (and deletes selected elements if any exist)
      // User request: "eraser komutu sadece delete tuşu ile aktif olsun 0 ve e tuşuyla aktif olmasını kaldır"
      const deleteKeys = keybindings['delete'] || ['Delete'];
      const eraserKeys = keybindings['tool-eraser'] || ['Delete'];
      if (
        matchesKeybinding(e, deleteKeys) ||
        matchesKeybinding(e, eraserKeys) ||
        e.key === 'Delete'
      ) {
        e.preventDefault();
        const state = useStore.getState();
        const hasSelection = Boolean(
          state.selectedId || (state.selectedIds && state.selectedIds.length > 0)
        );
        if (hasSelection) {
          state.deleteSelected();
        }
        state.setActiveTool('eraser');
        state.setIsPropertiesPanelHidden(true);
        resetCursorToTool();
        renderCanvas();
        return;
      }

      // Backspace deletes selection without switching tool to eraser
      if (e.key === 'Backspace') {
        e.preventDefault();
        const state = useStore.getState();
        const hasSelection = Boolean(
          state.selectedId || (state.selectedIds && state.selectedIds.length > 0)
        );
        if (hasSelection) {
          state.deleteSelected();
        }
        renderCanvas();
        return;
      }

      // Duplicate
      const dupKeys = keybindings['duplicate'] || ['Ctrl', 'D'];
      if (matchesKeybinding(e, dupKeys)) {
        e.preventDefault();
        duplicateSelected();
        renderCanvas();
      }

      // Morph / Change Shape (Alt+S)
      if (
        (e.altKey && e.key.toLowerCase() === 's') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm' && !e.shiftKey)
      ) {
        const state = useStore.getState();
        const activeIds =
          state.selectedIds && state.selectedIds.length > 0
            ? state.selectedIds
            : state.selectedId
            ? [state.selectedId]
            : [];
        const hasShape = state.elements.some(
          (el) =>
            activeIds.includes(el.id) &&
            (['rectangle', 'diamond', 'ellipse', 'sticky'].includes(el.type) || Boolean(el.customShape))
        );
        if (hasShape) {
          e.preventDefault();
          setIsShapeMorphOpen((prev) => !prev);
          return;
        }
      }

      // Copy
      const copyKeys = keybindings['copy'] || ['Ctrl', 'C'];
      if (matchesKeybinding(e, copyKeys)) {
        const state = useStore.getState();
        const activeIds =
          state.selectedIds && state.selectedIds.length > 0
            ? state.selectedIds
            : state.selectedId
            ? [state.selectedId]
            : [];
        if (activeIds.length > 0) {
          e.preventDefault();
          state.copySelected();
        }
      }

      // Cut
      const cutKeys = keybindings['cut'] || ['Ctrl', 'X'];
      if (matchesKeybinding(e, cutKeys)) {
        const state = useStore.getState();
        const activeIds =
          state.selectedIds && state.selectedIds.length > 0
            ? state.selectedIds
            : state.selectedId
            ? [state.selectedId]
            : [];
        if (activeIds.length > 0) {
          e.preventDefault();
          state.cutSelected();
          renderCanvas();
        }
      }

      // Select All
      const selectAllKeys = keybindings['select-all'] || ['Ctrl', 'A'];
      if (matchesKeybinding(e, selectAllKeys)) {
        const state = useStore.getState();
        if (state.elements.length > 0) {
          e.preventDefault();
          const allIds = state.elements.map((el) => el.id);
          state.setSelectedIds(allIds);
          state.setSelectedId(allIds[allIds.length - 1]);
          renderCanvas();
        }
      }

      // Group Selection (Ctrl+G)
      const groupKeys = keybindings['group'] || ['Ctrl', 'G'];
      if (
        matchesKeybinding(e, groupKeys) ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g' && !e.shiftKey)
      ) {
        e.preventDefault();
        useStore.getState().groupSelected();
        renderCanvas();
        return;
      }

      // Ungroup Selection (Ctrl+Shift+G)
      const ungroupKeys = keybindings['ungroup'] || ['Ctrl', 'Shift', 'G'];
      if (
        matchesKeybinding(e, ungroupKeys) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'g')
      ) {
        e.preventDefault();
        useStore.getState().ungroupSelected();
        renderCanvas();
        return;
      }

      // Save scene (Ctrl+S)
      const saveKeys = keybindings['save-scene'] || ['Ctrl', 'S'];
      if (matchesKeybinding(e, saveKeys) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !e.shiftKey)) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('cizim:save-scene'));
        return;
      }

      // Open scene (Ctrl+O)
      const openKeys = keybindings['open-scene'] || ['Ctrl', 'O'];
      if (matchesKeybinding(e, openKeys) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o')) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('cizim:open-scene'));
        return;
      }

      // Help & Shortcuts modal
      const helpKeys = keybindings['help-toggle'] || ['?'];
      if (matchesKeybinding(e, helpKeys)) {
        e.preventDefault();
        const cur = useStore.getState().isShortcutsModalOpen;
        useStore.getState().setIsShortcutsModalOpen(!cur);
        return;
      }

      // Undo
      const undoKeys = keybindings['undo'] || ['Ctrl', 'Z'];
      if (matchesKeybinding(e, undoKeys)) {
        e.preventDefault();
        undo();
        renderCanvas();
      }

      // Redo
      const redoKeys = keybindings['redo'] || ['Ctrl', 'Y'];
      if (
        matchesKeybinding(e, redoKeys) ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        redo();
        renderCanvas();
      }

      // Keyboard Zoom In
      const zoomInKeys = keybindings['zoom-in'] || ['Ctrl', '+'];
      if (matchesKeybinding(e, zoomInKeys)) {
        e.preventDefault();
        const maxLimit = useStore.getState().mouseWheelSettings?.maxZoomLimit ?? 30;
        const cur = useStore.getState().zoom;
        const target = Math.min(cur * 1.25, maxLimit);
        useStore.getState().zoomAtPoint(target, hoverPointerPos?.x, hoverPointerPos?.y);
        renderCanvas();
        return;
      }

      // Keyboard Zoom Out
      const zoomOutKeys = keybindings['zoom-out'] || ['Ctrl', '-'];
      if (matchesKeybinding(e, zoomOutKeys)) {
        e.preventDefault();
        const cur = useStore.getState().zoom;
        const target = Math.max(cur / 1.25, 0.02);
        useStore.getState().zoomAtPoint(target, hoverPointerPos?.x, hoverPointerPos?.y);
        renderCanvas();
        return;
      }

      // Keyboard Reset Zoom
      const zoomResetKeys = keybindings['zoom-reset'] || ['Ctrl', '0'];
      if (matchesKeybinding(e, zoomResetKeys)) {
        e.preventDefault();
        useStore.getState().setZoomAndPan(1, 0, 0);
        renderCanvas();
        return;
      }

      // Arrow keys nudge (Left, Right, Up, Down) for selected element
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        const selId = useStore.getState().selectedId;
        const selIds = useStore.getState().selectedIds;
        const activeIds = selIds && selIds.length > 0 ? selIds : selId ? [selId] : [];
        if (activeIds.length > 0) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const deltaX =
            e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const deltaY =
            e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

          const currentElements = useStore.getState().elements;
          const updatedMap = new Map<string, CanvasElement>();

          for (const id of activeIds) {
            const target = currentElements.find((el) => el.id === id);
            if (target && !target.locked) {
              const moved = { ...target, x: target.x + deltaX, y: target.y + deltaY };
              updatedMap.set(moved.id, moved);

              // If nudging a frame, also nudge all non-locked elements inside this frame
              if (target.type === 'frame') {
                const children = getElementsInsideFrame(target, currentElements);
                for (const child of children) {
                  if (!child.locked && !updatedMap.has(child.id)) {
                    updatedMap.set(child.id, {
                      ...child,
                      x: child.x + deltaX,
                      y: child.y + deltaY,
                    });
                  }
                }
              }
            }
          }

          if (updatedMap.size > 0) {
            const movedElements = currentElements.map((el) => updatedMap.get(el.id) || el);
            const updated = updateBoundArrows(movedElements, updatedMap);
            useStore.getState().setElements(updated);
            useStore.getState().commitToHistory(updated);
            renderCanvas();
          }
          return;
        }
      }

      // Enter or F2 to edit selected frame's title
      if ((e.key === 'Enter' || e.key === 'F2') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const state = useStore.getState();
        const selId = state.selectedId;
        const currentElements = state.elements;
        const target = currentElements.find((el) => el.id === selId);
        if (target && target.type === 'frame') {
          e.preventDefault();
          const currentPanX = state.panX;
          const currentPanY = state.panY;
          const currentZoom = state.zoom;
          const minX = Math.min(target.x, target.x + target.width);
          const minY = Math.min(target.y, target.y + target.height);
          const badgeH = 20;
          const badgeY = minY - badgeH - 4;
          const screenPos = worldToScreen(minX, badgeY, currentPanX, currentPanY, currentZoom);
          setInlineText({
            elementId: target.id,
            worldX: minX,
            worldY: badgeY,
            screenX: screenPos.x,
            screenY: screenPos.y,
            text: target.frameTitle || 'Frame',
            fontSize: 12,
            fontFamily: 'sans-serif',
            textAlign: 'left',
            strokeColor: target.strokeColor || '#3b82f6',
            isFrameTitle: true,
          });
          return;
        }
      }

      // Frame shortcut: default 'F' (or customized)
      const frameKeys = keybindings['tool-frame'] || ['F'];
      if (matchesKeybinding(e, frameKeys)) {
        e.preventDefault();
        const state = useStore.getState();
        const currentSelectedIds =
          state.selectedIds && state.selectedIds.length > 0
            ? state.selectedIds
            : state.selectedId
            ? [state.selectedId]
            : [];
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

            const firstIndex = state.elements.findIndex((el) => currentSelectedIds.includes(el.id));
            const insertIdx = firstIndex !== -1 ? firstIndex : 0;
            const nextElements = [
              ...state.elements.slice(0, insertIdx),
              newFrame,
              ...state.elements.slice(insertIdx),
            ];

            state.setElements(nextElements);
            state.setSelectedId(newFrame.id);
            state.setSelectedIds([newFrame.id]);
            state.commitToHistory(nextElements);
            renderCanvas();
            return;
          }
        }
        useStore.getState().setActiveTool('frame');
        useStore.getState().setIsPropertiesPanelHidden(true);
        return;
      }

      // Tool shortcuts (supports rebindable keys or defaults)
      const toolBindingsList: Array<[string, Tool]> = [
        ['tool-selection', 'selection'],
        ['tool-rect', 'rectangle'],
        ['tool-diamond', 'diamond'],
        ['tool-ellipse', 'ellipse'],
        ['tool-arrow', 'arrow'],
        ['tool-line', 'line'],
        ['tool-draw', 'freedraw'],
        ['tool-text', 'text'],
        ['tool-image', 'image'],
        ['tool-eraser', 'eraser'],
        ['tool-checklist', 'checklist'],
      ];

      for (const [bindingId, toolType] of toolBindingsList) {
        const configuredKeys = keybindings[bindingId];
        if (matchesKeybinding(e, configuredKeys)) {
          e.preventDefault();
          useStore.getState().setIsPropertiesPanelHidden(true);
          if (toolType === 'image') {
            (async () => {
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
                } catch {}
              }
              const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
              fileInput?.click();
            })();
          } else if (toolType === 'checklist') {
            useStore.getState().createChecklistElement();
            useStore.getState().setActiveTool('selection');
            useStore.getState().setIsPropertiesPanelHidden(true);
            renderCanvas();
            return;
          } else {
            useStore.getState().setActiveTool(toolType);
            useStore.getState().setIsPropertiesPanelHidden(true);
            resetCursorToTool();
            if (toolType === 'text') {
              window.dispatchEvent(new CustomEvent('canvas:open-text-box'));
            }
          }
          return;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
      if (e.key === 'Shift') {
        updateActiveInteractionWithShift(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [deleteSelected, duplicateSelected, undo, redo]);

  // Update active interaction when Shift is pressed/released dynamically
  const updateActiveInteractionWithShift = useCallback((isShift: boolean) => {
    const interaction = interactionRef.current;
    const lastPos = lastPointerPosRef.current;
    if (!lastPos) return;

    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;
    const worldPos = screenToWorld(
      lastPos.x,
      lastPos.y,
      currentPanX,
      currentPanY,
      currentZoom
    );

    // DRAWING
    if (interaction.mode === 'drawing' && interaction.currentElementId) {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (!targetElement || targetElement.type === 'freedraw') return;

      let width = worldPos.x - targetElement.x;
      let height = worldPos.y - targetElement.y;

      if (
        isShift &&
        (targetElement.type === 'rectangle' ||
          targetElement.type === 'diamond' ||
          targetElement.type === 'ellipse' ||
          targetElement.type === 'sticky')
      ) {
        const side = Math.max(Math.abs(width), Math.abs(height));
        const signX = width >= 0 ? 1 : -1;
        const signY = height >= 0 ? 1 : -1;
        width = side * signX;
        height = side * signY;
      } else if (
        isShift &&
        (targetElement.type === 'line' || targetElement.type === 'arrow')
      ) {
        const angle = Math.atan2(height, width);
        const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
        const length = Math.hypot(width, height);
        width = length * Math.cos(snapAngle);
        height = length * Math.sin(snapAngle);
      }

      const updated = currentElements.map((el) =>
        el.id === targetElement.id ? { ...el, width, height } : el
      );
      useStore.getState().setElements(updated);
    }

    // RESIZING
    if (
      interaction.mode === 'resizing' &&
      interaction.currentElementId &&
      interaction.originalElement &&
      interaction.resizeHandle
    ) {
      const orig = interaction.originalElement;
      const handle = interaction.resizeHandle;
      const currentElements = useStore.getState().elements;

      let newX = orig.x;
      let newY = orig.y;
      let newWidth = orig.width;
      let newHeight = orig.height;

      if (orig.type === 'image') {
        const resized = calculateImageProportionalResize(orig, handle, worldPos);
        newX = resized.x;
        newY = resized.y;
        newWidth = resized.width;
        newHeight = resized.height;
      } else if (orig.type === 'text') {
        const minTextW = 80;
        if (handle === 'e' || handle === 'se' || handle === 'ne') {
          newWidth = Math.max(minTextW, worldPos.x - orig.x);
        } else if (handle === 'w' || handle === 'sw' || handle === 'nw') {
          const rightEdge = orig.x + orig.width;
          newWidth = Math.max(minTextW, rightEdge - worldPos.x);
          newX = rightEdge - newWidth;
        }

        const fontCss = getFontFamilyString(orig.fontFamily);
        const dims = calculateSmartTextDimensions(
          orig.text || '',
          orig.fontSize || 22,
          fontCss,
          newWidth,
          false // explicitly resized
        );
        newHeight = dims.height;
      } else {
        const isShape234 =
          orig.type === 'rectangle' ||
          orig.type === 'diamond' ||
          orig.type === 'ellipse' ||
          orig.type === 'sticky';

        if (handle === 'e') {
          newWidth = Math.max(10, worldPos.x - orig.x);
        } else if (handle === 'w') {
          const rightEdge = orig.x + orig.width;
          newWidth = Math.max(10, rightEdge - worldPos.x);
          newX = rightEdge - newWidth;
        } else if (handle === 'se') {
          newWidth = worldPos.x - orig.x;
          newHeight = worldPos.y - orig.y;
          if (isShift && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side * (newWidth >= 0 ? 1 : -1);
            newHeight = side * (newHeight >= 0 ? 1 : -1);
          }
        } else if (handle === 'sw') {
          const rightEdge = orig.x + orig.width;
          newWidth = rightEdge - worldPos.x;
          newHeight = worldPos.y - orig.y;
          if (isShift && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side;
            newHeight = side * (newHeight >= 0 ? 1 : -1);
          }
          newX = rightEdge - newWidth;
        } else if (handle === 'ne') {
          const bottomEdge = orig.y + orig.height;
          newWidth = worldPos.x - orig.x;
          newHeight = bottomEdge - worldPos.y;
          if (isShift && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side * (newWidth >= 0 ? 1 : -1);
            newHeight = side;
          }
          newY = bottomEdge - newHeight;
        } else if (handle === 'nw') {
          const rightEdge = orig.x + orig.width;
          const bottomEdge = orig.y + orig.height;
          newWidth = rightEdge - worldPos.x;
          newHeight = bottomEdge - worldPos.y;
          if (isShift && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side;
            newHeight = side;
          }
          newX = rightEdge - newWidth;
          newY = bottomEdge - newHeight;
        }
      }

      const updated = currentElements.map((el) =>
        el.id === orig.id
          ? { ...el, x: newX, y: newY, width: newWidth, height: newHeight }
          : el
      );
      useStore.getState().setElements(updated);
    }
  }, []);

  // Reset cursor based on tool and spacebar state
  const resetCursorToTool = useCallback(() => {
    if (isSpacePressed || activeTool === 'hand') {
      setCursorStyle('grab');
    } else if (activeTool === 'selection') {
      setCursorStyle('default');
    } else if (activeTool === 'eraser') {
      setCursorStyle('none');
    } else if (activeTool === 'text') {
      setCursorStyle('text');
    } else {
      setCursorStyle('crosshair');
    }
  }, [isSpacePressed, activeTool, isDark]);

  // Reliable panning termination
  const endPanning = useCallback(() => {
    if (interactionRef.current.mode === 'panning') {
      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      panningButtonRef.current = null;
      resetCursorToTool();
    }
  }, [resetCursorToTool]);

  // Reliable arrow handle adjustment termination (e.g. releasing right or left click hold)
  const endArrowHandleAdjustment = useCallback(() => {
    if (interactionRef.current.mode === 'arrow-handle') {
      const interaction = interactionRef.current;
      const canvas = canvasRef.current;
      if (canvas && activeArrowPointerIdRef.current !== null) {
        try {
          if (canvas.hasPointerCapture(activeArrowPointerIdRef.current)) {
            canvas.releasePointerCapture(activeArrowPointerIdRef.current);
          }
        } catch {}
      }
      activeArrowPointerIdRef.current = null;

      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );

      if (targetElement && (targetElement.type === 'arrow' || targetElement.type === 'line')) {
        let updatedBindingEl = { ...targetElement };
        if (interaction.arrowHandle === 'start') {
          updatedBindingEl.startBinding = activeSnapRef.current
            ? {
                elementId: activeSnapRef.current.elementId,
                anchorRatio: activeSnapRef.current.anchorRatio,
              }
            : null;
        } else if (interaction.arrowHandle === 'end') {
          updatedBindingEl.endBinding = activeSnapRef.current
            ? {
                elementId: activeSnapRef.current.elementId,
                anchorRatio: activeSnapRef.current.anchorRatio,
              }
            : null;
        }

        if (updatedBindingEl.arrowType === 'elbow') {
          updatedBindingEl.elbowPoints = getElbowPoints(
            { ...updatedBindingEl, elbowPoints: undefined },
            currentElements
          );
        }

        const updated = currentElements.map((el) =>
          el.id === targetElement.id ? updatedBindingEl : el
        );
        useStore.getState().setElements(updated);
        commitToHistory(updated);
      } else {
        commitToHistory();
      }

      activeSnapRef.current = null;
      setActiveSnap(null);
      snapTargetElementIdRef.current = null;
      setSnapTargetElementId(null);
      isRightClickAdjustingArrowRef.current = false;
      setEndpointTooltip(null);

      // Return to the previous active tool from before the adjustment
      const prevTool = arrowHandlePreviousToolRef.current;
      arrowHandlePreviousToolRef.current = null;
      if (prevTool) {
        useStore.getState().setActiveTool(prevTool);
      }

      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      renderCanvas();
    }
  }, [commitToHistory, resetCursorToTool, renderCanvas]);

  // Global listeners to ensure panning reliably ends when mouse button is released anywhere
  useEffect(() => {
    const handleGlobalPointerUp = (e: PointerEvent | MouseEvent) => {
      if (interactionRef.current.mode === 'panning') {
        if (
          panningButtonRef.current === null ||
          e.button === panningButtonRef.current ||
          e.buttons === 0
        ) {
          endPanning();
        }
      }
      if (interactionRef.current.mode === 'arrow-handle') {
        if (isRightClickAdjustingArrowRef.current) {
          if (e.button === 2 || (e.buttons & 2) === 0 || e.buttons === 0) {
            endArrowHandleAdjustment();
          }
        } else {
          if (e.button === 0 || (e.buttons & 1) === 0 || e.buttons === 0) {
            endArrowHandleAdjustment();
          }
        }
      }
    };

    const handleGlobalContextMenu = (e: MouseEvent) => {
      if (
        rightClickDidPanRef.current ||
        rightDoubleClickedRecentlyRef.current ||
        panningButtonRef.current === 2 ||
        interactionRef.current.mode === 'panning' ||
        interactionRef.current.mode === 'arrow-handle' ||
        isRightClickAdjustingArrowRef.current
      ) {
        e.preventDefault();
        rightClickDidPanRef.current = false;
        if (interactionRef.current.mode === 'panning') {
          endPanning();
        }
        if (
          interactionRef.current.mode === 'arrow-handle' &&
          isRightClickAdjustingArrowRef.current
        ) {
          endArrowHandleAdjustment();
        }
      }
      useStore.getState().setIsPropertiesPanelHidden(true);
    };

    const handleGlobalPointerDown = (e: MouseEvent | PointerEvent) => {
      if (contextMenuRef.current && contextMenuRef.current.contains(e.target as Node)) {
        return;
      }
      setContextMenu(null);
      if (e.button === 2) {
        useStore.getState().setIsPropertiesPanelHidden(true);
        // Do not trigger tool switch if right-clicking to adjust arrow curves
        if (hoveredArrowHandleRef.current || isRightClickAdjustingArrowRef.current) {
          return;
        }

        // Single right-click: immediately switch to selection tool
        // User request: "mouse sağ tuşuna bastığımda selection moduna dönsün"
        if (useStore.getState().activeTool !== 'selection') {
          useStore.getState().setActiveTool('selection');
          resetCursorToTool();
          renderCanvas();
        }

        lastRightClickPosRef.current = { x: e.clientX, y: e.clientY };
        lastRightClickTimeRef.current = performance.now();
      }
    };

    window.addEventListener('pointerdown', handleGlobalPointerDown as any, true);
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('mouseup', handleGlobalPointerUp);
    window.addEventListener('contextmenu', handleGlobalContextMenu);

    return () => {
      window.removeEventListener('pointerdown', handleGlobalPointerDown as any, true);
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('mouseup', handleGlobalPointerUp);
      window.removeEventListener('contextmenu', handleGlobalContextMenu);
    };
  }, [endPanning, endArrowHandleAdjustment]);

  // Update cursor based on tool and spacebar state
  useEffect(() => {
    if (interactionRef.current.mode === 'panning') {
      setCursorStyle('grabbing');
    } else {
      resetCursorToTool();
    }
  }, [isSpacePressed, activeTool, resetCursorToTool]);

  // Clear snap targets when switching away from arrow or line tools
  useEffect(() => {
    if (activeTool !== 'arrow' && activeTool !== 'line') {
      if (snapTargetElementIdRef.current) {
        snapTargetElementIdRef.current = null;
        setSnapTargetElementId(null);
      }
      if (activeSnapRef.current) {
        activeSnapRef.current = null;
        setActiveSnap(null);
      }
    }
  }, [activeTool]);

  // Finish text editing handler
  const commitInlineText = () => {
    if (!inlineText) return;
    const currentText = inlineText.text;
    if (currentText.trim().length > 0) {
      const state = useStore.getState();
      const targetFontFamily = inlineText.fontFamily || state.fontFamily;
      const targetFontSize = inlineText.fontSize || state.fontSize;
      const isDark =
        state.theme === 'dark' ||
        (state.theme === 'system' &&
          typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      const defaultTextCol = isDark ? state.textColorDark : state.textColorLight;
      const currentSelectedEl = inlineText.elementId
        ? state.elements.find((el) => el.id === inlineText.elementId)
        : null;
      const targetStrokeColor =
        inlineText.strokeColor || currentSelectedEl?.strokeColor || defaultTextCol;
      const targetTextAlign = inlineText.textAlign || state.textAlign;
      const targetOpacity = state.opacity;

      const fontCss = getFontFamilyString(targetFontFamily);
      const dims = calculateSmartTextDimensions(
        currentText,
        targetFontSize,
        fontCss,
        currentSelectedEl?.width,
        currentSelectedEl?.autoWidth,
        state.bold,
        state.italic,
        state.underline
      );

      if (inlineText.elementId) {
        const targetEl = state.elements.find((el) => el.id === inlineText.elementId);
        if (targetEl && (targetEl.type === 'arrow' || targetEl.type === 'line')) {
          // Update arrow text at middle snap point
          state.updateElement(inlineText.elementId, {
            text: currentText,
            fontSize: targetFontSize,
            fontFamily: targetFontFamily,
            textAlign: 'center',
          });
          commitToHistory();
        } else if (targetEl && targetEl.type === 'sticky') {
          // Update sticky note text and auto-expand height if content is long
          const stickyW = Math.abs(targetEl.width) || 180;
          const minH = calculateStickyMinHeight(
            currentText,
            stickyW,
            targetFontSize,
            targetFontFamily
          );
          const newHeight = Math.max(Math.abs(targetEl.height) || 180, minH);

          state.updateElement(inlineText.elementId, {
            text: currentText,
            height: newHeight,
            fontSize: targetFontSize,
            fontFamily: targetFontFamily,
            textAlign: targetTextAlign,
          });
          commitToHistory();
        } else if (targetEl && targetEl.type === 'frame') {
          state.updateElement(inlineText.elementId, {
            frameTitle: currentText.trim() || 'Frame',
          });
          commitToHistory();
        } else if (targetEl && targetEl.type !== 'text') {
          // Shape container (rectangle, diamond, ellipse, customShape)
          state.updateElement(inlineText.elementId, {
            text: currentText,
            fontSize: targetFontSize,
            fontFamily: targetFontFamily,
          });
          commitToHistory();
        } else {
          // Update existing text element with smart width and auto-height
          state.updateElement(inlineText.elementId, {
            text: currentText,
            width: dims.width,
            height: dims.height,
            fontSize: targetFontSize,
            fontFamily: targetFontFamily,
            textAlign: targetTextAlign,
            strokeColor: targetStrokeColor,
            autoWidth: currentSelectedEl?.autoWidth,
          });
          commitToHistory();
        }
      } else {
        // Create new text element
        const newTextEl: CanvasElement = {
          id: crypto.randomUUID(),
          type: 'text',
          x: inlineText.worldX,
          y: inlineText.worldY,
          width: dims.width,
          height: dims.height,
          strokeColor: targetStrokeColor,
          backgroundColor: 'transparent',
          strokeWidth: 2,
          roughness: 1,
          seed: Math.floor(Math.random() * 2000000000) + 1,
          text: currentText,
          fontSize: targetFontSize,
          fontFamily: targetFontFamily,
          textAlign: targetTextAlign,
          opacity: targetOpacity,
          bold: state.bold,
          italic: state.italic,
          underline: state.underline,
          autoWidth: true,
        };
        state.addElement(newTextEl);
        state.setSelectedId(newTextEl.id);
        commitToHistory();
      }
    } else if (inlineText.elementId) {
      const targetEl = useStore.getState().elements.find((el) => el.id === inlineText.elementId);
      if (targetEl && (targetEl.type === 'arrow' || targetEl.type === 'line')) {
        // Emptied arrow text: clear text without deleting the arrow
        useStore.getState().updateElement(inlineText.elementId, { text: '' });
        commitToHistory();
      } else if (targetEl && targetEl.type === 'sticky') {
        // Emptied sticky text: clear text without deleting the sticky note
        useStore.getState().updateElement(inlineText.elementId, { text: '' });
        commitToHistory();
      } else if (targetEl && targetEl.type === 'frame') {
        // Emptied frame title: revert to default "Frame" without deleting the frame
        useStore.getState().updateElement(inlineText.elementId, { frameTitle: 'Frame' });
        commitToHistory();
      } else if (targetEl && targetEl.type !== 'text') {
        // Emptied shape text: clear text without deleting shape
        useStore.getState().updateElement(inlineText.elementId, { text: '' });
        commitToHistory();
      } else {
        // If emptied standalone text element, delete existing
        deleteElement(inlineText.elementId);
      }
    }
    setInlineText(null);
  };

  const applyMarkdownFormat = (
    type: 'bold' | 'italic' | 'underline' | 'code' | 'list' | 'numbered' | 'h1' | 'h2' | 'align',
    alignVal?: TextAlign
  ) => {
    if (!inlineText) return;

    if (type === 'align' && alignVal) {
      setInlineText((prev) => (prev ? { ...prev, textAlign: alignVal } : null));
      if (inlineText.elementId) {
        useStore.getState().updateElement(inlineText.elementId, { textAlign: alignVal });
      }
      window.dispatchEvent(
        new CustomEvent('whiteboard:format-text', { detail: { command: 'align', align: alignVal } })
      );
      renderCanvas();
      return;
    }

    window.dispatchEvent(
      new CustomEvent('whiteboard:format-text', { detail: { command: type } })
    );
  };

  // Pointer event handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    stopWheelZoomRef.current?.();
    if (useStore.getState().previewVersion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    lastPointerPosRef.current = { x: clientX, y: clientY };
    updateEraserCursor(clientX, clientY);

    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;

    const worldPos = screenToWorld(
      clientX,
      clientY,
      currentPanX,
      currentPanY,
      currentZoom
    );

    // If text editor is open:
    if (inlineText) {
      if (inlineText.text.trim().length === 0 && activeTool === 'text') {
        // User clicked somewhere else with text tool while previous box was empty:
        // Move the empty text box directly to the new clicked position!
        setInlineText((prev) =>
          prev
            ? {
                ...prev,
                worldX: worldPos.x,
                worldY: worldPos.y,
                screenX: clientX,
                screenY: clientY,
              }
            : null
        );
        setTimeout(() => textareaRef.current?.focus(), 20);
        return;
      }
      commitInlineText();
      if (activeTool !== 'text' && activeTool !== 'sticky') {
        return;
      }
    }

    canvas.setPointerCapture(e.pointerId);

    // RIGHT-CLICK: ARROW CURVATURE ADJUSTMENT IN GRAB STATE
    // User request: "kavisleri düzenlemek için grab durumuna geçtiğinde sağ tuşu kullanayım , sol tuşa bastığımda yeni ok çizimine devam edeyim"
    if (e.button === 2) {
      useStore.getState().setIsPropertiesPanelHidden(true);
      rightClickDidPanRef.current = false;
      const currentElementsState = useStore.getState().elements;
      const currentSelectedIdState = useStore.getState().selectedId;
      const currentSelectedIdsState = useStore.getState().selectedIds || [];

      // Arrow curvature adjustment on right-click is strictly reserved for the arrow/line drawing tool
      // or when a single arrow/line is selected and hovered. It must NEVER hijack multi-selection!
      const canAdjustArrowOnRightClick =
        currentSelectedIdsState.length <= 1 &&
        (activeTool === 'arrow' ||
          activeTool === 'line' ||
          hoveredArrowHandleRef.current !== null ||
          (currentSelectedIdsState.length === 1 &&
            currentElementsState.some(
              (el) =>
                el.id === currentSelectedIdsState[0] &&
                (el.type === 'arrow' || el.type === 'line')
            )));

      if (canAdjustArrowOnRightClick) {
        const directArrowHandleHit = findArrowHandleUnderPoint(
          currentElementsState,
          worldPos,
          currentZoom,
          currentSelectedIdState
        );

        const targetArrowHandle = directArrowHandleHit
          ? directArrowHandleHit
          : hoveredArrowHandleRef.current
          ? {
              element: currentElementsState.find(
                (el) => el.id === hoveredArrowHandleRef.current!.elementId
              )!,
              handle: hoveredArrowHandleRef.current.handle,
            }
          : null;

        let arrowToAdjust = targetArrowHandle?.element;
        let handleToAdjust = targetArrowHandle?.handle;

        // If not hit handle directly, also check if right-clicked directly on any arrow/line
        if (!arrowToAdjust) {
          const hitArrowEl = [...currentElementsState]
            .reverse()
            .find(
              (el) =>
                (el.type === 'arrow' || el.type === 'line') &&
                !el.locked &&
                isPointInElement(worldPos, el, 16 / currentZoom)
            );
          if (hitArrowEl) {
            arrowToAdjust = hitArrowEl;
            if (hitArrowEl.arrowType === 'elbow') {
              const pts = getElbowPoints(hitArrowEl);
              const startW = { x: hitArrowEl.x + pts[0].x, y: hitArrowEl.y + pts[0].y };
              const endW = {
                x: hitArrowEl.x + pts[pts.length - 1].x,
                y: hitArrowEl.y + pts[pts.length - 1].y,
              };
              const distStart = distance(worldPos.x, worldPos.y, startW.x, startW.y);
              const distEnd = distance(worldPos.x, worldPos.y, endW.x, endW.y);
              const threshold = Math.max(28, 28 / currentZoom);
              if (distStart <= threshold) {
                handleToAdjust = 'start';
              } else if (distEnd <= threshold) {
                handleToAdjust = 'end';
              } else {
                handleToAdjust = 'segment-0';
              }
            } else {
              const { start, end } = getArrowPoints(hitArrowEl);
              const distStart = distance(worldPos.x, worldPos.y, start.x, start.y);
              const distEnd = distance(worldPos.x, worldPos.y, end.x, end.y);
              const threshold = Math.max(28, 28 / currentZoom);
              if (distStart <= threshold) {
                handleToAdjust = 'start';
              } else if (distEnd <= threshold) {
                handleToAdjust = 'end';
              } else {
                handleToAdjust = 'mid';
              }
            }
          }
        }

        if (arrowToAdjust && handleToAdjust) {
          e.preventDefault();
          e.stopPropagation();
          arrowHandlePreviousToolRef.current = activeTool;
          isRightClickAdjustingArrowRef.current = true;
          activeArrowPointerIdRef.current = e.pointerId;
          setEndpointTooltip(null);
          panningButtonRef.current = null;

          setSelectedId(arrowToAdjust.id);
          setSelectedIds([arrowToAdjust.id]);
          interactionRef.current = {
            mode: 'arrow-handle',
            startClient: { x: clientX, y: clientY },
            startPan: { x: currentPanX, y: currentPanY },
            startWorld: worldPos,
            currentElementId: arrowToAdjust.id,
            arrowHandle: handleToAdjust,
            originalElement: {
              ...arrowToAdjust,
              elbowPoints:
                arrowToAdjust.arrowType === 'elbow'
                  ? [...getElbowPoints(arrowToAdjust)]
                  : undefined,
            },
          };
          if (handleToAdjust.startsWith('segment-')) {
            const segIdx = parseInt(handleToAdjust.replace('segment-', ''));
            const isVert = isElbowSegmentVertical(arrowToAdjust, segIdx);
            setCursorStyle(isVert ? 'ew-resize' : 'ns-resize');
          } else if (handleToAdjust === 'start' || handleToAdjust === 'end') {
            setCursorStyle('crosshair');
          } else {
            setCursorStyle('grabbing');
          }
          renderCanvas();
          return;
        }
      }

      // Single right-click: immediately switch to selection tool
      // User request: "mouse sağ tuşuna bastığımda selection moduna dönsün"
      if (useStore.getState().activeTool !== 'selection') {
        useStore.getState().setActiveTool('selection');
        resetCursorToTool();
        renderCanvas();
      }

      lastRightClickPosRef.current = { x: clientX, y: clientY };
      lastRightClickTimeRef.current = performance.now();
    }

    if (rightDoubleClickedRecentlyRef.current) {
      e.preventDefault();
      return;
    }

    // Panning check: Hand tool OR Space pressed OR Middle mouse button (button === 1) OR Right mouse button (button === 2)
    if (activeTool === 'hand' || isSpacePressed || e.button === 1 || e.button === 2) {
      panningButtonRef.current = e.button;
      interactionRef.current = {
        mode: 'panning',
        startClient: { x: clientX, y: clientY },
        startPan: { x: currentPanX, y: currentPanY },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      setCursorStyle('grabbing');
      return;
    }

    if (e.button !== 0) return;

    // 0. ARROW HANDLE HIT CHECK (Left-click on editing circles / handles in ANY mode: selection, arrow, line, etc.)
    // If the user clicks on any arrow's curvature circle, endpoints, or elbow segments, adjust it instead of drawing a new arrow!
    const currentElementsState = useStore.getState().elements;
    const currentSelectedIdState = useStore.getState().selectedId;
    const directArrowHandleHit =
      findArrowHandleUnderPoint(
        currentElementsState,
        worldPos,
        currentZoom,
        currentSelectedIdState
      ) ||
      (hoveredArrowHandleRef.current
        ? {
            element: currentElementsState.find(
              (el) => el.id === hoveredArrowHandleRef.current!.elementId
            )!,
            handle: hoveredArrowHandleRef.current.handle,
          }
        : null);

    if (directArrowHandleHit && directArrowHandleHit.element) {
      const { element: arrowEl, handle: arrowHandle } = directArrowHandleHit;
      setSelectedId(arrowEl.id);
      setSelectedIds([arrowEl.id]);
      arrowHandlePreviousToolRef.current = activeTool;
      useStore.getState().setIsPropertiesPanelHidden(false);
      activeArrowPointerIdRef.current = e.pointerId;
      setEndpointTooltip(null);
      interactionRef.current = {
        mode: 'arrow-handle',
        startClient: { x: clientX, y: clientY },
        startPan: { x: currentPanX, y: currentPanY },
        startWorld: worldPos,
        currentElementId: arrowEl.id,
        arrowHandle,
        originalElement: {
          ...arrowEl,
          elbowPoints:
            arrowEl.arrowType === 'elbow'
              ? [...getElbowPoints(arrowEl)]
              : undefined,
        },
      };
      if (arrowHandle.startsWith('segment-')) {
        const segIdx = parseInt(arrowHandle.replace('segment-', ''));
        const isVert = isElbowSegmentVertical(arrowEl, segIdx);
        setCursorStyle(isVert ? 'ew-resize' : 'ns-resize');
      } else {
        setCursorStyle(arrowHandle === 'mid' ? 'grabbing' : 'crosshair');
      }
      renderCanvas();
      return;
    }

    // When starting to use any drawing or erasing tool on empty canvas, deselect previous element
    if (activeTool !== 'selection') {
      const curSelId = useStore.getState().selectedId;
      const curSelIds = useStore.getState().selectedIds;
      if (curSelId || (curSelIds && curSelIds.length > 0)) {
        useStore.getState().setSelectedId(null);
        useStore.getState().setSelectedIds([]);
      }
    }

    // ERASER TOOL
    if (activeTool === 'eraser') {
      stopTrailLoop();

      eraserTrailRef.current = {
        points: [{ x: worldPos.x, y: worldPos.y, time: performance.now() }],
      };
      erasingElementIdsRef.current = new Set<string>();

      const currentElements = useStore.getState().elements;
      const hit = [...currentElements]
        .reverse()
        .find((el) => isPointInElement(worldPos, el, 6 / currentZoom));
      if (hit) {
        erasingElementIdsRef.current.add(hit.id);
      }

      interactionRef.current = {
        mode: 'erasing',
        startClient: { x: clientX, y: clientY },
        startPan: { x: currentPanX, y: currentPanY },
        startWorld: worldPos,
        currentElementId: null,
      };
      startTrailLoop();
      renderCanvas();
      return;
    }

    // TEXT TOOL
    if (activeTool === 'text') {
      // Check if clicking existing text to edit
      const currentElements = useStore.getState().elements;
      const hitText = [...currentElements]
        .reverse()
        .find(
          (el) => el.type === 'text' && isPointInElement(worldPos, el, 10 / currentZoom)
        );

      const st = useStore.getState();
      const isDark =
        st.theme === 'dark' ||
        (st.theme === 'system' &&
          typeof window !== 'undefined' &&
          window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      const defaultTextCol = isDark ? st.textColorDark : st.textColorLight;

      // Check if clicking an arrow or line to add text directly to the arrow!
      const hitArrow = !hitText
        ? [...currentElements]
            .reverse()
            .find(
              (el) =>
                (el.type === 'arrow' || el.type === 'line') &&
                isPointInElement(worldPos, el, 15 / currentZoom)
            )
        : null;

      if (hitArrow) {
        const ratio = hitArrow.text && hitArrow.textPositionRatio !== undefined
          ? hitArrow.textPositionRatio
          : projectPointOntoArrow(hitArrow, worldPos.x, worldPos.y);
        if (hitArrow.textPositionRatio === undefined) {
          useStore.getState().updateElement(hitArrow.id, { textPositionRatio: ratio });
        }
        const textPos = getArrowTextPosition({ ...hitArrow, textPositionRatio: ratio });
        const screenPos = worldToScreen(
          textPos.x,
          textPos.y,
          currentPanX,
          currentPanY,
          currentZoom
        );
        setInlineText({
          elementId: hitArrow.id,
          worldX: textPos.x,
          worldY: textPos.y,
          screenX: screenPos.x,
          screenY: screenPos.y,
          text: hitArrow.text || '',
          fontSize: hitArrow.fontSize || st.fontSize,
          fontFamily: hitArrow.fontFamily || st.fontFamily,
          textAlign: 'center',
          strokeColor: hitArrow.strokeColor || defaultTextCol,
          isArrowText: true,
        });
        setSelectedId(hitArrow.id);
        setEndpointTooltip(null);
        return;
      }

      const targetX = hitText ? hitText.x : worldPos.x;
      const targetY = hitText ? hitText.y : worldPos.y;
      const screenPos = worldToScreen(
        targetX,
        targetY,
        currentPanX,
        currentPanY,
        currentZoom
      );

      setInlineText({
        elementId: hitText?.id,
        worldX: targetX,
        worldY: targetY,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitText?.text || '',
        fontSize: hitText?.fontSize || st.fontSize,
        fontFamily: hitText?.fontFamily || st.fontFamily,
        textAlign: hitText?.textAlign || st.textAlign,
        strokeColor: hitText?.strokeColor || defaultTextCol,
      });
      if (hitText) {
        setSelectedId(hitText.id);
      }
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          if (hitText?.text) {
            textareaRef.current.setSelectionRange(
              textareaRef.current.value.length,
              textareaRef.current.value.length
            );
          }
        }
      }, 30);
      return;
    }

    // SELECTION MODE
    if (activeTool === 'selection') {
      const currentElements = useStore.getState().elements;
      const currentSelectedId = useStore.getState().selectedId;
      const currentSelectedIds = useStore.getState().selectedIds || [];

      // 0. Check if clicked directly on the text of any arrow/line to slide it along its spline
      const hitArrowForText = [...currentElements].reverse().find(
        (el) =>
          (el.type === 'arrow' || el.type === 'line') &&
          el.text &&
          el.text.trim().length > 0 &&
          isPointInArrowText(el, worldPos, 6 / currentZoom)
      );

      if (hitArrowForText) {
        setSelectedId(hitArrowForText.id);
        setSelectedIds([hitArrowForText.id]);
        interactionRef.current = {
          mode: 'sliding-arrow-text',
          startClient: { x: clientX, y: clientY },
          startPan: { x: currentPanX, y: currentPanY },
          startWorld: worldPos,
          currentElementId: hitArrowForText.id,
          originalElement: { ...hitArrowForText },
        };
        setCursorStyle('grabbing');
        return;
      }

      // 0.5. Check if clicked directly on a checklist checkbox to toggle completion instantly!
      const hitChecklistEl = [...currentElements].reverse().find(
        (el) => el.type === 'checklist' && isPointInElement(worldPos, el, 4 / currentZoom)
      );

      if (hitChecklistEl) {
        const itemHit = getChecklistItemAtPoint(hitChecklistEl, worldPos.x, worldPos.y);
        if (itemHit && itemHit.isCheckbox) {
          useStore.getState().toggleChecklistItem(hitChecklistEl.id, itemHit.itemId);
          setSelectedId(hitChecklistEl.id);
          setSelectedIds([hitChecklistEl.id]);
          renderCanvas();
          return;
        }
      }

      // 1. Check if clicked on rotate handle or resize handle of group (if >1 selected)
      if (currentSelectedIds.length > 1) {
        const selectedGroupElements = currentElements.filter((el) =>
          currentSelectedIds.includes(el.id)
        );
        const groupBbox = getGroupBoundingBox(selectedGroupElements);

        if (isPointNearRotateHandle(groupBbox, worldPos, currentZoom)) {
          const center = {
            x: groupBbox.minX + groupBbox.width / 2,
            y: groupBbox.minY + groupBbox.height / 2,
          };
          const startAngle = Math.atan2(worldPos.y - center.y, worldPos.x - center.x);
          interactionRef.current = {
            mode: 'group-rotating',
            startClient: { x: clientX, y: clientY },
            startPan: { x: currentPanX, y: currentPanY },
            startWorld: worldPos,
            currentElementId: null,
            groupCenter: center,
            startAngle,
            originalElements: selectedGroupElements.map((el) => ({ ...el })),
            originalGroupBoundingBox: groupBbox,
          };
          setCursorStyle('grabbing');
          return;
        }

        const groupHandle = getGroupResizeHandleAtPoint(groupBbox, worldPos, currentZoom);
        if (groupHandle) {
          interactionRef.current = {
            mode: 'group-resizing',
            startClient: { x: clientX, y: clientY },
            startPan: { x: currentPanX, y: currentPanY },
            startWorld: worldPos,
            currentElementId: null,
            resizeHandle: groupHandle,
            originalElements: selectedGroupElements.map((el) => ({ ...el })),
            originalGroupBoundingBox: groupBbox,
          };
          setCursorStyle(
            groupHandle === 'nw' || groupHandle === 'se' ? 'nwse-resize' : 'nesw-resize'
          );
          return;
        }
      }

      // Check if clicked on arrow handle, rotate handle, or resize handle of currently selected single element
      if (currentSelectedId && currentSelectedIds.length <= 1) {
        const selectedEl = currentElements.find((el) => el.id === currentSelectedId);
        if (selectedEl) {
          // Arrow curvature, endpoint, and elbow segment handles
          if (selectedEl.type === 'arrow' || selectedEl.type === 'line') {
            const arrowHandle = getArrowHandleAtPoint(selectedEl, worldPos, currentZoom);
            if (arrowHandle) {
              arrowHandlePreviousToolRef.current = activeTool;
              activeArrowPointerIdRef.current = e.pointerId;
              setEndpointTooltip(null);
              interactionRef.current = {
                mode: 'arrow-handle',
                startClient: { x: clientX, y: clientY },
                startPan: { x: currentPanX, y: currentPanY },
                startWorld: worldPos,
                currentElementId: selectedEl.id,
                arrowHandle,
                originalElement: {
                  ...selectedEl,
                  elbowPoints:
                    selectedEl.arrowType === 'elbow'
                      ? [...getElbowPoints(selectedEl)]
                      : undefined,
                },
              };
              if (arrowHandle.startsWith('segment-')) {
                const segIdx = parseInt(arrowHandle.replace('segment-', ''));
                const isVert = isElbowSegmentVertical(selectedEl, segIdx);
                setCursorStyle(isVert ? 'ew-resize' : 'ns-resize');
              } else {
                setCursorStyle(arrowHandle === 'mid' ? 'grabbing' : 'crosshair');
              }
              return;
            }
          }

          // Single element rotate handle
          if (
            !selectedEl.locked &&
            selectedEl.type !== 'arrow' &&
            selectedEl.type !== 'line' &&
            selectedEl.type !== 'frame'
          ) {
            const elBaseBox = getElementBaseBoundingBox(selectedEl);
            if (isPointNearRotateHandle(elBaseBox, worldPos, currentZoom, selectedEl.angle || 0)) {
              const center = {
                x: elBaseBox.minX + elBaseBox.width / 2,
                y: elBaseBox.minY + elBaseBox.height / 2,
              };
              const startAngle = Math.atan2(worldPos.y - center.y, worldPos.x - center.x);
              interactionRef.current = {
                mode: 'rotating',
                startClient: { x: clientX, y: clientY },
                startPan: { x: currentPanX, y: currentPanY },
                startWorld: worldPos,
                currentElementId: selectedEl.id,
                groupCenter: center,
                startAngle,
                originalElement: { ...selectedEl },
              };
              setCursorStyle('grabbing');
              return;
            }
          }

          // Shape resize handles
          const handle = getResizeHandleAtPoint(selectedEl, worldPos, currentZoom);
          if (handle) {
            const bbox = getElementBoundingBox(selectedEl);
            interactionRef.current = {
              mode: 'resizing',
              startClient: { x: clientX, y: clientY },
              startPan: { x: currentPanX, y: currentPanY },
              startWorld: worldPos,
              currentElementId: selectedEl.id,
              resizeHandle: handle,
              originalElement: {
                ...selectedEl,
                width: selectedEl.width || bbox.width,
                height: selectedEl.height || bbox.height,
              },
            };
            setCursorStyle(
              handle === 'e' || handle === 'w'
                ? 'ew-resize'
                : handle === 'nw' || handle === 'se'
                ? 'nwse-resize'
                : 'nesw-resize'
            );
            return;
          }
        }
      }

      // 2. Check if clicked on an element to select / drag (locked elements cannot be selected)
      let hitElement: CanvasElement | undefined;
      if (currentSelectedId) {
        const selectedEl = currentElements.find((el) => el.id === currentSelectedId);
        if (selectedEl && !selectedEl.locked && isPointInElement(worldPos, selectedEl, 12 / currentZoom, true)) {
          if (selectedEl.type === 'frame') {
            const childHit = [...currentElements]
              .reverse()
              .find((el) => el.id !== selectedEl.id && !el.locked && isPointInElement(worldPos, el, 12 / currentZoom, true));
            hitElement = childHit || selectedEl;
          } else {
            hitElement = selectedEl;
          }
        }
      }
      if (!hitElement) {
        hitElement = [...currentElements]
          .reverse()
          .find((el) => !el.locked && isPointInElement(worldPos, el, 12 / currentZoom, true));
      }

      if (hitElement) {
        let nextSelectedIds: string[];
        const topGroupId =
          hitElement.groupIds && hitElement.groupIds.length > 0
            ? hitElement.groupIds[hitElement.groupIds.length - 1]
            : null;
        const groupMembers = topGroupId
          ? currentElements
              .filter((el) => el.groupIds && el.groupIds.includes(topGroupId))
              .map((el) => el.id)
          : [hitElement.id];

        if (e.shiftKey) {
          const allIn = groupMembers.every((id) => currentSelectedIds.includes(id));
          if (allIn) {
            nextSelectedIds = currentSelectedIds.filter((id) => !groupMembers.includes(id));
          } else {
            nextSelectedIds = Array.from(new Set([...currentSelectedIds, ...groupMembers]));
          }
        } else if (currentSelectedIds.includes(hitElement.id)) {
          nextSelectedIds = currentSelectedIds;
        } else {
          nextSelectedIds = groupMembers;
        }

        setSelectedIds(nextSelectedIds);
        setSelectedId(nextSelectedIds[nextSelectedIds.length - 1] || null);
        if (nextSelectedIds.length > 0) {
          useStore.getState().setIsPropertiesPanelHidden(false);
        }

        // If clicked directly on a handle of an arrow/line, start adjusting handle right away
        if (nextSelectedIds.length === 1 && (hitElement.type === 'arrow' || hitElement.type === 'line')) {
          const arrowHandle = getArrowHandleAtPoint(hitElement, worldPos, currentZoom);
          if (arrowHandle) {
            arrowHandlePreviousToolRef.current = activeTool;
            activeArrowPointerIdRef.current = e.pointerId;
            setEndpointTooltip(null);
            interactionRef.current = {
              mode: 'arrow-handle',
              startClient: { x: clientX, y: clientY },
              startPan: { x: currentPanX, y: currentPanY },
              startWorld: worldPos,
              currentElementId: hitElement.id,
              arrowHandle,
              originalElement: {
                ...hitElement,
                elbowPoints:
                  hitElement.arrowType === 'elbow'
                    ? [...getElbowPoints(hitElement)]
                    : undefined,
              },
            };
            if (arrowHandle.startsWith('segment-')) {
              const segIdx = parseInt(arrowHandle.replace('segment-', ''));
              const isVert = isElbowSegmentVertical(hitElement, segIdx);
              setCursorStyle(isVert ? 'ew-resize' : 'ns-resize');
            } else {
              setCursorStyle(arrowHandle === 'mid' ? 'grabbing' : 'crosshair');
            }
            return;
          }
        }

        // If the clicked element is locked, select it but do NOT start dragging!
        if (hitElement.locked) {
          interactionRef.current = {
            mode: 'none',
            startClient: { x: clientX, y: clientY },
            startPan: { x: currentPanX, y: currentPanY },
            startWorld: worldPos,
            currentElementId: hitElement.id,
          };
          renderCanvas();
          return;
        }

        // Store starting positions for all selected elements to drag together
        const positionsMap = new Map<string, Point>();
        const targetElements = currentElements.filter((el) => nextSelectedIds.includes(el.id));
        for (const el of targetElements) {
          if (!el.locked) {
            positionsMap.set(el.id, { x: el.x, y: el.y });
          }
          // If moving a frame, all non-locked elements inside the frame must be moved together with the frame!
          if (el.type === 'frame') {
            const children = getElementsInsideFrame(el, currentElements);
            for (const child of children) {
              if (!child.locked && !positionsMap.has(child.id)) {
                positionsMap.set(child.id, { x: child.x, y: child.y });
              }
            }
          }
        }

        interactionRef.current = {
          mode: 'dragging',
          startClient: { x: clientX, y: clientY },
          startPan: { x: currentPanX, y: currentPanY },
          startWorld: worldPos,
          currentElementId: hitElement.id,
          elementStartPos: { x: hitElement.x, y: hitElement.y },
          elementsStartPositions: positionsMap,
        };
      } else {
        // Dragging empty canvas in selection mode creates marquee selection box
        if (!e.shiftKey) {
          setSelectedId(null);
          setSelectedIds([]);
        }
        marqueeBoxRef.current = {
          minX: worldPos.x,
          minY: worldPos.y,
          maxX: worldPos.x,
          maxY: worldPos.y,
        };
        interactionRef.current = {
          mode: 'selecting',
          startClient: { x: clientX, y: clientY },
          startPan: { x: currentPanX, y: currentPanY },
          startWorld: worldPos,
          currentElementId: null,
        };
        setCursorStyle('crosshair');
      }
      return;
    }

    // DRAWING NEW ELEMENT (Rectangle, Diamond, Ellipse, Line, Arrow, Freedraw)
    const newId = crypto.randomUUID();
    const seed = Math.floor(Math.random() * 2000000000) + 1;

    const state = useStore.getState();
    const isLineOrArrow = activeTool === 'arrow' || activeTool === 'line';

    let startX = worldPos.x;
    let startY = worldPos.y;
    let startBinding: PointBinding | null = null;

    if (snapToGrid && !e.altKey && activeTool !== 'freedraw') {
      startX = Math.round(startX / gridSize) * gridSize;
      startY = Math.round(startY / gridSize) * gridSize;
    }

    if (isLineOrArrow) {
      // Prioritize existing active hover snap, or find closest snap point on shape kafes
      let snap = activeSnapRef.current
        ? {
            snapPoint: {
              point: activeSnapRef.current.point,
              anchorRatio: activeSnapRef.current.anchorRatio,
            },
            targetElement: state.elements.find((el) => el.id === activeSnapRef.current?.elementId)!,
          }
        : null;

      if (!snap || !snap.targetElement) {
        const found = findClosestSnapPoint(worldPos, state.elements, 24 / currentZoom);
        if (found) {
          snap = {
            snapPoint: found.snapPoint,
            targetElement: found.targetElement,
          };
        }
      }

      if (snap && snap.targetElement) {
        startX = snap.snapPoint.point.x;
        startY = snap.snapPoint.point.y;
        startBinding = {
          elementId: snap.targetElement.id,
          anchorRatio: snap.snapPoint.anchorRatio,
        };
        activeSnapRef.current = {
          point: snap.snapPoint.point,
          elementId: snap.targetElement.id,
          anchorRatio: snap.snapPoint.anchorRatio,
        };
        setActiveSnap(activeSnapRef.current);
        setSnapTargetElementId(snap.targetElement.id);
        snapTargetElementIdRef.current = snap.targetElement.id;
      } else {
        activeSnapRef.current = null;
        setActiveSnap(null);
        setSnapTargetElementId(null);
        snapTargetElementIdRef.current = null;
      }
    }

    const isSticky = activeTool === 'sticky';
    const isFrame = activeTool === 'frame';
    const isChecklist = activeTool === 'checklist';
    const existingFramesCount = state.elements.filter((el) => el.type === 'frame').length;
    const toolPreset = state.toolPresets?.[activeTool as import('../types').PresetToolId];

    const finalStroke = isSticky
      ? 'transparent'
      : isFrame
      ? '#3b82f6'
      : isChecklist
      ? (isDark ? '#3b3b4f' : '#e2e8f0')
      : toolPreset?.strokeColor ?? strokeColor;

    const finalBg = isLineOrArrow || isFrame
      ? 'transparent'
      : isSticky
      ? (backgroundColor && backgroundColor !== 'transparent' ? backgroundColor : '#fed85d')
      : isChecklist
      ? (backgroundColor && backgroundColor !== 'transparent' ? backgroundColor : (isDark ? '#1e1e28' : '#ffffff'))
      : toolPreset?.backgroundColor ?? backgroundColor;

    const finalWidth = isFrame ? 2 : isChecklist ? 1.5 : toolPreset?.strokeWidth ?? strokeWidth;
    const finalRoughness = isFrame || isChecklist ? 0 : toolPreset?.roughness ?? roughness;
    const finalStrokeStyle = isFrame || isChecklist ? 'solid' : toolPreset?.strokeStyle ?? state.strokeStyle;
    const finalArrowType = toolPreset?.arrowType ?? state.arrowType;
    const finalArrowheadStart = toolPreset?.arrowheadStart ?? state.arrowheadStart;
    const finalArrowheadEnd = toolPreset?.arrowheadEnd ?? state.arrowheadEnd;
    const finalEdgeType = toolPreset?.edgeType ?? state.edgeType;
    const finalOpacity = toolPreset?.opacity ?? state.opacity;
    const finalFillStyle = isLineOrArrow || isFrame || isChecklist ? undefined : toolPreset?.fillStyle ?? fillStyle;

    const newElement: CanvasElement = {
      id: newId,
      type: activeTool,
      x: startX,
      y: startY,
      width: 0,
      height: 0,
      strokeColor: finalStroke,
      backgroundColor: finalBg,
      strokeWidth: finalWidth,
      roughness: finalRoughness,
      seed,
      strokeStyle: finalStrokeStyle,
      arrowType: finalArrowType,
      arrowheadStart: finalArrowheadStart,
      arrowheadEnd: finalArrowheadEnd,
      edgeType: finalEdgeType,
      opacity: finalOpacity,
      fillStyle: finalFillStyle,
      fontSize: isSticky ? 18 : toolPreset?.fontSize ?? fontSize,
      points: activeTool === 'freedraw' ? [{ x: 0, y: 0 }] : undefined,
      startBinding,
      dateText: isSticky ? getFormattedDateText() : undefined,
      frameTitle: isFrame ? `Frame ${existingFramesCount + 1}` : undefined,
      checklistTitle: isChecklist ? 'Yapılacaklar' : undefined,
      checklistStyle: isChecklist ? 'checkbox' : undefined,
      checklistItems: isChecklist ? DEFAULT_CHECKLIST_ITEMS : undefined,
      text: isChecklist ? 'Yapılacaklar' : undefined,
    };

    useStore.getState().addElement(newElement);

    interactionRef.current = {
      mode: 'drawing',
      startClient: { x: clientX, y: clientY },
      startPan: { x: currentPanX, y: currentPanY },
      startWorld: { x: startX, y: startY },
      currentElementId: newId,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    lastPointerPosRef.current = { x: clientX, y: clientY };
    updateEraserCursor(clientX, clientY);

    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;
    const interaction = interactionRef.current;

    // Broadcast live cursor to room collaborators
    if (useStore.getState().activeRoomId) {
      const worldX = (clientX - currentPanX) / currentZoom;
      const worldY = (clientY - currentPanY) / currentZoom;
      collaborationManager.broadcastCursor(
        worldX,
        worldY,
        activeTool,
        useStore.getState().selectedIds
      );
    }

    // Track hover position for text tool preview
    if (activeTool === 'text' && !inlineText) {
      setHoverPointerPos({ x: clientX, y: clientY });
    } else if (hoverPointerPos) {
      setHoverPointerPos(null);
    }

    // PANNING
    if (interaction.mode === 'panning') {
      const isRightReleased = panningButtonRef.current === 2 && (e.buttons & 2) === 0;
      const isMiddleReleased = panningButtonRef.current === 1 && (e.buttons & 4) === 0;
      const isLeftReleased = panningButtonRef.current === 0 && (e.buttons & 1) === 0;
      const isAllReleased = e.buttons === 0 && !isSpacePressed && activeTool !== 'hand';

      if (isRightReleased || isMiddleReleased || isLeftReleased || isAllReleased) {
        endPanning();
        return;
      }

      const dx = clientX - interaction.startClient.x;
      const dy = clientY - interaction.startClient.y;
      if (panningButtonRef.current === 2 && dx * dx + dy * dy > 16) {
        rightClickDidPanRef.current = true;
        if (!useStore.getState().isPropertiesPanelHidden) {
          useStore.getState().setIsPropertiesPanelHidden(true);
        }
      }
      setPan(interaction.startPan.x + dx, interaction.startPan.y + dy);
      return;
    }

    const worldPos = screenToWorld(
      clientX,
      clientY,
      currentPanX,
      currentPanY,
      currentZoom
    );

    // ERASING (drag over multiple elements with trail animation & pending deletion highlight)
    if (interaction.mode === 'erasing' || (activeTool === 'eraser' && e.buttons === 1)) {
      const now = performance.now();
      if (!eraserTrailRef.current) {
        eraserTrailRef.current = { points: [{ x: worldPos.x, y: worldPos.y, time: now }] };
      }
      const trail = eraserTrailRef.current;
      const lastPt = trail.points[trail.points.length - 1];

      if (!lastPt) {
        trail.points.push({ x: worldPos.x, y: worldPos.y, time: now });
        const currentElements = useStore.getState().elements;
        let newHit = false;
        for (let j = currentElements.length - 1; j >= 0; j--) {
          const el = currentElements[j];
          if (!erasingElementIdsRef.current.has(el.id)) {
            if (isPointInElement(worldPos, el, 6 / currentZoom)) {
              erasingElementIdsRef.current.add(el.id);
              newHit = true;
            }
          }
        }
        if (newHit) {
          requestCanvasRender();
        }
        startTrailLoop();
        return;
      }

      const dist = Math.hypot(worldPos.x - lastPt.x, worldPos.y - lastPt.y);

      if (dist >= 2 / currentZoom) {
        const currentElements = useStore.getState().elements;
        const testStep = 6 / currentZoom;
        const numSteps = Math.max(1, Math.ceil(dist / testStep));
        let newHit = false;

        for (let i = 1; i <= numSteps; i++) {
          const t = i / numSteps;
          const interp = {
            x: lastPt.x + (worldPos.x - lastPt.x) * t,
            y: lastPt.y + (worldPos.y - lastPt.y) * t,
          };
          for (let j = currentElements.length - 1; j >= 0; j--) {
            const el = currentElements[j];
            if (!erasingElementIdsRef.current.has(el.id)) {
              if (isPointInElement(interp, el, 6 / currentZoom)) {
                erasingElementIdsRef.current.add(el.id);
                newHit = true;
              }
            }
          }
        }

        trail.points.push({ x: worldPos.x, y: worldPos.y, time: now });
        if (newHit) {
          requestCanvasRender();
        }
        startTrailLoop();
      }
      return;
    }

    // SLIDING ARROW TEXT ALONG THE SPLINE / PATH
    if (
      interaction.mode === 'sliding-arrow-text' &&
      interaction.currentElementId
    ) {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (
        targetElement &&
        (targetElement.type === 'arrow' || targetElement.type === 'line')
      ) {
        const newRatio = projectPointOntoArrow(targetElement, worldPos.x, worldPos.y);
        const updated = currentElements.map((el) =>
          el.id === targetElement.id ? { ...el, textPositionRatio: newRatio } : el
        );
        useStore.getState().setElements(updated);
        setCursorStyle('grabbing');
      }
      return;
    }

    // ADJUSTING ARROW CURVATURE, ENDPOINTS, OR ELBOW SEGMENTS
    if (
      interaction.mode === 'arrow-handle' &&
      interaction.currentElementId &&
      interaction.arrowHandle
    ) {
      // Releasing right-click hold (or left-click drag) exits arrow adjustment immediately
      if (isRightClickAdjustingArrowRef.current && (e.buttons & 2) === 0) {
        endArrowHandleAdjustment();
        return;
      }
      if (!isRightClickAdjustingArrowRef.current && (e.buttons & 1) === 0 && e.buttons === 0) {
        endArrowHandleAdjustment();
        return;
      }

      const dx = clientX - interaction.startClient.x;
      const dy = clientY - interaction.startClient.y;
      if (Math.hypot(dx, dy) < 4) {
        return;
      }

      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (!targetElement) return;

      // 1. Dragging an orthogonal segment handle of an elbow arrow
      if (interaction.arrowHandle.startsWith('segment-')) {
        const segIdx = parseInt(interaction.arrowHandle.replace('segment-', ''));
        const origEl = interaction.originalElement || targetElement;
        const updatedEl = updateElbowSegment(origEl, segIdx, worldPos);
        const updated = currentElements.map((el) =>
          el.id === targetElement.id ? updatedEl : el
        );
        setElements(updated);
        return;
      }

      // Check snap for start and end handles
      let effectivePos = worldPos;
      if (interaction.arrowHandle === 'start' || interaction.arrowHandle === 'end') {
        const snap = findClosestSnapPoint(
          worldPos,
          currentElements,
          24 / currentZoom,
          targetElement.id
        );
        const nearbyEl = snap
          ? snap.targetElement
          : findNearbySnapElement(worldPos, currentElements, 32 / currentZoom, targetElement.id);

        if (nearbyEl) {
          setSnapTargetElementId(nearbyEl.id);
          snapTargetElementIdRef.current = nearbyEl.id;
        } else {
          setSnapTargetElementId(null);
          snapTargetElementIdRef.current = null;
        }

        if (snap) {
          effectivePos = snap.snapPoint.point;
          activeSnapRef.current = {
            point: snap.snapPoint.point,
            elementId: snap.targetElement.id,
            anchorRatio: snap.snapPoint.anchorRatio,
          };
          setActiveSnap(activeSnapRef.current);
          activeGridSnapRef.current = null;
        } else {
          activeSnapRef.current = null;
          setActiveSnap(null);
          if (snapToGrid && !e.altKey) {
            effectivePos = {
              x: Math.round(worldPos.x / gridSize) * gridSize,
              y: Math.round(worldPos.y / gridSize) * gridSize,
            };
            activeGridSnapRef.current = effectivePos;
          } else {
            activeGridSnapRef.current = null;
          }
        }
      } else {
        if (snapTargetElementIdRef.current) {
          setSnapTargetElementId(null);
          snapTargetElementIdRef.current = null;
        }
        if (activeSnapRef.current) {
          activeSnapRef.current = null;
          setActiveSnap(null);
        }
      }

      // 2. Dragging start or end of an elbow arrow
      if (targetElement.arrowType === 'elbow') {
        const origEl = interaction.originalElement || targetElement;

        if (interaction.arrowHandle === 'start') {
          const origEndWorldX = origEl.x + origEl.width;
          const origEndWorldY = origEl.y + origEl.height;
          const newX = effectivePos.x;
          const newY = effectivePos.y;
          const newWidth = origEndWorldX - newX;
          const newHeight = origEndWorldY - newY;

          const newPts = getElbowPoints(
            {
              ...targetElement,
              x: newX,
              y: newY,
              width: newWidth,
              height: newHeight,
              elbowPoints: undefined,
            },
            currentElements
          );

          const updated = currentElements.map((el) =>
            el.id === targetElement.id
              ? {
                  ...el,
                  x: newX,
                  y: newY,
                  width: newWidth,
                  height: newHeight,
                  elbowPoints: newPts,
                }
              : el
          );
          setElements(updated);
          return;
        } else if (interaction.arrowHandle === 'end') {
          const newWidth = effectivePos.x - targetElement.x;
          const newHeight = effectivePos.y - targetElement.y;

          const newPts = getElbowPoints(
            {
              ...targetElement,
              width: newWidth,
              height: newHeight,
              elbowPoints: undefined,
            },
            currentElements
          );

          const updated = currentElements.map((el) =>
            el.id === targetElement.id
              ? {
                  ...el,
                  width: newWidth,
                  height: newHeight,
                  elbowPoints: newPts,
                }
              : el
          );
          setElements(updated);
          return;
        }
      }

      // 3. Straight or curved arrow adjustments
      if (interaction.arrowHandle === 'mid') {
        // Dragging the curvature point:
        // Position relative to targetElement.x, targetElement.y
        const relX = worldPos.x - targetElement.x;
        const relY = worldPos.y - targetElement.y;

        const updated = currentElements.map((el) =>
          el.id === targetElement.id
            ? {
                ...el,
                arrowType: 'round' as const,
                midPoint: { x: relX, y: relY },
              }
            : el
        );
        setElements(updated);
        return;
      } else if (interaction.arrowHandle === 'start') {
        // Dragging start point:
        const origEndWorldX = targetElement.x + targetElement.width;
        const origEndWorldY = targetElement.y + targetElement.height;
        const origMidWorld = targetElement.midPoint
          ? {
              x: targetElement.x + targetElement.midPoint.x,
              y: targetElement.y + targetElement.midPoint.y,
            }
          : null;

        const newX = effectivePos.x;
        const newY = effectivePos.y;
        const newWidth = origEndWorldX - newX;
        const newHeight = origEndWorldY - newY;

        let newMidPoint = targetElement.midPoint;
        if (origMidWorld) {
          newMidPoint = {
            x: origMidWorld.x - newX,
            y: origMidWorld.y - newY,
          };
        }

        const updated = currentElements.map((el) =>
          el.id === targetElement.id
            ? {
                ...el,
                x: newX,
                y: newY,
                width: newWidth,
                height: newHeight,
                midPoint: newMidPoint,
              }
            : el
        );
        setElements(updated);
        return;
      } else if (interaction.arrowHandle === 'end') {
        // Dragging end point:
        const newWidth = effectivePos.x - targetElement.x;
        const newHeight = effectivePos.y - targetElement.y;

        const updated = currentElements.map((el) =>
          el.id === targetElement.id
            ? {
                ...el,
                width: newWidth,
                height: newHeight,
              }
            : el
        );
        setElements(updated);
        return;
      }
    }

    // RESIZING SELECTED ELEMENT
    if (
      interaction.mode === 'resizing' &&
      interaction.currentElementId &&
      interaction.originalElement &&
      interaction.resizeHandle
    ) {
      const orig = interaction.originalElement;
      if (orig.locked) return;
      const handle = interaction.resizeHandle;
      const currentElements = useStore.getState().elements;

      let resizeWorldPos = worldPos;
      if (snapToGrid && !e.altKey && orig.type !== 'image') {
        resizeWorldPos = {
          x: Math.round(worldPos.x / gridSize) * gridSize,
          y: Math.round(worldPos.y / gridSize) * gridSize,
        };
        activeGridSnapRef.current = resizeWorldPos;
      } else {
        activeGridSnapRef.current = null;
      }

      if (smartGuides && !e.altKey && orig.type !== 'image') {
        let anchorX = orig.x;
        let anchorY = orig.y;
        if (handle === 'nw') {
          anchorX = orig.x + orig.width;
          anchorY = orig.y + orig.height;
        } else if (handle === 'ne') {
          anchorX = orig.x;
          anchorY = orig.y + orig.height;
        } else if (handle === 'sw') {
          anchorX = orig.x + orig.width;
          anchorY = orig.y;
        }

        const resizeSnap = calculateDrawingSmartSnap(
          { x: anchorX, y: anchorY },
          resizeWorldPos,
          currentElements,
          currentZoom,
          orig.id
        );
        if (resizeSnap.guides.length > 0) {
          resizeWorldPos = resizeSnap.snappedPos;
          activeSmartGuidesRef.current = resizeSnap.guides;
          activeGridSnapRef.current = null;
        } else {
          activeSmartGuidesRef.current = [];
        }
      } else {
        activeSmartGuidesRef.current = [];
      }

      let newX = orig.x;
      let newY = orig.y;
      let newWidth = orig.width;
      let newHeight = orig.height;

      if (orig.type === 'image') {
        const resized = calculateImageProportionalResize(orig, handle, worldPos);
        newX = resized.x;
        newY = resized.y;
        newWidth = resized.width;
        newHeight = resized.height;
      } else if (orig.type === 'text') {
        const minTextW = 80;
        if (handle === 'e' || handle === 'se' || handle === 'ne') {
          newWidth = Math.max(minTextW, resizeWorldPos.x - orig.x);
          newX = orig.x;
          newY = orig.y;
        } else if (handle === 'w' || handle === 'sw' || handle === 'nw') {
          const rightEdge = orig.x + orig.width;
          newWidth = Math.max(minTextW, rightEdge - resizeWorldPos.x);
          newX = rightEdge - newWidth;
          newY = orig.y;
        }

        const fontCss = getFontFamilyString(orig.fontFamily);
        const dims = calculateSmartTextDimensions(
          orig.text || '',
          orig.fontSize || 22,
          fontCss,
          newWidth,
          false
        );
        newWidth = dims.width;
        newHeight = dims.height;

        const resizedEl: CanvasElement = {
          ...orig,
          x: newX,
          y: newY,
          width: newWidth,
          height: newHeight,
          autoWidth: false,
        };
        const updatedMap = new Map<string, CanvasElement>();
        updatedMap.set(resizedEl.id, resizedEl);
        const updated = updateBoundArrows(currentElements, updatedMap);
        setElements(updated);
        renderCanvas();
        return;
      } else {
        const isShape234 =
          orig.type === 'rectangle' ||
          orig.type === 'diamond' ||
          orig.type === 'ellipse' ||
          orig.type === 'sticky' ||
          orig.type === 'frame';

        if (handle === 'e') {
          newWidth = Math.max(10, resizeWorldPos.x - orig.x);
        } else if (handle === 'w') {
          const rightEdge = orig.x + orig.width;
          newWidth = Math.max(10, rightEdge - resizeWorldPos.x);
          newX = rightEdge - newWidth;
        } else if (handle === 'se') {
          newWidth = resizeWorldPos.x - orig.x;
          newHeight = resizeWorldPos.y - orig.y;
          if (e.shiftKey && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side * (newWidth >= 0 ? 1 : -1);
            newHeight = side * (newHeight >= 0 ? 1 : -1);
          }
        } else if (handle === 'sw') {
          const rightEdge = orig.x + orig.width;
          newWidth = rightEdge - resizeWorldPos.x;
          newHeight = resizeWorldPos.y - orig.y;
          if (e.shiftKey && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side;
            newHeight = side * (newHeight >= 0 ? 1 : -1);
          }
          newX = rightEdge - newWidth;
        } else if (handle === 'ne') {
          const bottomEdge = orig.y + orig.height;
          newWidth = resizeWorldPos.x - orig.x;
          newHeight = bottomEdge - resizeWorldPos.y;
          if (e.shiftKey && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side * (newWidth >= 0 ? 1 : -1);
            newHeight = side;
          }
          newY = bottomEdge - newHeight;
        } else if (handle === 'nw') {
          const rightEdge = orig.x + orig.width;
          const bottomEdge = orig.y + orig.height;
          newWidth = rightEdge - resizeWorldPos.x;
          newHeight = bottomEdge - resizeWorldPos.y;
          if (e.shiftKey && isShape234) {
            const side = Math.max(Math.abs(newWidth), Math.abs(newHeight));
            newWidth = side;
            newHeight = side;
          }
          newX = rightEdge - newWidth;
          newY = bottomEdge - newHeight;
        }
      }

      const resizedEl = { ...orig, x: newX, y: newY, width: newWidth, height: newHeight };
      const updatedMap = new Map<string, CanvasElement>();
      updatedMap.set(resizedEl.id, resizedEl);
      const updated = updateBoundArrows(currentElements, updatedMap);
      setElements(updated);
      renderCanvas();
      return;
    }

    // GROUP RESIZING (Scaling grouped elements as a single unit)
    if (
      interaction.mode === 'group-resizing' &&
      interaction.originalElements &&
      interaction.originalGroupBoundingBox &&
      interaction.resizeHandle
    ) {
      const origBox = interaction.originalGroupBoundingBox;
      const handle = interaction.resizeHandle;
      const origElements = interaction.originalElements;
      const currentElements = useStore.getState().elements;

      const origW = Math.max(1, origBox.width);
      const origH = Math.max(1, origBox.height);

      let groupResizePos = worldPos;
      if (snapToGrid && !e.altKey) {
        groupResizePos = {
          x: Math.round(worldPos.x / gridSize) * gridSize,
          y: Math.round(worldPos.y / gridSize) * gridSize,
        };
        activeGridSnapRef.current = groupResizePos;
      } else {
        activeGridSnapRef.current = null;
      }

      if (smartGuides && !e.altKey) {
        let anchorX = origBox.minX;
        let anchorY = origBox.minY;
        if (handle === 'nw') {
          anchorX = origBox.maxX;
          anchorY = origBox.maxY;
        } else if (handle === 'ne') {
          anchorX = origBox.minX;
          anchorY = origBox.maxY;
        } else if (handle === 'sw') {
          anchorX = origBox.maxX;
          anchorY = origBox.minY;
        }

        const selectedSet = new Set(selectedIds);
        const resizeSnap = calculateDrawingSmartSnap(
          { x: anchorX, y: anchorY },
          groupResizePos,
          currentElements.filter((el) => !selectedSet.has(el.id)),
          currentZoom
        );
        if (resizeSnap.guides.length > 0) {
          groupResizePos = resizeSnap.snappedPos;
          activeSmartGuidesRef.current = resizeSnap.guides;
          activeGridSnapRef.current = null;
        } else {
          activeSmartGuidesRef.current = [];
        }
      } else {
        activeSmartGuidesRef.current = [];
      }

      let rawW = origW;
      let rawH = origH;

      if (handle === 'se') {
        rawW = groupResizePos.x - origBox.minX;
        rawH = groupResizePos.y - origBox.minY;
      } else if (handle === 'sw') {
        rawW = origBox.maxX - groupResizePos.x;
        rawH = groupResizePos.y - origBox.minY;
      } else if (handle === 'ne') {
        rawW = groupResizePos.x - origBox.minX;
        rawH = origBox.maxY - groupResizePos.y;
      } else if (handle === 'nw') {
        rawW = origBox.maxX - groupResizePos.x;
        rawH = origBox.maxY - groupResizePos.y;
      }

      let newWidth: number;
      let newHeight: number;
      let scaleX: number;
      let scaleY: number;

      if (e.shiftKey) {
        // Proportional (uniform) scaling preserving group aspect ratio
        const rawScaleX = rawW / origW;
        const rawScaleY = rawH / origH;
        const deltaX = Math.abs(rawW - origW);
        const deltaY = Math.abs(rawH - origH);

        const minDim = 10;
        const minScale = Math.max(minDim / origW, minDim / origH);
        const uniformScale = Math.max(minScale, deltaX >= deltaY ? rawScaleX : rawScaleY);

        scaleX = uniformScale;
        scaleY = uniformScale;
        newWidth = Math.max(minDim, origW * uniformScale);
        newHeight = Math.max(minDim, origH * uniformScale);
      } else {
        // Free scaling in X and Y
        newWidth = Math.max(10, rawW);
        newHeight = Math.max(10, rawH);
        scaleX = newWidth / origW;
        scaleY = newHeight / origH;
      }

      let newMinX = origBox.minX;
      let newMinY = origBox.minY;

      if (e.altKey) {
        // Scaling from center
        const centerX = origBox.minX + origW / 2;
        const centerY = origBox.minY + origH / 2;
        newMinX = centerX - newWidth / 2;
        newMinY = centerY - newHeight / 2;
      } else {
        // Scaling relative to anchored opposite corner
        if (handle === 'se') {
          newMinX = origBox.minX;
          newMinY = origBox.minY;
        } else if (handle === 'sw') {
          newMinX = origBox.maxX - newWidth;
          newMinY = origBox.minY;
        } else if (handle === 'ne') {
          newMinX = origBox.minX;
          newMinY = origBox.maxY - newHeight;
        } else if (handle === 'nw') {
          newMinX = origBox.maxX - newWidth;
          newMinY = origBox.maxY - newHeight;
        }
      }

      const updatedMap = new Map<string, CanvasElement>();

      for (const origEl of origElements) {
        if (origEl.locked) continue;
        const relX = (origEl.x - origBox.minX) / Math.max(1, origBox.width);
        const relY = (origEl.y - origBox.minY) / Math.max(1, origBox.height);
        const targetX = newMinX + relX * newWidth;
        const targetY = newMinY + relY * newHeight;
        const targetWidth = origEl.width * scaleX;
        const targetHeight = origEl.height * scaleY;

        let scaledEl: CanvasElement = {
          ...origEl,
          x: targetX,
          y: targetY,
          width: targetWidth,
          height: targetHeight,
        };

        if (origEl.points && origEl.points.length > 0) {
          scaledEl.points = origEl.points.map((pt) => ({
            x: pt.x * scaleX,
            y: pt.y * scaleY,
          }));
        }

        if (origEl.fontSize) {
          scaledEl.fontSize = Math.max(
            8,
            Math.round(origEl.fontSize * Math.min(scaleX, scaleY))
          );
        }

        if (origEl.midPoint) {
          scaledEl.midPoint = {
            x: origEl.midPoint.x * scaleX,
            y: origEl.midPoint.y * scaleY,
          };
        }

        if (origEl.elbowPoints) {
          scaledEl.elbowPoints = origEl.elbowPoints.map((pt) => ({
            x: pt.x * scaleX,
            y: pt.y * scaleY,
          }));
        }

        updatedMap.set(scaledEl.id, scaledEl);
      }

      const updated = currentElements.map((el) => updatedMap.get(el.id) || el);
      setElements(updated);
      return;
    }

    // ROTATING SINGLE ELEMENT
    if (
      interaction.mode === 'rotating' &&
      interaction.originalElement &&
      interaction.groupCenter &&
      interaction.startAngle !== undefined
    ) {
      const center = interaction.groupCenter;
      const currentAngle = Math.atan2(worldPos.y - center.y, worldPos.x - center.x);
      let deltaAngle = currentAngle - interaction.startAngle;

      if (e.shiftKey) {
        const snapInterval = Math.PI / 12; // 15 deg
        deltaAngle = Math.round(deltaAngle / snapInterval) * snapInterval;
      }

      const origEl = interaction.originalElement;
      const nextAngle = ((origEl.angle || 0) + deltaAngle) % (2 * Math.PI);
      const currentElements = useStore.getState().elements;
      const updated = currentElements.map((el) =>
        el.id === origEl.id ? { ...el, angle: nextAngle } : el
      );
      setElements(updated);
      return;
    }

    // GROUP ROTATING
    if (
      interaction.mode === 'group-rotating' &&
      interaction.originalElements &&
      interaction.groupCenter &&
      interaction.startAngle !== undefined
    ) {
      const center = interaction.groupCenter;
      const currentAngle = Math.atan2(worldPos.y - center.y, worldPos.x - center.x);
      let deltaAngle = currentAngle - interaction.startAngle;

      if (e.shiftKey) {
        const snapInterval = Math.PI / 12; // 15 deg
        deltaAngle = Math.round(deltaAngle / snapInterval) * snapInterval;
      }

      const origElements = interaction.originalElements;
      const currentElements = useStore.getState().elements;
      const updatedMap = new Map<string, CanvasElement>();

      for (const origEl of origElements) {
        if (origEl.locked) continue;
        if (origEl.type === 'arrow' || origEl.type === 'line') {
          const p1 = rotatePoint({ x: origEl.x, y: origEl.y }, center, deltaAngle);
          const p2 = rotatePoint(
            { x: origEl.x + origEl.width, y: origEl.y + origEl.height },
            center,
            deltaAngle
          );
          let rotatedMidPoint = origEl.midPoint;
          if (origEl.midPoint) {
            const worldMid = {
              x: origEl.x + origEl.width / 2 + origEl.midPoint.x,
              y: origEl.y + origEl.height / 2 + origEl.midPoint.y,
            };
            const rotWorldMid = rotatePoint(worldMid, center, deltaAngle);
            const newMidCenterX = (p1.x + p2.x) / 2;
            const newMidCenterY = (p1.y + p2.y) / 2;
            rotatedMidPoint = {
              x: rotWorldMid.x - newMidCenterX,
              y: rotWorldMid.y - newMidCenterY,
            };
          }
          const rotatedEl: CanvasElement = {
            ...origEl,
            x: p1.x,
            y: p1.y,
            width: p2.x - p1.x,
            height: p2.y - p1.y,
            midPoint: rotatedMidPoint,
          };
          updatedMap.set(rotatedEl.id, rotatedEl);
        } else {
          const elCenter = {
            x: origEl.x + origEl.width / 2,
            y: origEl.y + origEl.height / 2,
          };
          const newElCenter = rotatePoint(elCenter, center, deltaAngle);
          const rotatedEl: CanvasElement = {
            ...origEl,
            x: newElCenter.x - origEl.width / 2,
            y: newElCenter.y - origEl.height / 2,
            angle: ((origEl.angle || 0) + deltaAngle) % (2 * Math.PI),
          };
          updatedMap.set(rotatedEl.id, rotatedEl);
        }
      }

      const updated = currentElements.map((el) => updatedMap.get(el.id) || el);
      setElements(updated);
      return;
    }

    // MARQUEE BOX SELECTION
    if (interaction.mode === 'selecting') {
      const minX = Math.min(interaction.startWorld.x, worldPos.x);
      const minY = Math.min(interaction.startWorld.y, worldPos.y);
      const maxX = Math.max(interaction.startWorld.x, worldPos.x);
      const maxY = Math.max(interaction.startWorld.y, worldPos.y);
      marqueeBoxRef.current = { minX, minY, maxX, maxY };

      const currentElements = useStore.getState().elements;
      const matched = currentElements.filter((el) =>
        doesElementIntersectBox(el, { minX, minY, maxX, maxY })
      );
      const matchedIds = matched.map((el) => el.id);

      useStore.getState().setSelectedIds(matchedIds);
      requestCanvasRender();
      return;
    }

    // DRAGGING SELECTED ELEMENT(S)
    if (interaction.mode === 'dragging') {
      const dx = worldPos.x - interaction.startWorld.x;
      const dy = worldPos.y - interaction.startWorld.y;
      const currentElements = useStore.getState().elements;

      let effectiveDx = dx;
      let effectiveDy = dy;

      if (snapToGrid && !e.altKey) {
        if (interaction.elementsStartPositions && interaction.elementsStartPositions.size > 0) {
          const firstPos = interaction.elementsStartPositions.values().next().value;
          if (firstPos) {
            const snappedX = Math.round((firstPos.x + dx) / gridSize) * gridSize;
            const snappedY = Math.round((firstPos.y + dy) / gridSize) * gridSize;
            effectiveDx = snappedX - firstPos.x;
            effectiveDy = snappedY - firstPos.y;
            activeGridSnapRef.current = { x: snappedX, y: snappedY };
          }
        } else if (interaction.elementStartPos) {
          const snappedX = Math.round((interaction.elementStartPos.x + dx) / gridSize) * gridSize;
          const snappedY = Math.round((interaction.elementStartPos.y + dy) / gridSize) * gridSize;
          effectiveDx = snappedX - interaction.elementStartPos.x;
          effectiveDy = snappedY - interaction.elementStartPos.y;
          activeGridSnapRef.current = { x: snappedX, y: snappedY };
        }
      } else {
        activeGridSnapRef.current = null;
      }

      // Smart Guides (Element-to-element snapping and alignment lines)
      if (smartGuides && !e.altKey) {
        const movingBoxes: BoundingBox[] = [];
        const movingIds = new Set<string>();

        if (interaction.elementsStartPositions && interaction.elementsStartPositions.size > 0) {
          interaction.elementsStartPositions.forEach((sPos, id) => {
            movingIds.add(id);
            const el = currentElements.find((e) => e.id === id);
            if (el) {
              movingBoxes.push(getElementBoundingBox({ ...el, x: sPos.x, y: sPos.y }));
            }
          });
        } else if (interaction.currentElementId && interaction.elementStartPos) {
          movingIds.add(interaction.currentElementId);
          const el = currentElements.find((e) => e.id === interaction.currentElementId);
          if (el) {
            movingBoxes.push(
              getElementBoundingBox({
                ...el,
                x: interaction.elementStartPos.x,
                y: interaction.elementStartPos.y,
              })
            );
          }
        }

        if (movingBoxes.length > 0) {
          const smartSnap = calculateMovingSmartSnap(
            movingBoxes,
            effectiveDx,
            effectiveDy,
            currentElements,
            currentZoom,
            movingIds
          );
          if (smartSnap.guides.length > 0) {
            effectiveDx = smartSnap.effectiveDx;
            effectiveDy = smartSnap.effectiveDy;
            activeSmartGuidesRef.current = smartSnap.guides;
            activeGridSnapRef.current = null;
          } else {
            activeSmartGuidesRef.current = [];
          }
        } else {
          activeSmartGuidesRef.current = [];
        }
      } else {
        activeSmartGuidesRef.current = [];
      }

      if (interaction.elementsStartPositions && interaction.elementsStartPositions.size > 0) {
        const updatedMap = new Map<string, CanvasElement>();
        const movedElements = currentElements.map((el) => {
          const sPos = interaction.elementsStartPositions?.get(el.id);
          if (sPos && !el.locked) {
            const movedEl: CanvasElement = {
              ...el,
              x: sPos.x + effectiveDx,
              y: sPos.y + effectiveDy,
              startBinding:
                el.type === 'arrow' || el.type === 'line' ? null : el.startBinding,
              endBinding:
                el.type === 'arrow' || el.type === 'line' ? null : el.endBinding,
            };
            updatedMap.set(movedEl.id, movedEl);
            return movedEl;
          }
          return el;
        });

        const updated = updateBoundArrows(movedElements, updatedMap);
        setElements(updated);
        return;
      }

      const startPos = interaction.elementStartPos;
      if (startPos && interaction.currentElementId) {
        const nextX = startPos.x + effectiveDx;
        const nextY = startPos.y + effectiveDy;
        const targetElement = currentElements.find(
          (el) => el.id === interaction.currentElementId
        );

        if (targetElement && !targetElement.locked) {
          const movedEl: CanvasElement = {
            ...targetElement,
            x: nextX,
            y: nextY,
            startBinding:
              targetElement.type === 'arrow' || targetElement.type === 'line'
                ? null
                : targetElement.startBinding,
            endBinding:
              targetElement.type === 'arrow' || targetElement.type === 'line'
                ? null
                : targetElement.endBinding,
          };
          const updatedMap = new Map<string, CanvasElement>();
          updatedMap.set(movedEl.id, movedEl);
          const updated = updateBoundArrows(currentElements, updatedMap);
          setElements(updated);
        }
      }
      return;
    }

    // DRAWING ELEMENT
    if (interaction.mode === 'drawing' && interaction.currentElementId) {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (!targetElement) return;

      if (targetElement.type === 'freedraw') {
        const relativeX = worldPos.x - targetElement.x;
        const relativeY = worldPos.y - targetElement.y;
        const currentPoints = targetElement.points || [];

        const lastPt = currentPoints[currentPoints.length - 1];
        if (
          !lastPt ||
          Math.hypot(relativeX - lastPt.x, relativeY - lastPt.y) > 2 / currentZoom
        ) {
          const nextPoints = [...currentPoints, { x: relativeX, y: relativeY }];
          const updated = currentElements.map((el) =>
            el.id === targetElement.id ? { ...el, points: nextPoints } : el
          );
          setElements(updated);
        }
      } else {
        let endX = worldPos.x;
        let endY = worldPos.y;

        if (targetElement.type === 'arrow' || targetElement.type === 'line') {
          const snap = findClosestSnapPoint(
            worldPos,
            currentElements,
            24 / currentZoom,
            targetElement.id
          );
          const nearbyEl = snap
            ? snap.targetElement
            : findNearbySnapElement(worldPos, currentElements, 32 / currentZoom, targetElement.id);

          if (nearbyEl) {
            setSnapTargetElementId(nearbyEl.id);
            snapTargetElementIdRef.current = nearbyEl.id;
          } else {
            setSnapTargetElementId(null);
            snapTargetElementIdRef.current = null;
          }

          if (snap) {
            endX = snap.snapPoint.point.x;
            endY = snap.snapPoint.point.y;
            activeSnapRef.current = {
              point: snap.snapPoint.point,
              elementId: snap.targetElement.id,
              anchorRatio: snap.snapPoint.anchorRatio,
            };
            setActiveSnap(activeSnapRef.current);
          } else {
            activeSnapRef.current = null;
            setActiveSnap(null);
          }
        }

        if (snapToGrid && !e.altKey) {
          if (!activeSnapRef.current) {
            endX = Math.round(endX / gridSize) * gridSize;
            endY = Math.round(endY / gridSize) * gridSize;
            activeGridSnapRef.current = { x: endX, y: endY };
          } else {
            activeGridSnapRef.current = null;
          }
        } else {
          activeGridSnapRef.current = null;
        }

        // Smart Guides (Snap-to-elements alignment when drawing shapes)
        if (smartGuides && !e.altKey && !activeSnapRef.current) {
          const drawSnap = calculateDrawingSmartSnap(
            { x: targetElement.x, y: targetElement.y },
            { x: endX, y: endY },
            currentElements,
            currentZoom,
            targetElement.id
          );
          if (drawSnap.guides.length > 0) {
            endX = drawSnap.snappedPos.x;
            endY = drawSnap.snappedPos.y;
            activeSmartGuidesRef.current = drawSnap.guides;
            activeGridSnapRef.current = null;
          } else {
            activeSmartGuidesRef.current = [];
          }
        } else {
          activeSmartGuidesRef.current = [];
        }

        let width = endX - targetElement.x;
        let height = endY - targetElement.y;

        // Shift key constraint:
        // Operations 2 (Rectangle), 3 (Diamond), 4 (Ellipse) grow with the exact same scale (1:1 ratio)
        if (
          e.shiftKey &&
          (targetElement.type === 'rectangle' ||
            targetElement.type === 'diamond' ||
            targetElement.type === 'ellipse' ||
            targetElement.type === 'sticky' ||
            targetElement.type === 'frame')
        ) {
          const maxSide = Math.max(Math.abs(width), Math.abs(height));
          const signX = width >= 0 ? 1 : -1;
          const signY = height >= 0 ? 1 : -1;
          width = maxSide * signX;
          height = maxSide * signY;
        } else if (
          e.shiftKey &&
          (targetElement.type === 'line' || targetElement.type === 'arrow')
        ) {
          const angle = Math.atan2(height, width);
          const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
          const length = Math.hypot(width, height);
          width = length * Math.cos(snapAngle);
          height = length * Math.sin(snapAngle);
        }

        let elbowPoints: Point[] | undefined = targetElement.elbowPoints;
        if (
          (targetElement.type === 'arrow' || targetElement.type === 'line') &&
          targetElement.arrowType === 'elbow'
        ) {
          elbowPoints = getElbowPoints(
            {
              ...targetElement,
              width,
              height,
              elbowPoints: undefined,
            },
            currentElements
          );
        }

        const updated = currentElements.map((el) =>
          el.id === targetElement.id
            ? { ...el, width, height, elbowPoints }
            : el
        );
        setElements(updated);
      }
      return;
    }

    // Hover feedback in selection mode OR in arrow/line mode
    const isArrowHoverTool =
      activeTool === 'selection' || activeTool === 'arrow' || activeTool === 'line';
    if (isArrowHoverTool && !isSpacePressed) {
      const currentElements = useStore.getState().elements;
      const currentSelectedId = useStore.getState().selectedId;

      // Check if hovering over any arrow handle (curvature circle, endpoints, elbow segments)
      const arrowHandleHover = findArrowHandleUnderPoint(
        currentElements,
        worldPos,
        currentZoom,
        currentSelectedId
      );
      const prevHover = hoveredArrowHandleRef.current;

      if (arrowHandleHover) {
        const { element: hitArrowWithHandle, handle: h } = arrowHandleHover;
        if (!prevHover || prevHover.elementId !== hitArrowWithHandle.id || prevHover.handle !== h) {
          hoveredArrowHandleRef.current = { elementId: hitArrowWithHandle.id, handle: h };
          renderCanvas();
        }

        if (h.startsWith('segment-')) {
          const segIdx = parseInt(h.replace('segment-', ''));
          const isVert = isElbowSegmentVertical(hitArrowWithHandle, segIdx);
          setCursorStyle(isVert ? 'ew-resize' : 'ns-resize');
          const pts = getElbowPoints(hitArrowWithHandle);
          setEndpointTooltip({
            x: clientX,
            y: clientY - 32,
            text:
              pts.length > 2
                ? language === 'Türkçe'
                  ? 'Segmenti düzenlemek için sürükleyin • Silmek için çift tıklayın'
                  : 'Drag to adjust segment • Double-click to delete'
                : language === 'Türkçe'
                ? 'Segmenti düzenlemek için sürükleyin'
                : 'Drag to adjust segment',
          });
          return;
        } else if (h === 'mid') {
          setCursorStyle('grab');
          setEndpointTooltip({
            x: clientX,
            y: clientY - 32,
            text:
              language === 'Türkçe'
                ? 'Kavisi düzenlemek için sürükleyin'
                : 'Drag to adjust curve',
          });
          return;
        } else if (h === 'start' || h === 'end') {
          setCursorStyle('crosshair');
          setEndpointTooltip({
            x: clientX,
            y: clientY - 32,
            text:
              language === 'Türkçe'
                ? (h === 'start'
                    ? 'Baş noktasını düzenlemek için sürükleyin'
                    : 'Son noktasını düzenlemek için sürükleyin')
                : (h === 'start'
                    ? 'Drag to adjust start point'
                    : 'Drag to adjust end point'),
          });
          return;
        }
      } else {
        if (prevHover) {
          hoveredArrowHandleRef.current = null;
          renderCanvas();
        }
      }

      if (currentSelectedId) {
        const selectedEl = currentElements.find((el) => el.id === currentSelectedId);
        if (selectedEl) {
          const handle = getResizeHandleAtPoint(selectedEl, worldPos, currentZoom);
          if (handle === 'e' || handle === 'w') {
            setCursorStyle('ew-resize');
            setEndpointTooltip(null);
            return;
          } else if (handle === 'nw' || handle === 'se') {
            setCursorStyle('nwse-resize');
            setEndpointTooltip(null);
            return;
          } else if (handle === 'ne' || handle === 'sw') {
            setCursorStyle('nesw-resize');
            setEndpointTooltip(null);
            return;
          }
        }
      }

      setEndpointTooltip(null);

      // Check if hovering directly over the text of an arrow/line
      const hoveringArrowWithText = currentElements.find(
        (el) =>
          (el.type === 'arrow' || el.type === 'line') &&
          el.text &&
          el.text.trim().length > 0 &&
          isPointInArrowText(el, worldPos, 6 / currentZoom)
      );

      if (hoveringArrowWithText) {
        setCursorStyle('grab');
        setEndpointTooltip({
          x: clientX,
          y: clientY - 32,
          text:
            language === 'Türkçe'
              ? 'Metni spline boyunca kaydırın / Düzenlemek için çift tıklayın'
              : 'Drag to slide text along spline / Double-click to edit',
        });
        return;
      }

      // Check if hovering over frame title badge
      const hitFrameBadgeHover = currentElements.find((el) => {
        if (el.type !== 'frame') return false;
        const minX = Math.min(el.x, el.x + el.width);
        const minY = Math.min(el.y, el.y + el.height);
        return (
          worldPos.x >= minX - 4 &&
          worldPos.x <= minX + 220 &&
          worldPos.y >= minY - 28 &&
          worldPos.y <= minY + 4
        );
      });
      if (hitFrameBadgeHover) {
        setCursorStyle('pointer');
        setEndpointTooltip({
          x: clientX,
          y: clientY - 32,
          text:
            language === 'Türkçe'
              ? 'Çerçeve başlığını düzenlemek için çift tıklayın'
              : 'Double-click to edit frame title',
        });
        return;
      }

      // Check if hovering over image element to show lock / unlock button
      const hitImageForLock = [...currentElements].reverse().find((el) => {
        if (el.type !== 'image') return false;
        const minX = Math.min(el.x, el.x + el.width);
        const minY = Math.min(el.y, el.y + el.height);
        const w = Math.abs(el.width);
        const h = Math.abs(el.height);
        if (w <= 0 || h <= 0) return false;

        const screenX = minX * currentZoom + currentPanX;
        const screenY = minY * currentZoom + currentPanY;
        const screenW = w * currentZoom;
        const screenH = h * currentZoom;

        // If locked: hovering anywhere over the locked image reveals the "Locked" badge
        if (el.locked) {
          return (
            clientX >= screenX - 8 &&
            clientX <= screenX + screenW + 8 &&
            clientY >= screenY - 8 &&
            clientY <= screenY + screenH + 8
          );
        }

        // If unlocked: only show when mouse approaches the top-left corner of the image
        const zoneW = Math.min(Math.max(56, screenW * 0.35), 140);
        const zoneH = Math.min(Math.max(56, screenH * 0.35), 140);

        return (
          clientX >= screenX - 12 &&
          clientX <= screenX + zoneW &&
          clientY >= screenY - 12 &&
          clientY <= screenY + zoneH
        );
      });

      if (hitImageForLock) {
        setHoveredImageId(hitImageForLock.id);
      } else if (!isMouseOverLockButtonRef.current) {
        setHoveredImageId(null);
      }

      const curSelectedIds = useStore.getState().selectedIds || [];
      const curSelectedId = useStore.getState().selectedId;

      if (curSelectedIds.length > 1) {
        const selEls = currentElements.filter((el) => curSelectedIds.includes(el.id));
        const groupBbox = getGroupBoundingBox(selEls);
        if (isPointNearRotateHandle(groupBbox, worldPos, currentZoom)) {
          setCursorStyle('grab');
          return;
        }
        const gHandle = getGroupResizeHandleAtPoint(groupBbox, worldPos, currentZoom);
        if (gHandle) {
          setCursorStyle(gHandle === 'nw' || gHandle === 'se' ? 'nwse-resize' : 'nesw-resize');
          return;
        }
      } else if (curSelectedId) {
        const selEl = currentElements.find((el) => el.id === curSelectedId);
        if (
          selEl &&
          !selEl.locked &&
          selEl.type !== 'arrow' &&
          selEl.type !== 'line' &&
          selEl.type !== 'frame'
        ) {
          const elBaseBox = getElementBaseBoundingBox(selEl);
          if (isPointNearRotateHandle(elBaseBox, worldPos, currentZoom, selEl.angle || 0)) {
            setCursorStyle('grab');
            return;
          }
          const sHandle = getResizeHandleAtPoint(selEl, worldPos, currentZoom);
          if (sHandle) {
            setCursorStyle(sHandle === 'nw' || sHandle === 'se' ? 'nwse-resize' : 'nesw-resize');
            return;
          }
        }
      }

      const hitHoverEl = [...currentElements].reverse().find((el) =>
        isPointInElement(worldPos, el, 10 / currentZoom)
      );
      setCursorStyle(hitHoverEl ? (hitHoverEl.locked ? 'default' : 'move') : 'default');
    }

    // Hover visualization for Arrow (5) and Line (6) tools before drawing
    if ((activeTool === 'arrow' || activeTool === 'line') && interaction.mode === 'none') {
      const currentElements = useStore.getState().elements;
      const snap = findClosestSnapPoint(worldPos, currentElements, 24 / currentZoom);
      const nearbyEl = snap
        ? snap.targetElement
        : findNearbySnapElement(worldPos, currentElements, 32 / currentZoom);

      if (nearbyEl) {
        setSnapTargetElementId(nearbyEl.id);
        snapTargetElementIdRef.current = nearbyEl.id;

        if (snap) {
          activeSnapRef.current = {
            point: snap.snapPoint.point,
            elementId: snap.targetElement.id,
            anchorRatio: snap.snapPoint.anchorRatio,
          };
          setActiveSnap(activeSnapRef.current);
        } else {
          activeSnapRef.current = null;
          setActiveSnap(null);
        }
      } else {
        if (snapTargetElementIdRef.current) {
          setSnapTargetElementId(null);
          snapTargetElementIdRef.current = null;
        }
        if (activeSnapRef.current) {
          activeSnapRef.current = null;
          setActiveSnap(null);
        }
      }
      setCursorStyle('crosshair');
      return;
    }

    // When idle (no dragging or drawing), ensure snap points are hidden
    if (interaction.mode === 'none') {
      activeSmartGuidesRef.current = [];
      if (activeSnapRef.current) {
        activeSnapRef.current = null;
        setActiveSnap(null);
      }
      if (snapTargetElementIdRef.current) {
        snapTargetElementIdRef.current = null;
        setSnapTargetElementId(null);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activeGridSnapRef.current = null;
    activeSmartGuidesRef.current = [];
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {}
    }
    if (interactionRef.current.mode === 'arrow-handle') {
      endArrowHandleAdjustment();
      return;
    }
    if (e.button === 2 || (e.buttons & 2) === 0) {
      isRightClickAdjustingArrowRef.current = false;
    }

    const interaction = interactionRef.current;

    if (interaction.mode === 'erasing') {
      const toDelete: string[] = Array.from(erasingElementIdsRef.current);
      if (toDelete.length > 0) {
        deleteElements(toDelete);
      }
      erasingElementIdsRef.current.clear();
      renderCanvas();

      // Let the trail continue its natural time-based fade along the path
      if (eraserTrailRef.current && eraserTrailRef.current.points.length > 0) {
        startTrailLoop();
      } else {
        eraserTrailRef.current = null;
        renderCanvas();
      }

      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      return;
    }

    if (interaction.mode === 'panning') {
      if (panningButtonRef.current === 2) {
        useStore.getState().setIsPropertiesPanelHidden(true);
      }
      endPanning();
      return;
    }

    if (interaction.mode === 'resizing' && interaction.currentElementId) {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (targetElement) {
        let { x, y, width, height } = targetElement;
        if (targetElement.type === 'text') {
          const fontCss = getFontFamilyString(targetElement.fontFamily);
          const finalWidth = Math.max(80, Math.abs(width));
          const dims = calculateSmartTextDimensions(
            targetElement.text || '',
            targetElement.fontSize || 22,
            fontCss,
            finalWidth,
            false
          );
          width = dims.width;
          height = dims.height;
        } else {
          if (width < 0) {
            x += width;
            width = Math.abs(width);
          }
          if (height < 0) {
            y += height;
            height = Math.abs(height);
          }
        }
        const normalized: CanvasElement = {
          ...targetElement,
          x,
          y,
          width,
          height,
          ...(targetElement.type === 'text' ? { autoWidth: false } : {}),
        };
        const updatedMap = new Map<string, CanvasElement>();
        updatedMap.set(normalized.id, normalized);
        const updated = updateBoundArrows(currentElements, updatedMap);
        useStore.getState().setElements(updated);
        commitToHistory(updated);
        renderCanvas();
      }

      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      return;
    }

    if (
      interaction.mode === 'group-resizing' ||
      interaction.mode === 'rotating' ||
      interaction.mode === 'group-rotating'
    ) {
      commitToHistory();
      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      renderCanvas();
      return;
    }

    if (interaction.mode === 'selecting') {
      const rect = canvas ? canvas.getBoundingClientRect() : null;
      const clientX = e.clientX;
      const clientY = e.clientY;
      const currentPanX = useStore.getState().panX;
      const currentPanY = useStore.getState().panY;
      const currentZoom = useStore.getState().zoom;
      const worldPos = rect
        ? screenToWorld(
            clientX - rect.left,
            clientY - rect.top,
            currentPanX,
            currentPanY,
            currentZoom
          )
        : interaction.startWorld;

      const minX = Math.min(interaction.startWorld.x, worldPos.x);
      const minY = Math.min(interaction.startWorld.y, worldPos.y);
      const maxX = Math.max(interaction.startWorld.x, worldPos.x);
      const maxY = Math.max(interaction.startWorld.y, worldPos.y);
      const dragDist = Math.hypot(maxX - minX, maxY - minY);

      if (dragDist > 4) {
        const currentElements = useStore.getState().elements;
        const matched = currentElements.filter((el) =>
          doesElementIntersectBox(el, { minX, minY, maxX, maxY })
        );
        const matchedIds = matched.map((el) => el.id);
        useStore.getState().setSelectedIds(matchedIds);
        if (matchedIds.length > 0) {
          useStore.getState().setIsPropertiesPanelHidden(false);
        }
      } else {
        useStore.getState().setSelectedIds([]);
      }

      marqueeBoxRef.current = null;
      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      renderCanvas();
      return;
    }

    if (interaction.mode === 'dragging') {
      const movedDist = Math.hypot(
        e.clientX - interaction.startClient.x,
        e.clientY - interaction.startClient.y
      );
      if (movedDist >= 4) {
        commitToHistory();
      } else if (!e.shiftKey && interaction.currentElementId) {
        // User clicked without dragging on an item: isolate selection to this element or its group
        const currentElements = useStore.getState().elements;
        const currentSelectedIds = useStore.getState().selectedIds || [];
        if (currentSelectedIds.length > 1) {
          const clickedEl = currentElements.find((el) => el.id === interaction.currentElementId);
          if (clickedEl) {
            const topGroupId =
              clickedEl.groupIds && clickedEl.groupIds.length > 0
                ? clickedEl.groupIds[clickedEl.groupIds.length - 1]
                : null;
            const targetIds = topGroupId
              ? currentElements
                  .filter((el) => el.groupIds && el.groupIds.includes(topGroupId))
                  .map((el) => el.id)
              : [clickedEl.id];
            useStore.getState().setSelectedIds(targetIds);
            useStore.getState().setSelectedId(targetIds[targetIds.length - 1] || null);
            renderCanvas();
          }
        }
      }
      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      return;
    }

    if (interaction.mode === 'sliding-arrow-text') {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );
      if (targetElement) {
        commitToHistory();
      }
      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      return;
    }

    if (interaction.mode === 'arrow-handle') {
      endArrowHandleAdjustment();
      return;
    }

    if (interaction.mode === 'drawing' && interaction.currentElementId) {
      const currentElements = useStore.getState().elements;
      const targetElement = currentElements.find(
        (el) => el.id === interaction.currentElementId
      );

      if (targetElement) {
        let normalizedElement = { ...targetElement };

        if (targetElement.type === 'freedraw') {
          let pts = targetElement.points || [];
          if (pts.length <= 1) {
            pts = [{ x: 0, y: 0 }, { x: 2, y: 2 }];
          } else if (pts.length > 2) {
            pts = smoothPoints(pts, 2);
          }
          if (useStore.getState().autoShapeRecognition) {
            const worldPts = pts.map((p) => ({
              x: targetElement.x + p.x,
              y: targetElement.y + p.y,
            }));
            const recognized = detectGeometricShape(worldPts);
            if (recognized) {
              normalizedElement = {
                ...targetElement,
                type: recognized.type,
                x: recognized.x,
                y: recognized.y,
                width: recognized.width,
                height: recognized.height,
                points: undefined,
                backgroundColor:
                  targetElement.backgroundColor && targetElement.backgroundColor !== 'transparent'
                    ? targetElement.backgroundColor
                    : 'transparent',
              };
            } else {
              normalizedElement = {
                ...targetElement,
                points: pts,
              };
            }
          } else {
            normalizedElement = {
              ...targetElement,
              points: pts,
            };
          }
        } else if (targetElement.type === 'sticky') {
          let width = Math.abs(targetElement.width);
          let height = Math.abs(targetElement.height);
          let x = targetElement.x;
          let y = targetElement.y;
          if (width < 20 || height < 20) {
            width = 180;
            height = 180;
            x = Math.round(x - width / 2);
            y = Math.round(y - height / 2);
          } else {
            if (targetElement.width < 0) x += targetElement.width;
            if (targetElement.height < 0) y += targetElement.height;
          }
          normalizedElement = {
            ...targetElement,
            x,
            y,
            width,
            height,
            backgroundColor:
              targetElement.backgroundColor && targetElement.backgroundColor !== 'transparent'
                ? targetElement.backgroundColor
                : '#fed85d',
            strokeColor: 'transparent',
            dateText: targetElement.dateText || getFormattedDateText(),
          };
        } else if (targetElement.type === 'checklist') {
          let width = Math.abs(targetElement.width);
          let height = Math.abs(targetElement.height);
          let x = targetElement.x;
          let y = targetElement.y;
          const initialItems = targetElement.checklistItems && targetElement.checklistItems.length > 0
            ? targetElement.checklistItems
            : DEFAULT_CHECKLIST_ITEMS;
          const minH = calculateChecklistMinHeight(initialItems.length);

          if (width < 30 || height < 30) {
            width = 280;
            height = minH;
            x = Math.round(x - width / 2);
            y = Math.round(y - height / 2);
          } else {
            if (targetElement.width < 0) x += targetElement.width;
            if (targetElement.height < 0) y += targetElement.height;
            width = Math.max(220, width);
            height = Math.max(minH, height);
          }

          normalizedElement = {
            ...targetElement,
            x,
            y,
            width,
            height,
            checklistItems: initialItems,
            checklistTitle: targetElement.checklistTitle || 'Yapılacaklar',
            text: targetElement.checklistTitle || 'Yapılacaklar',
            checklistStyle: targetElement.checklistStyle || 'checkbox',
            backgroundColor:
              targetElement.backgroundColor && targetElement.backgroundColor !== 'transparent'
                ? targetElement.backgroundColor
                : (isDark ? '#1e1e28' : '#ffffff'),
            strokeColor:
              targetElement.strokeColor && targetElement.strokeColor !== 'transparent'
                ? targetElement.strokeColor
                : (isDark ? '#3b3b4f' : '#e2e8f0'),
          };
        } else if (
          targetElement.type === 'rectangle' ||
          targetElement.type === 'ellipse' ||
          targetElement.type === 'diamond' ||
          targetElement.type === 'frame'
        ) {
          let { x, y, width, height } = targetElement;
          if (width < 0) {
            x += width;
            width = Math.abs(width);
          }
          if (height < 0) {
            y += height;
            height = Math.abs(height);
          }
          if (targetElement.type === 'frame' && (width < 20 || height < 20)) {
            width = 420;
            height = 280;
            x = Math.round(targetElement.x - width / 2);
            y = Math.round(targetElement.y - height / 2);
          } else if (targetElement.type === 'rectangle' && (width < 5 || height < 5)) {
            width = 120;
            height = 80;
            x = Math.round(targetElement.x - width / 2);
            y = Math.round(targetElement.y - height / 2);
          } else if ((targetElement.type === 'ellipse' || targetElement.type === 'diamond') && (width < 5 || height < 5)) {
            width = 100;
            height = 100;
            x = Math.round(targetElement.x - width / 2);
            y = Math.round(targetElement.y - height / 2);
          }
          normalizedElement = { ...targetElement, x, y, width, height };
        } else if (targetElement.type === 'arrow' || targetElement.type === 'line') {
          let { width, height } = targetElement;
          if (Math.abs(width) < 5 && Math.abs(height) < 5) {
            width = 120;
            height = 0;
          }
          normalizedElement = { ...targetElement, width, height };
          if (targetElement.arrowType === 'round' && !targetElement.midPoint) {
            const dist = Math.hypot(width, height);
            let nx = dist > 5 ? height / dist : 0;
            let ny = dist > 5 ? -width / dist : -1;
            if (ny > 0) {
              nx = -nx;
              ny = -ny;
            }
            normalizedElement.midPoint = {
              x: width / 2 + nx * (dist > 5 ? dist * 0.22 : 0),
              y: height / 2 + ny * (dist > 5 ? dist * 0.22 : 25),
            };
          }

          if (targetElement.type === 'arrow' || targetElement.type === 'line') {
            if (activeSnapRef.current) {
              normalizedElement.endBinding = {
                elementId: activeSnapRef.current.elementId,
                anchorRatio: activeSnapRef.current.anchorRatio,
              };
            }
          }

          if (targetElement.arrowType === 'elbow') {
            normalizedElement.elbowPoints = getElbowPoints(
              { ...normalizedElement, elbowPoints: undefined },
              currentElements
            );
          }
        }

          activeSnapRef.current = null;
          setActiveSnap(null);
          snapTargetElementIdRef.current = null;
          setSnapTargetElementId(null);

          let updated = currentElements.map((el) =>
            el.id === targetElement.id ? normalizedElement : el
          );

          if (normalizedElement.type === 'frame') {
            const contained = getElementsInsideFrame(normalizedElement, currentElements);
            if (contained.length > 0) {
              const containedIds = new Set(contained.map((c) => c.id));
              const firstContainedIdx = updated.findIndex((el) => containedIds.has(el.id));
              if (firstContainedIdx !== -1) {
                const withoutFrame = updated.filter((el) => el.id !== normalizedElement.id);
                updated = [
                  ...withoutFrame.slice(0, firstContainedIdx),
                  normalizedElement,
                  ...withoutFrame.slice(firstContainedIdx),
                ];
              }
            }
          }

          useStore.getState().setElements(updated);
          useStore.getState().setSelectedId(normalizedElement.id);
          commitToHistory(updated);
          if (useStore.getState().activeRoomId) {
            collaborationManager.syncElement(normalizedElement);
          }

          // If tool lock is not locked, automatically switch to selection mode so user can immediately edit their drawn arrow/element
          if (!isToolLocked) {
            useStore.getState().setActiveTool('selection');
          }

          if (targetElement.type === 'sticky') {
            const currentPanX = useStore.getState().panX;
            const currentPanY = useStore.getState().panY;
            const currentZoom = useStore.getState().zoom;
            const screenPos = worldToScreen(
              normalizedElement.x,
              normalizedElement.y,
              currentPanX,
              currentPanY,
              currentZoom
            );
            setInlineText({
              elementId: normalizedElement.id,
              worldX: normalizedElement.x,
              worldY: normalizedElement.y,
              screenX: screenPos.x,
              screenY: screenPos.y,
              text: '',
              fontSize: normalizedElement.fontSize || 18,
              fontFamily: normalizedElement.fontFamily || useStore.getState().fontFamily,
              textAlign: 'left',
              strokeColor: '#1f2937',
              isStickyText: true,
              stickyWidth: normalizedElement.width,
              stickyHeight: normalizedElement.height,
            });
          }
        }

      interactionRef.current = {
        mode: 'none',
        startClient: { x: 0, y: 0 },
        startPan: { x: 0, y: 0 },
        startWorld: { x: 0, y: 0 },
        currentElementId: null,
      };
      resetCursorToTool();
      return;
    }
  };

  // Helper to insert image blob (from file upload, drag-and-drop, or clipboard screenshot paste)
  const insertImageFromBlob = useCallback(
    (blob: Blob, targetWorldPos?: Point) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          const maxDim = 450;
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

          const currentPanX = useStore.getState().panX;
          const currentPanY = useStore.getState().panY;
          const currentZoom = useStore.getState().zoom;

          let insertCenter: Point;
          if (targetWorldPos) {
            insertCenter = targetWorldPos;
          } else {
            const rect = canvasRef.current?.getBoundingClientRect();
            const vpCenterX = rect ? rect.width / 2 : window.innerWidth / 2;
            const vpCenterY = rect ? rect.height / 2 : window.innerHeight / 2;
            insertCenter = screenToWorld(
              vpCenterX,
              vpCenterY,
              currentPanX,
              currentPanY,
              currentZoom
            );
          }

          const newImageElement: CanvasElement = {
            id: crypto.randomUUID(),
            type: 'image',
            x: Math.round(insertCenter.x - w / 2),
            y: Math.round(insertCenter.y - h / 2),
            width: w,
            height: h,
            strokeColor: '#1e293b',
            backgroundColor: 'transparent',
            strokeWidth: 2,
            roughness: 0,
            seed: Math.floor(Math.random() * 2000000000) + 1,
            imageUrl: dataUrl,
          };

          const currentElements = useStore.getState().elements;
          const nextElements = [...currentElements, newImageElement];
          useStore.getState().setElements(nextElements);
          useStore.getState().setSelectedId(newImageElement.id);
          commitToHistory(nextElements);
          renderCanvas();
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(blob);
    },
    [commitToHistory, renderCanvas]
  );

  // Drag and drop handler (supports pre-defined shape templates and image files)
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();

    const rect = canvasRef.current?.getBoundingClientRect();
    const dropClientX = e.clientX - (rect?.left || 0);
    const dropClientY = e.clientY - (rect?.top || 0);
    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;
    const dropWorld = screenToWorld(
      dropClientX,
      dropClientY,
      currentPanX,
      currentPanY,
      currentZoom
    );

    // 1. Check for Shape Template Drag-and-Drop data
    const templateData =
      e.dataTransfer.getData('application/vnd.shape-template') ||
      e.dataTransfer.getData('application/json');

    if (templateData) {
      try {
        const parsed = JSON.parse(templateData);
        if (parsed && (parsed.type === 'shape-template' || Array.isArray(parsed.elements))) {
          const rawElements: Array<Partial<CanvasElement>> = parsed.elements || [];
          if (rawElements.length > 0) {
            // Calculate bounding box of template elements to center them at drop position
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

            const dx = dropWorld.x - templateCenterX;
            const dy = dropWorld.y - templateCenterY;

            // Generate fresh unique IDs and preserve bindings if arrows connect shapes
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
            return;
          }
        }
      } catch (err) {
        console.error('Failed to parse dropped shape template data:', err);
      }
    }

    // 2. Fallback to image file drag-and-drop
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      insertImageFromBlob(file, dropWorld);
    }
  };

  // Listen to paste events (e.g. screenshots from clipboard via Ctrl+V / Cmd+V) and custom insert image blob events
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      // Don't intercept paste if user is typing in any input, textarea, or contenteditable editor
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          (activeEl as HTMLElement).isContentEditable);
      if (isInput) return;

      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            e.stopPropagation();

            let targetWorld: Point | undefined;
            if (lastPointerPosRef.current) {
              const currentPanX = useStore.getState().panX;
              const currentPanY = useStore.getState().panY;
              const currentZoom = useStore.getState().zoom;
              targetWorld = screenToWorld(
                lastPointerPosRef.current.x,
                lastPointerPosRef.current.y,
                currentPanX,
                currentPanY,
                currentZoom
              );
            }
            insertImageFromBlob(file, targetWorld);
            return;
          }
        }
      }

      // 1. Check for rich HTML containing full serialized elements with all properties
      const rawHtml = e.clipboardData?.getData('text/html') || '';
      let parsedElements: CanvasElement[] | null = null;
      if (rawHtml) {
        const match = rawHtml.match(/data-cizim-data="([^"]+)"/);
        if (match && match[1]) {
          try {
            const decoded = decodeURIComponent(match[1]);
            const parsed = JSON.parse(decoded);
            if (parsed && parsed.type === 'cizim/elements' && Array.isArray(parsed.elements)) {
              parsedElements = parsed.elements;
            }
          } catch {}
        }
      }

      // 2. Check for drawing elements JSON or plain text
      const rawText =
        e.clipboardData?.getData('text/plain') ||
        e.clipboardData?.getData('text') ||
        '';

      const st = useStore.getState();
      const currentPanX = st.panX;
      const currentPanY = st.panY;
      const currentZoom = st.zoom;

      let targetWorld: Point;
      if (lastPointerPosRef.current) {
        targetWorld = screenToWorld(
          lastPointerPosRef.current.x,
          lastPointerPosRef.current.y,
          currentPanX,
          currentPanY,
          currentZoom
        );
      } else {
        const { width, height } = dimensionsRef.current;
        targetWorld = screenToWorld(
          width / 2,
          height / 2,
          currentPanX,
          currentPanY,
          currentZoom
        );
      }

      // Check if text is JSON containing whiteboard elements
      if (!parsedElements && rawText && rawText.trim().length > 0) {
        try {
          const parsed = JSON.parse(rawText.trim());
          if (parsed && parsed.type === 'cizim/elements' && Array.isArray(parsed.elements)) {
            parsedElements = parsed.elements;
          } else if (parsed && parsed.type === 'excalidraw' && Array.isArray(parsed.elements)) {
            parsedElements = parsed.elements;
          } else if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].type) {
            parsedElements = parsed;
          }
        } catch {}
      }

      // If not parsed from JSON string or HTML, check internal / memory clipboard
      // Only prefer memory clipboard if it contains multiple elements or shape elements, or if OS text is empty
      if (!parsedElements || parsedElements.length === 0) {
        const mem = getMemoryClipboard();
        if (mem && mem.length > 0) {
          const hasMultipleOrShapes =
            mem.length > 1 || mem.some((el) => el.type !== 'text' && el.type !== 'sticky');
          if (hasMultipleOrShapes || !rawText || rawText.trim().length === 0) {
            parsedElements = mem;
          }
        }
      }

      if (parsedElements && parsedElements.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        st.pasteElements(parsedElements, targetWorld);
        renderCanvas();
        return;
      }

      // 3. If text is available (from rich HTML converted to markdown, or plain text)
      let convertedMarkdown = '';
      let detectedFont: string | null = null;
      if (!parsedElements && rawHtml && isRichHtml(rawHtml)) {
        convertedMarkdown = convertHtmlToMarkdown(rawHtml);
        detectedFont = detectFontFamilyFromHtml(rawHtml);
      }
      const effectiveText = (convertedMarkdown || rawText || '').trim();

      if (effectiveText && effectiveText.length > 0) {
        e.preventDefault();
        e.stopPropagation();

        const activeTextEl = st.elements.find(
          (el) =>
            (el.id === st.selectedId || (st.selectedIds && st.selectedIds.includes(el.id))) &&
            (el.type === 'text' || el.type === 'sticky')
        );
        const memTextEl = getMemoryClipboard().find((el) => el.type === 'text');

        // User request: Always paste text with 'S' font size (16px) to avoid oversized XL text issues
        const targetFontSize = 16;
        st.setFontSize(16);
        // Prioritize detected clean sans-serif/serif/monospace font from external source, or activeTextEl font if set
        const targetFontFamily =
          detectedFont ||
          (activeTextEl?.fontFamily && activeTextEl.fontFamily !== 'excalifont'
            ? activeTextEl.fontFamily
            : rawHtml && isRichHtml(rawHtml)
            ? 'sans-serif'
            : st.fontFamily || 'sans-serif');
        const targetTextAlign = activeTextEl?.textAlign || memTextEl?.textAlign || st.textAlign || 'left';
        const targetOpacity = activeTextEl?.opacity ?? memTextEl?.opacity ?? st.opacity ?? 100;
        const targetStrokeWidth = activeTextEl?.strokeWidth || memTextEl?.strokeWidth || st.strokeWidth || 2;
        const targetBgColor = activeTextEl?.backgroundColor || memTextEl?.backgroundColor || 'transparent';

        const isDark =
          st.theme === 'dark' ||
          (st.theme === 'system' &&
            typeof window !== 'undefined' &&
            window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches);
        const defaultTextCol = isDark ? st.textColorDark : st.textColorLight;
        const targetStrokeColor =
          activeTextEl?.strokeColor ||
          memTextEl?.strokeColor ||
          getHighContrastTextColor(st.strokeColor || defaultTextCol, st.canvasBackgroundColor);

        const fontCss = getFontFamilyString(targetFontFamily);
        const dims = calculateSmartTextDimensions(effectiveText, targetFontSize, fontCss, undefined, true);

        let pasteX = Math.round(targetWorld.x);
        let pasteY = Math.round(targetWorld.y);
        if (activeTextEl && Math.abs(pasteX - activeTextEl.x) < 5 && Math.abs(pasteY - activeTextEl.y) < 5) {
          pasteX += 24;
          pasteY += 24;
        }

        const newTextEl: CanvasElement = {
          id: crypto.randomUUID(),
          type: 'text',
          x: pasteX,
          y: pasteY,
          width: dims.width,
          height: dims.height,
          autoWidth: true,
          text: effectiveText,
          fontSize: targetFontSize,
          fontFamily: targetFontFamily,
          textAlign: targetTextAlign,
          strokeColor: targetStrokeColor,
          backgroundColor: targetBgColor,
          strokeWidth: targetStrokeWidth,
          roughness: 1,
          seed: Math.floor(Math.random() * 2000000000) + 1,
          opacity: targetOpacity,
        };

        const nextElements = [...st.elements, newTextEl];
        st.setElements(nextElements);
        st.setSelectedId(newTextEl.id);
        st.setSelectedIds([newTextEl.id]);
        st.commitToHistory(nextElements);
        renderCanvas();
        return;
      }
    };

    const handleCustomInsertBlob = (e: Event) => {
      const customEvt = e as CustomEvent<{ blob: Blob }>;
      if (customEvt.detail?.blob) {
        let targetWorld: Point | undefined;
        if (lastPointerPosRef.current) {
          const currentPanX = useStore.getState().panX;
          const currentPanY = useStore.getState().panY;
          const currentZoom = useStore.getState().zoom;
          targetWorld = screenToWorld(
            lastPointerPosRef.current.x,
            lastPointerPosRef.current.y,
            currentPanX,
            currentPanY,
            currentZoom
          );
        }
        insertImageFromBlob(customEvt.detail.blob, targetWorld);
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('canvas:insert-image-blob', handleCustomInsertBlob);
    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('canvas:insert-image-blob', handleCustomInsertBlob);
    };
  }, [insertImageFromBlob]);

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const currentPanX = useStore.getState().panX;
    const currentPanY = useStore.getState().panY;
    const currentZoom = useStore.getState().zoom;
    const worldPos = screenToWorld(clientX, clientY, currentPanX, currentPanY, currentZoom);

    const currentElements = useStore.getState().elements;

    // Check if double-clicked on a text element's resize handle to reset auto-width
    const selectedEl = currentElements.find((el) => el.id === useStore.getState().selectedId);
    if (selectedEl && selectedEl.type === 'text' && !selectedEl.locked) {
      const handle = getResizeHandleAtPoint(selectedEl, worldPos, currentZoom);
      if (handle === 'e' || handle === 'w' || handle === 'ne' || handle === 'se' || handle === 'nw' || handle === 'sw') {
        const fontCss = getFontFamilyString(selectedEl.fontFamily);
        const dims = calculateSmartTextDimensions(
          selectedEl.text || '',
          selectedEl.fontSize || 22,
          fontCss,
          undefined,
          true
        );
        const updated = currentElements.map((el) =>
          el.id === selectedEl.id
            ? { ...el, width: dims.width, height: dims.height, autoWidth: true }
            : el
        );
        useStore.getState().setElements(updated);
        commitToHistory(updated);
        renderCanvas();
        return;
      }
    }

    // Double-click on arrow handle (start, end, mid) or arrow body:
    // User request: "Arrow işlevinin baş ve son kısımlarındaki snap noktalarını çift tıkladığımda orta snap noktasında text yazabileyim"
    const hitArrow = [...currentElements].reverse().find((el) => {
      if (el.type !== 'arrow' && el.type !== 'line') return false;
      const h = getArrowHandleAtPoint(el, worldPos, currentZoom);
      if (h) return true;
      return isPointInElement(worldPos, el, 10 / currentZoom);
    });

    if (hitArrow) {
      const h = getArrowHandleAtPoint(hitArrow, worldPos, currentZoom);
      if (h && h.startsWith('segment-')) {
        const segIdx = parseInt(h.replace('segment-', ''));
        const pts = getElbowPoints(hitArrow);
        if (pts.length > 2) {
          const updatedEl = removeElbowSegment(hitArrow, segIdx);
          const updated = currentElements.map((el) =>
            el.id === hitArrow.id ? updatedEl : el
          );
          useStore.getState().setElements(updated);
          commitToHistory(updated);
          setEndpointTooltip(null);
          return;
        }
      }

      // Open inline text editor at the arrow's text position along spline
      let initialRatio = hitArrow.textPositionRatio;
      if (initialRatio === undefined) {
        // If clicking on the arrow to create text for the first time, place text at click location along spline
        initialRatio = projectPointOntoArrow(hitArrow, worldPos.x, worldPos.y);
        useStore.getState().updateElement(hitArrow.id, { textPositionRatio: initialRatio });
      }
      const textPoint = getArrowTextPosition({ ...hitArrow, textPositionRatio: initialRatio });
      const screenPos = worldToScreen(textPoint.x, textPoint.y, currentPanX, currentPanY, currentZoom);
      const st = useStore.getState();
      const defaultTextCol = isDark ? st.textColorDark : st.textColorLight;

      setInlineText({
        elementId: hitArrow.id,
        worldX: textPoint.x,
        worldY: textPoint.y,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitArrow.text || '',
        fontSize: hitArrow.fontSize || st.fontSize,
        fontFamily: hitArrow.fontFamily || st.fontFamily,
        textAlign: 'center',
        strokeColor: hitArrow.strokeColor || defaultTextCol,
        isArrowText: true,
      });
      setSelectedId(hitArrow.id);
      setEndpointTooltip(null);
      return;
    }

    // 0.8. Check if double-clicked on a checklist card to open full Milanote list editor
    const hitChecklist = [...currentElements].reverse().find((el) => {
      if (el.type !== 'checklist') return false;
      return isPointInElement(worldPos, el, 6 / currentZoom);
    });

    if (hitChecklist) {
      setEditingChecklistId(hitChecklist.id);
      setSelectedId(hitChecklist.id);
      setSelectedIds([hitChecklist.id]);
      return;
    }

    // 1. Check if double-clicked directly on any Frame's title badge
    const hitFrameBadge = [...currentElements].reverse().find((el) => {
      if (el.type !== 'frame') return false;
      const minX = Math.min(el.x, el.x + el.width);
      const minY = Math.min(el.y, el.y + el.height);
      return (
        worldPos.x >= minX - 8 &&
        worldPos.x <= minX + 260 &&
        worldPos.y >= minY - 32 &&
        worldPos.y <= minY + 6
      );
    });

    if (hitFrameBadge) {
      const minX = Math.min(hitFrameBadge.x, hitFrameBadge.x + hitFrameBadge.width);
      const minY = Math.min(hitFrameBadge.y, hitFrameBadge.y + hitFrameBadge.height);
      const badgeH = 20;
      const badgeY = minY - badgeH - 4;
      const screenPos = worldToScreen(minX, badgeY, currentPanX, currentPanY, currentZoom);
      setInlineText({
        elementId: hitFrameBadge.id,
        worldX: minX,
        worldY: badgeY,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitFrameBadge.frameTitle || 'Frame',
        fontSize: 12,
        fontFamily: 'sans-serif',
        textAlign: 'left',
        strokeColor: hitFrameBadge.strokeColor || '#3b82f6',
        isFrameTitle: true,
      });
      setSelectedId(hitFrameBadge.id);
      setSelectedIds([hitFrameBadge.id]);
      setEndpointTooltip(null);
      return;
    }

    const hitSticky = [...currentElements]
      .reverse()
      .find(
        (el) => el.type === 'sticky' && isPointInElement(worldPos, el, 10 / currentZoom)
      );

    const st = useStore.getState();
    if (hitSticky) {
      const minX = Math.min(hitSticky.x, hitSticky.x + hitSticky.width);
      const minY = Math.min(hitSticky.y, hitSticky.y + hitSticky.height);
      const screenPos = worldToScreen(minX, minY, currentPanX, currentPanY, currentZoom);
      setInlineText({
        elementId: hitSticky.id,
        worldX: minX,
        worldY: minY,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitSticky.text || '',
        fontSize: hitSticky.fontSize || 18,
        fontFamily: hitSticky.fontFamily || st.fontFamily,
        textAlign: hitSticky.textAlign || 'left',
        strokeColor:
          hitSticky.strokeColor && hitSticky.strokeColor !== 'transparent'
            ? hitSticky.strokeColor
            : '#1f2937',
        isStickyText: true,
        stickyWidth: Math.abs(hitSticky.width),
        stickyHeight: Math.abs(hitSticky.height),
      });
      setSelectedId(hitSticky.id);
      return;
    }

    const hitText = [...currentElements]
      .reverse()
      .find(
        (el) => el.type === 'text' && isPointInElement(worldPos, el, 10 / currentZoom)
      );
    if (hitText) {
      const screenPos = worldToScreen(hitText.x, hitText.y, currentPanX, currentPanY, currentZoom);
      setInlineText({
        elementId: hitText.id,
        worldX: hitText.x,
        worldY: hitText.y,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitText.text || '',
        fontSize: hitText.fontSize || st.fontSize,
        fontFamily: hitText.fontFamily || st.fontFamily,
        textAlign: hitText.textAlign || st.textAlign,
        strokeColor: hitText.strokeColor || st.strokeColor,
      });
      setSelectedId(hitText.id);
      return;
    }

    // Check if double-clicked on a Frame
    const hitFrame = [...currentElements]
      .reverse()
      .find((el) => el.type === 'frame' && isPointInElement(worldPos, el, 10 / currentZoom));
    if (hitFrame) {
      const minX = Math.min(hitFrame.x, hitFrame.x + hitFrame.width);
      const minY = Math.min(hitFrame.y, hitFrame.y + hitFrame.height);
      const badgeH = 20;
      const badgeY = minY - badgeH - 4;
      const screenPos = worldToScreen(minX, badgeY, currentPanX, currentPanY, currentZoom);
      setInlineText({
        elementId: hitFrame.id,
        worldX: minX,
        worldY: badgeY,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitFrame.frameTitle || 'Frame',
        fontSize: 12,
        fontFamily: 'sans-serif',
        textAlign: 'left',
        strokeColor: hitFrame.strokeColor || '#3b82f6',
        isFrameTitle: true,
      });
      setSelectedId(hitFrame.id);
      setSelectedIds([hitFrame.id]);
      setEndpointTooltip(null);
      return;
    }

    // Check if double-clicked on a Shape container (rectangle, diamond, ellipse, customShape)
    const hitShape = [...currentElements].reverse().find(
      (el) =>
        (el.type === 'rectangle' ||
          el.type === 'diamond' ||
          el.type === 'ellipse' ||
          Boolean(el.customShape)) &&
        isPointInElement(worldPos, el, 10 / currentZoom)
    );
    if (hitShape) {
      const minX = Math.min(hitShape.x, hitShape.x + hitShape.width);
      const minY = Math.min(hitShape.y, hitShape.y + hitShape.height);
      const width = Math.abs(hitShape.width);
      const height = Math.abs(hitShape.height);
      const centerX = minX + width / 2;
      const centerY = minY + height / 2;
      const screenPos = worldToScreen(centerX, centerY, currentPanX, currentPanY, currentZoom);

      setInlineText({
        elementId: hitShape.id,
        worldX: minX,
        worldY: minY,
        screenX: screenPos.x,
        screenY: screenPos.y,
        text: hitShape.text || '',
        fontSize: hitShape.fontSize || (width < 90 || height < 50 ? 14 : 17),
        fontFamily: hitShape.fontFamily || st.fontFamily,
        textAlign: hitShape.textAlign || 'center',
        strokeColor: hitShape.strokeColor || st.strokeColor,
        isShapeText: true,
        shapeWidth: width,
        shapeHeight: height,
      });
      setSelectedId(hitShape.id);
      setSelectedIds([hitShape.id]);
      setEndpointTooltip(null);
      return;
    }

    // If double-clicked empty space, start creating text right there
    const screenPos = worldToScreen(worldPos.x, worldPos.y, currentPanX, currentPanY, currentZoom);
    const defaultTextCol = isDark ? st.textColorDark : st.textColorLight;

    setInlineText({
      worldX: worldPos.x,
      worldY: worldPos.y,
      screenX: screenPos.x,
      screenY: screenPos.y,
      text: '',
      fontSize: st.fontSize,
      fontFamily: st.fontFamily,
      textAlign: st.textAlign,
      strokeColor: defaultTextCol,
    });
  };

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full overflow-hidden select-none transition-colors duration-150"
      style={{
        cursor: cursorStyle,
        backgroundColor: canvasBackgroundColor,
      }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block touch-none"
        style={{ cursor: cursorStyle }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={() => {
          endPanning();
          if (interactionRef.current.mode === 'arrow-handle') {
            endArrowHandleAdjustment();
          }
        }}
        onPointerEnter={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          updateEraserCursor(e.clientX - rect.left, e.clientY - rect.top);
        }}
        onPointerLeave={() => {
          if (eraserCursorContainerRef.current) {
            eraserCursorContainerRef.current.style.opacity = '0';
          }
          eraserMotionRef.current.isVisible = false;
          setHoverPointerPos(null);
          if (interactionRef.current.mode === 'none') {
            activeSmartGuidesRef.current = [];
            setSnapTargetElementId(null);
            snapTargetElementIdRef.current = null;
            setActiveSnap(null);
            activeSnapRef.current = null;
          }
          if (useStore.getState().activeRoomId) {
            collaborationManager.clearMyCursor();
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          useStore.getState().setIsPropertiesPanelHidden(true);

          if (rightClickDidPanRef.current) {
            rightClickDidPanRef.current = false;
            endPanning();
            return;
          }

          endPanning();
          if (
            interactionRef.current.mode === 'arrow-handle' &&
            isRightClickAdjustingArrowRef.current
          ) {
            endArrowHandleAdjustment();
            return;
          }
          if (
            rightDoubleClickedRecentlyRef.current ||
            isRightClickAdjustingArrowRef.current
          ) {
            return;
          }
          if (activeTool !== 'selection') {
            useStore.getState().setActiveTool('selection');
            useStore.getState().setIsPropertiesPanelHidden(true);
          }
          const canvas = canvasRef.current;
          if (!canvas) return;
          const rect = canvas.getBoundingClientRect();
          const currentPanX = useStore.getState().panX;
          const currentPanY = useStore.getState().panY;
          const currentZoom = useStore.getState().zoom;
          const worldPos = screenToWorld(
            e.clientX - rect.left,
            e.clientY - rect.top,
            currentPanX,
            currentPanY,
            currentZoom
          );
          const currentElements = useStore.getState().elements;
          const currentSelectedIds = useStore.getState().selectedIds || [];

          // Hit test under right-click cursor (hitFill = true detects clicks inside transparent shapes)
          const hit = [...currentElements].reverse().find((el) =>
            isPointInElement(worldPos, el, 16 / currentZoom, true)
          );

          // If right-clicked on empty canvas background (no item hit):
          // User request: "sağ tıkladığımd açıkan menü bir itemi seçtiğimde çıksın boş arkaplanı sağ tıkladığımd açıkmasın, boş arka planı sağ tıkladığımda sadece selection özelliği çalışsın"
          if (!hit) {
            setContextMenu(null);
            setSelectedIds([]);
            setSelectedId(null);
            if (activeTool !== 'selection') {
              useStore.getState().setActiveTool('selection');
              resetCursorToTool();
            }
            renderCanvas();
            return;
          }

          // A specific item was right-clicked:
          if (currentSelectedIds.length > 1 && currentSelectedIds.includes(hit.id)) {
            // Right-clicked directly on one of the already multi-selected elements:
            // Preserve the multi-selection so Group, Duplicate, etc. apply to the selection
          } else {
            // Single element or group clicked (or clicked a different element outside previous selection)
            const topGroupId =
              hit.groupIds && hit.groupIds.length > 0
                ? hit.groupIds[hit.groupIds.length - 1]
                : null;
            const members = topGroupId
              ? currentElements
                  .filter((el) => el.groupIds && el.groupIds.includes(topGroupId))
                  .map((el) => el.id)
              : [hit.id];
            const orderedMembers = members.filter((id) => id !== hit.id).concat(hit.id);
            setSelectedId(hit.id);
            setSelectedIds(orderedMembers);
          }

          setContextMenu({ x: e.clientX, y: e.clientY });
          renderCanvas();
        }}
        onDoubleClick={handleDoubleClick}
      />

      {/* Floating tooltip when hovering near arrow endpoint or segment handle */}
      {endpointTooltip && activeTool === 'selection' && (
        <div
          className="pointer-events-none absolute z-40 px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-900/90 text-white shadow-xl backdrop-blur-sm -translate-x-1/2 select-none whitespace-nowrap border border-slate-700/50 animate-in fade-in duration-150"
          style={{ left: `${endpointTooltip.x}px`, top: `${endpointTooltip.y}px` }}
        >
          {endpointTooltip.text || 'Double-click to toggle the arrowhead'}
        </div>
      )}

      {/* Hover preview dashed box when text tool is active and no editor is open */}
      {activeTool === 'text' && !inlineText && hoverPointerPos && (
        <div
          className={`pointer-events-none absolute z-20 border-[1.5px] border-dashed rounded-md transition-opacity duration-75 ${
            isDark ? 'border-[#6965db]/60' : 'border-[#6965db]/70'
          }`}
          style={{
            left: `${hoverPointerPos.x}px`,
            top: `${hoverPointerPos.y}px`,
            width: '280px',
            height: '36px',
          }}
        />
      )}

      {/* Floating inline text editor matching exact dashed box style */}
      {inlineText && (() => {
        const baseFontSize = inlineText.fontSize || fontSize;
        const targetFontSize = baseFontSize * zoom;
        const targetFontCss = getFontFamilyString(inlineText.fontFamily || fontFamily);
        const targetElement = inlineText.elementId ? elements.find((el) => el.id === inlineText.elementId) : null;
        const explicitWorldW = targetElement && targetElement.autoWidth === false ? targetElement.width : undefined;
        const autoW = targetElement ? (targetElement.autoWidth ?? true) : true;
        const smartDims = calculateSmartTextDimensions(
          inlineText.text || '',
          baseFontSize,
          targetFontCss,
          explicitWorldW,
          autoW
        );
        const measured = {
          width: smartDims.width * zoom,
          height: smartDims.height * zoom,
        };
        const lineHeightPx = targetFontSize * 1.35;
        const curScreen = worldToScreen(inlineText.worldX, inlineText.worldY, panX, panY, zoom);

        if (inlineText.isFrameTitle) {
          const badgeH = Math.max(22, 22 * zoom);
          const badgeBg = inlineText.strokeColor || '#3b82f6';
          const fontSizePx = Math.max(12, Math.round(12 * zoom));
          const estimatedTextW = Math.max(70, (inlineText.text.length + 3) * (fontSizePx * 0.75));
          const badgeW = Math.max(90 * zoom, estimatedTextW + 24 * zoom);

          return (
            <div
              className="absolute z-30 pointer-events-auto flex items-center shadow-xl rounded-[4px] ring-2 ring-blue-400"
              style={{
                left: `${curScreen.x}px`,
                top: `${curScreen.y}px`,
                height: `${badgeH}px`,
                width: `${badgeW}px`,
                backgroundColor: badgeBg,
                padding: `0 ${6 * zoom}px`,
              }}
            >
              <input
                ref={frameTitleInputRef}
                type="text"
                value={inlineText.text}
                placeholder="Frame"
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => {
                  const val = e.target.value;
                  setInlineText((prev) => (prev ? { ...prev, text: val } : null));
                  if (inlineText.elementId) {
                    useStore.getState().updateElement(inlineText.elementId, { frameTitle: val });
                  }
                }}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    e.preventDefault();
                    commitInlineText();
                  }
                }}
                onKeyUp={(e) => e.stopPropagation()}
                onBlur={commitInlineText}
                className="w-full h-full bg-transparent outline-none border-none p-0 m-0 text-white font-bold tracking-wide placeholder-white/60"
                style={{
                  fontSize: `${fontSizePx}px`,
                  lineHeight: `${badgeH}px`,
                  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
                }}
              />
            </div>
          );
        }

        if (inlineText.isArrowText) {
          const minW = 120;
          const editorWidth = Math.max(minW, measured.width + 24);
          const editorHeight = Math.max(36, measured.height + 8);

          return (
            <div
              className="absolute z-30 pointer-events-auto flex items-center justify-center"
              style={{
                left: `${curScreen.x}px`,
                top: `${curScreen.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div
                className={`relative flex items-center justify-center border-[1.5px] border-dashed rounded-md transition-colors ${
                  isDark
                    ? 'border-[#6965db] bg-slate-900/95 backdrop-blur-sm shadow-xl'
                    : 'border-[#6965db] bg-white/95 backdrop-blur-sm shadow-xl'
                }`}
                style={{
                  width: `${editorWidth}px`,
                  minHeight: `${editorHeight}px`,
                  padding: '4px 8px',
                }}
              >
                <RichInlineEditor
                  initialMarkdown={inlineText.text}
                  placeholder={language === 'Türkçe' ? 'Metin yaz...' : 'Write text...'}
                  onChange={(val) =>
                    setInlineText((prev) => (prev ? { ...prev, text: val } : null))
                  }
                  onCommit={commitInlineText}
                  singleLine={true}
                  className="w-full h-full text-center"
                  style={{
                    fontSize: `${targetFontSize}px`,
                    fontFamily: targetFontCss,
                    color: getHighContrastTextColor(inlineText.strokeColor || strokeColor, canvasBackgroundColor),
                    textAlign: 'center',
                    lineHeight: `${lineHeightPx}px`,
                    caretColor: isDark ? '#a5b4fc' : '#4f46e5',
                  }}
                />
              </div>
            </div>
          );
        }

        if (inlineText.isStickyText) {
          const stickyW = (inlineText.stickyWidth || 180) * zoom;
          const stickyH = (inlineText.stickyHeight || 180) * zoom;
          const padX = 14 * zoom;
          const padTop = 14 * zoom;
          const padBottom = 32 * zoom;

          return (
            <div
              className="absolute z-30 pointer-events-auto"
              style={{
                left: `${curScreen.x + padX}px`,
                top: `${curScreen.y + padTop}px`,
                width: `${Math.max(40, stickyW - padX * 2)}px`,
                height: `${Math.max(20, stickyH - padTop - padBottom)}px`,
              }}
            >
              <RichInlineEditor
                initialMarkdown={inlineText.text}
                placeholder={language === 'Türkçe' ? 'Notunuzu yazın...' : 'Type your note...'}
                onChange={(val) => {
                  setInlineText((prev) => {
                    if (!prev) return null;
                    const minNeededH = calculateStickyMinHeight(
                      val,
                      prev.stickyWidth || 180,
                      baseFontSize,
                      prev.fontFamily
                    );
                    const newH = Math.max(prev.stickyHeight || 180, minNeededH);
                    if (prev.elementId && newH !== prev.stickyHeight) {
                      useStore.getState().updateElement(prev.elementId, { height: newH });
                    }
                    return { ...prev, text: val, stickyHeight: newH };
                  });
                }}
                onCommit={commitInlineText}
                className="w-full h-full text-slate-800"
                style={{
                  fontSize: `${targetFontSize}px`,
                  fontFamily: targetFontCss,
                  color: inlineText.strokeColor || '#1f2937',
                  textAlign: inlineText.textAlign || 'left',
                  lineHeight: `${lineHeightPx}px`,
                  caretColor: '#1f2937',
                }}
              />
            </div>
          );
        }

        if (inlineText.isShapeText) {
          const shapeW = (inlineText.shapeWidth || 140) * zoom;
          const shapeH = (inlineText.shapeHeight || 90) * zoom;
          const editorWidth = Math.max(120, Math.min(shapeW * 0.92, Math.max(120, measured.width + 36)));
          const editorHeight = Math.max(48, Math.min(shapeH * 0.90, Math.max(48, measured.height + 28)));
          const centerX = curScreen.x + shapeW / 2;
          const centerY = curScreen.y + shapeH / 2;

          return (
            <div
              className="absolute z-30 pointer-events-auto flex flex-col items-center justify-center"
              style={{
                left: `${centerX}px`,
                top: `${centerY}px`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              {/* Floating Markdown & Rich Text Mini-Toolbar */}
              <div
                className={`flex items-center gap-1 px-2.5 py-1 mb-2 rounded-2xl border shadow-xl backdrop-blur-md text-xs select-none transition-all animate-in fade-in duration-150 ${
                  isDark
                    ? 'bg-[#18181f]/95 border-neutral-700 text-slate-200 shadow-black/60'
                    : 'bg-white/95 border-slate-200 text-slate-700 shadow-slate-300/50'
                }`}
                onMouseDown={(e) => e.preventDefault()}
              >
                {/* Bold */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('bold')}
                  title="Kalın / Bold (Ctrl+B)"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>

                {/* Italic */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('italic')}
                  title="İtalik / Italic (Ctrl+I)"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>

                {/* Underline */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('underline')}
                  title="Altı Çizili / Underline (Ctrl+U)"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>

                {/* Code badge */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('code')}
                  title="Kod / Code Badge (Ctrl+E)"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Code className="w-3.5 h-3.5" />
                </button>

                <div className="w-[1px] h-3.5 bg-neutral-300 dark:bg-neutral-700 mx-0.5" />

                {/* List item */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('list')}
                  title="Madde İşareti / Bullet List"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <List className="w-3.5 h-3.5" />
                </button>

                {/* Numbered List */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('numbered')}
                  title="Numaralı Liste / Numbered List"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>

                {/* Heading 1 */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('h1')}
                  title="Başlık 1 / Heading 1"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Heading1 className="w-3.5 h-3.5" />
                </button>

                {/* Heading 2 */}
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('h2')}
                  title="Başlık 2 / Heading 2"
                  className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
                >
                  <Heading2 className="w-3.5 h-3.5" />
                </button>

                {/* Done checkmark */}
                <button
                  type="button"
                  onClick={commitInlineText}
                  title="Kaydet ve Kapat (Esc / Ctrl+Enter)"
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors ml-0.5 shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Textarea container with sleek dashed border */}
              <div
                className={`relative flex items-center justify-center border-[1.5px] border-dashed rounded-xl p-2.5 transition-colors ${
                  isDark
                    ? 'border-[#6965db] bg-slate-900/90 backdrop-blur-md shadow-2xl'
                    : 'border-[#6965db] bg-white/95 backdrop-blur-md shadow-2xl'
                }`}
                style={{
                  width: `${editorWidth}px`,
                  minHeight: `${editorHeight}px`,
                }}
              >
                <RichInlineEditor
                  initialMarkdown={inlineText.text}
                  placeholder={
                    language === 'Türkçe'
                      ? 'Metin yazın...'
                      : 'Type text...'
                  }
                  onChange={(val) => {
                    setInlineText((prev) => (prev ? { ...prev, text: val } : null));
                    if (inlineText.elementId) {
                      useStore.getState().updateElement(inlineText.elementId, { text: val });
                    }
                  }}
                  onCommit={commitInlineText}
                  className="w-full h-full"
                  style={{
                    fontSize: `${targetFontSize}px`,
                    fontFamily: targetFontCss,
                    color: getHighContrastTextColor(inlineText.strokeColor || strokeColor, canvasBackgroundColor),
                    textAlign: inlineText.textAlign || 'center',
                    lineHeight: `${lineHeightPx}px`,
                    caretColor: isDark ? '#a5b4fc' : '#4f46e5',
                  }}
                />
              </div>
            </div>
          );
        }

        // Standard standalone text element: EXACT pixel-level alignment with Canvas rendering
        const editorWidth = Math.max(60, measured.width + 12);
        const editorHeight = Math.max(lineHeightPx, measured.height);

        return (
          <div
            className="absolute z-30 pointer-events-auto"
            style={{
              left: `${curScreen.x}px`,
              top: `${curScreen.y}px`,
              width: `${editorWidth}px`,
              height: `${editorHeight}px`,
            }}
          >
            {/* Floating Markdown & Rich Text Mini-Toolbar */}
            <div
              className={`absolute -top-11 left-0 flex items-center gap-1 px-2.5 py-1 mb-2 rounded-2xl border shadow-xl backdrop-blur-md text-xs select-none transition-all animate-in fade-in duration-150 z-40 whitespace-nowrap ${
                isDark
                  ? 'bg-[#18181f]/95 border-neutral-700 text-slate-200 shadow-black/60'
                  : 'bg-white/95 border-slate-200 text-slate-700 shadow-slate-300/50'
              }`}
              onMouseDown={(e) => e.preventDefault()}
            >
              {/* Bold */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('bold')}
                title="Kalın / Bold (Ctrl+B)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>

              {/* Italic */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('italic')}
                title="İtalik / Italic (Ctrl+I)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>

              {/* Underline */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('underline')}
                title="Altı Çizili / Underline (Ctrl+U)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>

              {/* Code badge */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('code')}
                title="Kod / Code Badge (Ctrl+E)"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Code className="w-3.5 h-3.5" />
              </button>

              <div className="w-[1px] h-3.5 bg-neutral-300 dark:bg-neutral-700 mx-0.5" />

              {/* Bullet List */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('list')}
                title="Madde İşareti / Bullet List"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <List className="w-3.5 h-3.5" />
              </button>

              {/* Numbered List */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('numbered')}
                title="Numaralı Liste / Numbered List"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>

              {/* Heading 1 */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('h1')}
                title="Başlık 1 / Heading 1"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Heading1 className="w-3.5 h-3.5" />
              </button>

              {/* Heading 2 */}
              <button
                type="button"
                onClick={() => applyMarkdownFormat('h2')}
                title="Başlık 2 / Heading 2"
                className="p-1.5 rounded-lg hover:bg-indigo-500/15 hover:text-indigo-500 transition-colors"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>

              {/* Done checkmark */}
              <button
                type="button"
                onClick={commitInlineText}
                title="Kaydet ve Kapat (Esc / Ctrl+Enter)"
                className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors ml-0.5 shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>

            <RichInlineEditor
              initialMarkdown={inlineText.text}
              placeholder={language === 'Türkçe' ? 'Metin yazın...' : 'Type text...'}
              onChange={(val) => {
                setInlineText((prev) => (prev ? { ...prev, text: val } : null));
                if (inlineText.elementId) {
                  const curEl = elements.find((el) => el.id === inlineText.elementId);
                  if (curEl) {
                    const fStr = getFontFamilyString(inlineText.fontFamily || curEl.fontFamily);
                    const explicitW = curEl.autoWidth === false ? curEl.width : undefined;
                    const autoW = curEl.autoWidth ?? true;
                    const dims = calculateSmartTextDimensions(
                      val,
                      inlineText.fontSize || curEl.fontSize || 22,
                      fStr,
                      explicitW,
                      autoW
                    );
                    useStore.getState().updateElement(inlineText.elementId, {
                      text: val,
                      width: dims.width,
                      height: dims.height,
                    });
                  }
                }
              }}
              onCommit={commitInlineText}
              autoSelect={Boolean(inlineText.elementId)}
              className="w-full h-full min-w-[30px]"
              style={{
                fontSize: `${targetFontSize}px`,
                fontFamily: targetFontCss,
                color: getHighContrastTextColor(inlineText.strokeColor || strokeColor, canvasBackgroundColor),
                textAlign: inlineText.textAlign || textAlign,
                lineHeight: `${lineHeightPx}px`,
                caretColor: isDark ? '#a5b4fc' : '#4f46e5',
                padding: 0,
                margin: 0,
              }}
            />

            {/* Selection boundary box that frames the editor with 6px padding (matching Canvas selection overlay) */}
            <div
              className={`absolute -inset-[6px] rounded-sm pointer-events-none border-[1.5px] border-dashed transition-colors ${
                isDark ? 'border-[#6965db]/80' : 'border-[#6965db]'
              }`}
            />
          </div>
        );
      })()}

      {/* Floating Image Lock / Unlock Badge when hovering */}
      {(() => {
        if (!hoveredImageId || activeTool !== 'selection') return null;
        const targetImage = elements.find((el) => el.id === hoveredImageId && el.type === 'image');
        if (!targetImage) return null;

        const minX = Math.min(targetImage.x, targetImage.x + targetImage.width);
        const minY = Math.min(targetImage.y, targetImage.y + targetImage.height);
        const screenX = minX * zoom + panX;
        const screenY = minY * zoom + panY;

        const isLocked = Boolean(targetImage.locked);

        return (
          <div
            className="absolute z-40 flex items-center pointer-events-auto transition-opacity duration-150 animate-in fade-in"
            style={{
              left: `${screenX + 8}px`,
              top: `${screenY + 8}px`,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
            }}
            onMouseEnter={() => {
              isMouseOverLockButtonRef.current = true;
            }}
            onMouseLeave={() => {
              isMouseOverLockButtonRef.current = false;
              setHoveredImageId(null);
            }}
          >
            <button
              type="button"
              id={`image-lock-btn-${targetImage.id}`}
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => handleToggleImageLock(e, targetImage.id)}
              title={
                isLocked
                  ? language === 'Türkçe'
                    ? 'Kilidi Aç (Unlock)'
                    : 'Unlock Image'
                  : language === 'Türkçe'
                    ? 'Resmi Kilitle (Lock)'
                    : 'Lock Image'
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow-lg text-xs font-medium cursor-pointer backdrop-blur-md transition-all duration-150 transform hover:scale-105 active:scale-95 select-none ${
                isLocked
                  ? 'bg-amber-500 hover:bg-amber-600 text-white ring-2 ring-white/90 dark:ring-slate-900 shadow-amber-500/40'
                  : isDark
                  ? 'bg-[#22222d]/90 hover:bg-[#2e2e3d] text-slate-100 border border-white/15 shadow-black/40'
                  : 'bg-white/95 hover:bg-white text-slate-800 border border-slate-200 shadow-slate-400/30'
              }`}
            >
              {isLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                  <span className="text-[11px] font-bold tracking-wide">
                    Locked
                  </span>
                  {language === 'Türkçe' && (
                    <span className="text-[10px] font-medium opacity-85">
                      (Kilitli)
                    </span>
                  )}
                </>
              ) : (
                <>
                  <Unlock className={`w-3.5 h-3.5 stroke-[2] ${isDark ? 'text-amber-400' : 'text-amber-500'}`} />
                  <span className="text-[11px] font-medium tracking-wide opacity-90">
                    Lock
                  </span>
                  {language === 'Türkçe' && (
                    <span className="text-[10px] font-normal opacity-75">
                      (Kilitle)
                    </span>
                  )}
                </>
              )}
            </button>
          </div>
        );
      })()}

      {/* Quick Connect & Duplicate Handles (Miro/Lucidchart-style 4-direction node cloning & connecting) */}
      {(() => {
        if (activeTool !== 'selection') return null;
        if (inlineText) return null;
        const currentSelectedIds = useStore.getState().selectedIds || [];
        if (currentSelectedIds.length > 1) return null;
        const targetId = currentSelectedIds[0] || selectedId;
        if (!targetId) return null;
        const targetEl = elements.find((el) => el.id === targetId);
        if (!targetEl || targetEl.locked) return null;
        if (!['rectangle', 'diamond', 'ellipse', 'sticky', 'checklist'].includes(targetEl.type)) return null;

        const bbox = getElementBoundingBox(targetEl);
        const screenLeft = bbox.minX * zoom + panX;
        const screenTop = bbox.minY * zoom + panY;
        const screenRight = bbox.maxX * zoom + panX;
        const screenBottom = bbox.maxY * zoom + panY;
        const screenCenterX = (screenLeft + screenRight) / 2;
        const screenCenterY = (screenTop + screenBottom) / 2;

        const handles = [
          {
            dir: 'top' as const,
            x: screenCenterX,
            y: screenTop - 20,
            title: language === 'Türkçe' ? 'Yukarı düğüm ekle ve bağla' : 'Duplicate & connect up',
            icon: ArrowUp,
          },
          {
            dir: 'right' as const,
            x: screenRight + 20,
            y: screenCenterY,
            title: language === 'Türkçe' ? 'Sağa düğüm ekle ve bağla' : 'Duplicate & connect right',
            icon: ArrowRight,
          },
          {
            dir: 'bottom' as const,
            x: screenCenterX,
            y: screenBottom + 20,
            title: language === 'Türkçe' ? 'Aşağı düğüm ekle ve bağla' : 'Duplicate & connect down',
            icon: ArrowDown,
          },
          {
            dir: 'left' as const,
            x: screenLeft - 20,
            y: screenCenterY,
            title: language === 'Türkçe' ? 'Sola düğüm ekle ve bağla' : 'Duplicate & connect left',
            icon: ArrowLeft,
          },
        ];

        return (
          <div className="pointer-events-none absolute inset-0 z-30 select-none">
            {/* 4-Direction Quick Connect & Duplicate Handles */}
            {handles.map((h) => {
              const Icon = h.icon;
              return (
                <button
                  key={h.dir}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    useStore.getState().duplicateAndConnect(targetEl.id, h.dir);
                    renderCanvas();
                  }}
                  title={h.title}
                  className={`pointer-events-auto absolute flex items-center justify-center w-6 h-6 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-md transition-all duration-150 transform hover:scale-125 active:scale-95 group ${
                    isDark
                      ? 'bg-[#22222f]/95 border-indigo-400/50 text-indigo-300 hover:bg-indigo-600 hover:text-white shadow-black/50'
                      : 'bg-white/95 border-indigo-300 text-indigo-600 hover:bg-indigo-600 hover:text-white shadow-indigo-200/50'
                  }`}
                  style={{ left: `${h.x}px`, top: `${h.y}px` }}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span className="sr-only">{h.title}</span>
                </button>
              );
            })}

            {targetEl.type === 'checklist' ? (
              /* Floating Milanote List Quick Editor Button */
              <div
                className="pointer-events-auto absolute flex items-center gap-1.5 z-40 -translate-x-1/2"
                style={{
                  left: `${screenCenterX}px`,
                  top: `${screenTop - 44}px`,
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingChecklistId(targetEl.id);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur-md transition-all duration-150 transform hover:scale-105 active:scale-95 bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-500 shadow-indigo-500/30 cursor-pointer"
                  title={language === 'Türkçe' ? 'Listeyi Düzenle (Maddeleri Yönet)' : 'Edit List (Manage Items)'}
                >
                  <CheckSquare className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span className="text-[11px]">{language === 'Türkçe' ? 'Listeyi Düzenle' : 'Edit List'}</span>
                </button>
              </div>
            ) : (
              /* Floating Shape Morph (Change Shape) Button & Dropdown */
              <div
                className="pointer-events-auto absolute flex flex-col items-center z-40 -translate-x-1/2"
                style={{
                  left: `${screenCenterX}px`,
                  top: `${screenTop - 48}px`,
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsShapeMorphOpen((prev) => !prev);
                  }}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-lg backdrop-blur-md transition-all duration-150 transform hover:scale-105 active:scale-95 cursor-pointer ${
                    isShapeMorphOpen
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-indigo-500/40'
                      : isDark
                      ? 'bg-[#1e1e28]/95 border-[#383848] text-slate-200 hover:text-white hover:bg-[#282838]'
                      : 'bg-white/95 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-slate-300/50'
                  }`}
                  title={
                    language === 'Türkçe'
                      ? 'Şekli Değiştir (Farklı şekle dönüştür)'
                      : 'Change Shape (Morph into another shape)'
                  }
                >
                  <ShapeIcon
                    shapeId={getMatchingShapeId(targetEl)}
                    className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400"
                  />
                  <span className="text-[11px]">
                    {language === 'Türkçe' ? 'Şekli Değiştir' : 'Change Shape'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${
                      isShapeMorphOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Floating Morph Popover */}
                {isShapeMorphOpen && (
                  <div
                    className="absolute top-full mt-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <ShapeMorphPicker
                      onSelect={() => {
                        setIsShapeMorphOpen(false);
                        renderCanvas();
                      }}
                      compact
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Floating Context Menu */}
      {contextMenu && (() => {
        const state = useStore.getState();
        const activeIds =
          state.selectedIds && state.selectedIds.length > 0
            ? state.selectedIds
            : state.selectedId
            ? [state.selectedId]
            : [];
        const hasSelection = activeIds.length > 0;
        const canGroupSelection = activeIds.length > 1;
        const canUngroupSelection = state.elements.some(
          (el) => activeIds.includes(el.id) && el.groupIds && el.groupIds.length > 0
        );
        const selectedEls = state.elements.filter((el) => activeIds.includes(el.id));
        const allLocked = selectedEls.length > 0 && selectedEls.every((el) => el.locked);

        return (
          <div
            ref={contextMenuRef}
            className={`fixed z-50 py-1 rounded-xl shadow-2xl border text-xs min-w-[190px] animate-in fade-in zoom-in-95 duration-100 ${
              isDark
                ? 'bg-[#23232f] border-slate-700/80 text-slate-200 shadow-black/60'
                : 'bg-white border-slate-200 text-slate-800 shadow-slate-400/40'
            }`}
            style={{
              left: `${Math.min(contextMenu.x, window.innerWidth - 200)}px`,
              top: `${Math.min(contextMenu.y, window.innerHeight - 300)}px`,
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            {/* Group */}
            <button
              type="button"
              disabled={!canGroupSelection}
              onClick={() => {
                useStore.getState().groupSelected();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !canGroupSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <Group className="w-3.5 h-3.5 text-indigo-400" />
                {language === 'Türkçe' ? 'Grupla' : 'Group'}
              </span>
              <span className="text-[10px] text-slate-400">Ctrl+G</span>
            </button>

            {/* Ungroup */}
            <button
              type="button"
              disabled={!canUngroupSelection}
              onClick={() => {
                useStore.getState().ungroupSelected();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !canUngroupSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <Ungroup className="w-3.5 h-3.5 text-indigo-400" />
                {language === 'Türkçe' ? 'Grubu Dağıt' : 'Ungroup'}
              </span>
              <span className="text-[10px] text-slate-400">Ctrl+Shift+G</span>
            </button>

            <div
              className={`my-1 border-t ${
                isDark ? 'border-slate-700/60' : 'border-slate-100'
              }`}
            />

            {/* Copy */}
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => {
                useStore.getState().copySelected();
                setContextMenu(null);
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !hasSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                {language === 'Türkçe' ? 'Kopyala' : 'Copy'}
              </span>
              <span className="text-[10px] text-slate-400">Ctrl+C</span>
            </button>

            {/* Duplicate */}
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => {
                duplicateSelected();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !hasSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <CopyPlus className="w-3.5 h-3.5 text-slate-400" />
                {language === 'Türkçe' ? 'Çoğalt' : 'Duplicate'}
              </span>
              <span className="text-[10px] text-slate-400">Ctrl+D</span>
            </button>

            {/* Change Shape (Şekli Değiştir) */}
            {selectedEls.some(
              (el) =>
                ['rectangle', 'diamond', 'ellipse', 'sticky'].includes(el.type) ||
                Boolean(el.customShape)
            ) && (
              <button
                type="button"
                onClick={() => {
                  setIsShapeMorphOpen(true);
                  setContextMenu(null);
                }}
                className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                  isDark ? 'hover:bg-slate-700/60 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <ShapeIcon
                    shapeId={getMatchingShapeId(selectedEls[0])}
                    className="w-3.5 h-3.5 text-indigo-500"
                  />
                  {language === 'Türkçe' ? 'Şekli Değiştir...' : 'Change Shape...'}
                </span>
                <span className="text-[10px] text-slate-400">Alt+S</span>
              </button>
            )}

            {/* Milanote Checklist Quick Actions */}
            {selectedEls.some((el) => el.type === 'checklist') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const checklistEl = selectedEls.find((el) => el.type === 'checklist');
                    if (checklistEl) {
                      setEditingChecklistId(checklistEl.id);
                    }
                    setContextMenu(null);
                  }}
                  className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                    isDark ? 'hover:bg-slate-700/60 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-500" />
                    {language === 'Türkçe' ? 'Listeyi Düzenle...' : 'Edit List...'}
                  </span>
                  <span className="text-[10px] text-slate-400">Çift Tık</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const checklistEl = selectedEls.find((el) => el.type === 'checklist');
                    if (checklistEl) {
                      useStore.getState().addChecklistItem(checklistEl.id, 'Yeni madde');
                      renderCanvas();
                    }
                    setContextMenu(null);
                  }}
                  className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                    isDark ? 'hover:bg-slate-700/60 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                    {language === 'Türkçe' ? 'Yeni Madde Ekle' : 'Add Item'}
                  </span>
                </button>
              </>
            )}

            <div
              className={`my-1 border-t ${
                isDark ? 'border-slate-700/60' : 'border-slate-100'
              }`}
            />

            {/* Bring to Front */}
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => {
                useStore.getState().bringToFront();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !hasSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <ArrowUpToLine className="w-3.5 h-3.5 text-slate-400" />
                {language === 'Türkçe' ? 'En Öne Getir' : 'Bring to Front'}
              </span>
            </button>

            {/* Send to Back */}
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => {
                useStore.getState().sendToBack();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !hasSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <ArrowDownToLine className="w-3.5 h-3.5 text-slate-400" />
                {language === 'Türkçe' ? 'En Arkaya Gönder' : 'Send to Back'}
              </span>
            </button>

            <div
              className={`my-1 border-t ${
                isDark ? 'border-slate-700/60' : 'border-slate-100'
              }`}
            />

            {/* Lock / Unlock */}
            <button
              type="button"
              disabled={!hasSelection}
              onClick={() => {
                useStore.getState().toggleLockSelected();
                setContextMenu(null);
                renderCanvas();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between text-left transition-colors ${
                !hasSelection
                  ? 'opacity-40 cursor-not-allowed'
                  : isDark
                  ? 'hover:bg-slate-700/60'
                  : 'hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {allLocked ? (
                  <Unlock className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                )}
                {allLocked
                  ? language === 'Türkçe'
                    ? 'Kilidi Aç'
                    : 'Unlock'
                  : language === 'Türkçe'
                  ? 'Kilitle'
                  : 'Lock'}
              </span>
            </button>

            {/* Delete (Deactivated in right-click context menu per user request) */}
            <button
              type="button"
              disabled={true}
              aria-disabled="true"
              className="w-full px-3 py-1.5 flex items-center justify-between text-left opacity-40 cursor-not-allowed text-slate-400 dark:text-slate-500 pointer-events-none select-none"
              title={language === 'Türkçe' ? 'Sağ tıkta silme özelliği deaktif' : 'Delete disabled in right-click menu'}
            >
              <span className="flex items-center gap-2 font-medium">
                <Trash2 className="w-3.5 h-3.5" />
                {language === 'Türkçe' ? 'Sil' : 'Delete'}
              </span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Del</span>
            </button>
          </div>
        );
      })()}

      {/* Floating Eraser Cursor with movement-direction rotation (50% scale, theme-contrast inner fill) */}
      {activeTool === 'eraser' && !isSpacePressed && (
        <div
          ref={eraserCursorContainerRef}
          className="pointer-events-none absolute top-0 left-0 z-40 transition-opacity duration-150"
          style={{
            opacity: 0,
            width: 49,
            height: 42,
            marginLeft: -24.5,
            marginTop: -21,
            willChange: 'transform',
          }}
        >
          <div
            ref={eraserCursorRotatorRef}
            className="w-full h-full flex items-center justify-center"
            style={{
              transformOrigin: '50% 50%',
              transition: 'transform 0.12s cubic-bezier(0.2, 0.9, 0.3, 1)',
              willChange: 'transform',
            }}
          >
            <div
              style={{
                transform: 'scale(0.3)',
                transformOrigin: 'center center',
              }}
              className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
            >
              <EraserIcon className="w-[49px] h-[42px]" />
            </div>
          </div>
        </div>
      )}

      {/* Real-time Remote Collaborators Live Cursors & Selections Overlay */}
      <RemoteCursors />

      {/* Milanote List Modal Editor */}
      {editingChecklistId && (() => {
        const checklistElement = elements.find((el) => el.id === editingChecklistId);
        if (!checklistElement) return null;
        return (
          <MilanoteListEditor
            element={checklistElement}
            onClose={() => setEditingChecklistId(null)}
          />
        );
      })()}
    </div>
  );
};
