import { create } from 'zustand';
import {
  CanvasElement,
  CanvasState,
  Tool,
  ThemeMode,
  PresetToolId,
  ToolPresetValues,
  ToolPresetsMap,
  Collaborator,
  ElementType,
  EdgeType,
  ChecklistItem,
  ChecklistStyle,
  MouseWheelSettings,
  WheelMode,
  CustomFont,
} from '../types';
import {
  getSavedCustomFonts,
  saveCustomFonts,
  registerCustomFont,
  initCustomFonts,
} from '../utils/customFontUtils';
import {
  collaborationManager,
  getMyCollaboratorId,
  getMyCollaboratorName,
  getMyCollaboratorColor,
  saveMyCollaboratorProfile,
} from '../services/collaborationService';
import {
  getElbowPoints,
  measureTextDimensions,
  getFontFamilyString,
  updateBoundArrows,
  getElementsInsideFrame,
  getElementBoundingBox,
} from '../utils/mathUtils';
import { calculateStickyMinHeight } from '../utils/renderElement';
import { calculateChecklistMinHeight, DEFAULT_CHECKLIST_ITEMS } from '../utils/checklistUtils';
import { getDefaultKeybindingsMap } from '../utils/keyboardUtils';
import { measureFormattedMarkdownDimensions, calculateSmartTextDimensions } from '../utils/markdownCanvasUtils';

export const LIGHT_CANVAS_BG_PRESETS = [
  '#ffffff',
  '#f8f9fa',
  '#edf2f7',
  '#fff9db',
  '#faedeb',
];

export const DARK_CANVAS_BG_PRESETS = [
  '#121212',
  '#1e1e1e',
  '#1a202c',
  '#272315',
  '#271818',
];

const MAX_HISTORY = 50;

let memoryClipboard: CanvasElement[] = [];

export const setMemoryClipboard = (elements: CanvasElement[]): void => {
  if (!elements || elements.length === 0) return;
  const cloned = JSON.parse(JSON.stringify(elements));
  memoryClipboard = cloned;
  try {
    localStorage.setItem('cizim_clipboard', JSON.stringify(cloned));
  } catch {}
};

export const getMemoryClipboard = (): CanvasElement[] => {
  if (memoryClipboard && memoryClipboard.length > 0) {
    return memoryClipboard;
  }
  try {
    const saved = localStorage.getItem('cizim_clipboard');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return [];
};

const loadInitialToolPresets = (): ToolPresetsMap => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('cizim_tool_presets');
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to load tool presets:', err);
  }
  return {};
};

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'system';
  try {
    const saved = localStorage.getItem('excalidraw_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved as ThemeMode;
    }
  } catch {}
  return 'system';
};

const getInitialTextColorLight = (): string => {
  if (typeof window === 'undefined') return '#1e293b';
  try {
    return localStorage.getItem('excalidraw_text_color_light') || '#1e293b';
  } catch {}
  return '#1e293b';
};

const getInitialTextColorDark = (): string => {
  if (typeof window === 'undefined') return '#f8fafc';
  try {
    return localStorage.getItem('excalidraw_text_color_dark') || '#f8fafc';
  } catch {}
  return '#f8fafc';
};

const getInitialShowGrid = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('cizim_show_grid') === 'true';
  } catch {}
  return false;
};

const getInitialSnapToGrid = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem('cizim_snap_to_grid') === 'true';
  } catch {}
  return false;
};

const getInitialSmartGuides = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const saved = localStorage.getItem('cizim_smart_guides');
    if (saved !== null) return saved === 'true';
  } catch {}
  return false;
};

const getInitialGridSize = (): number => {
  if (typeof window === 'undefined') return 20;
  try {
    const saved = localStorage.getItem('cizim_grid_size');
    if (saved) {
      const parsed = parseInt(saved, 10);
      if ([10, 20, 40].includes(parsed)) return parsed;
    }
  } catch {}
  return 20;
};

export const DEFAULT_LIGHT_STROKE_COLORS = [
  // Satır 1 (5 renk)
  '#1e293b', // Slate / Siyah
  '#64748b', // Gri
  '#ef4444', // Kırmızı
  '#f97316', // Turuncu
  '#eab308', // Sarı / Kehribar
  // Satır 2 (5 renk)
  '#10b981', // Zümrüt Yeşili
  '#06b6d4', // Camgöbeği
  '#3b82f6', // Mavi
  '#6366f1', // İndigo / Mor
  '#a855f7', // Menekşe / Pembe
];

export const DEFAULT_DARK_STROKE_COLORS = [
  // Satır 1 (5 renk)
  '#f8fafc', // Beyaz
  '#94a3b8', // Açık Gri
  '#f87171', // Açık Kırmızı
  '#fb923c', // Açık Turuncu
  '#fde047', // Açık Sarı
  // Satır 2 (5 renk)
  '#34d399', // Açık Yeşil
  '#22d3ee', // Açık Camgöbeği
  '#60a5fa', // Açık Mavi
  '#818cf8', // Açık İndigo
  '#c084fc', // Açık Menekşe
];

export const DEFAULT_BG_COLORS = [
  '#f1f5f9', // Slate tonu
  '#fee2e2', // Kırmızı tonu
  '#dcfce7', // Yeşil tonu
  '#e0e7ff', // İndigo tonu
  '#fef9c3', // Sarı tonu
];

const STORAGE_STROKE_LIGHT = 'excalidraw_stroke_palette_light';
const STORAGE_STROKE_DARK = 'excalidraw_stroke_palette_dark';
const STORAGE_BG = 'excalidraw_bg_palette';

const getInitialStrokePaletteLight = (): string[] => {
  if (typeof window === 'undefined') return DEFAULT_LIGHT_STROKE_COLORS;
  try {
    const saved = localStorage.getItem(STORAGE_STROKE_LIGHT);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 10) return parsed;
    }
  } catch {}
  return DEFAULT_LIGHT_STROKE_COLORS;
};

const getInitialStrokePaletteDark = (): string[] => {
  if (typeof window === 'undefined') return DEFAULT_DARK_STROKE_COLORS;
  try {
    const saved = localStorage.getItem(STORAGE_STROKE_DARK);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length === 10) return parsed;
    }
  } catch {}
  return DEFAULT_DARK_STROKE_COLORS;
};

const getInitialBgPalette = (): string[] => {
  if (typeof window === 'undefined') return DEFAULT_BG_COLORS;
  try {
    const saved = localStorage.getItem(STORAGE_BG);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (parsed.length === 5) return parsed;
        if (parsed.length > 5) return parsed.slice(0, 5);
        return [...parsed, ...DEFAULT_BG_COLORS.slice(parsed.length)];
      }
    }
  } catch {}
  return DEFAULT_BG_COLORS;
};

const initialTheme = getInitialTheme();
const initialTextColorLight = getInitialTextColorLight();
const initialTextColorDark = getInitialTextColorDark();
const initialStrokePaletteLight = getInitialStrokePaletteLight();
const initialStrokePaletteDark = getInitialStrokePaletteDark();
const initialBgPalette = getInitialBgPalette();

export const computeIsDarkTheme = (theme: ThemeMode): boolean => {
  if (theme === 'dark') return true;
  if (theme === 'system') {
    return (
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  }
  return false;
};

const initialIsDark = computeIsDarkTheme(initialTheme);

// Synchronize dark class to <html> immediately upon store initialization
if (typeof document !== 'undefined') {
  if (initialIsDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

const getInitialShowMinimap = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem('cizim_show_minimap');
    if (saved !== null) return saved === 'true';
  } catch {}
  return true;
};

const getInitialAutoShapeRecognition = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem('cizim_auto_shape_rec');
    if (saved !== null) return saved === 'true';
  } catch {}
  return true;
};

const getInitialKeybindings = (): Record<string, string[]> => {
  const defaults = getDefaultKeybindingsMap();
  if (typeof window === 'undefined') return defaults;
  try {
    const saved = localStorage.getItem('cizim_keybindings');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...defaults, ...parsed };
        // User request: eraser command must ONLY be active with Delete, never '0' or 'e'
        if (
          merged['tool-eraser'] &&
          (merged['tool-eraser'].includes('E') ||
            merged['tool-eraser'].includes('e') ||
            merged['tool-eraser'].includes('0'))
        ) {
          merged['tool-eraser'] = ['Delete'];
        }
        return merged;
      }
    }
  } catch {}
  return defaults;
};

export const DEFAULT_MOUSE_WHEEL_SETTINGS: MouseWheelSettings = {
  wheelMode: 'zoom', // 'zoom' (wheel directly zooms) | 'pan' (wheel pans, ctrl+wheel zooms)
  zoomSpeed: 1.0, // multiplier 0.2x to 3.0x
  preventSlowScrollStall: true, // fix stall/freeze on slow, high-precision mouse wheel scrolls
  pinchZoomSensitivity: 1.0, // trackpad pinch & ctrl+wheel multiplier (0.2x to 3.0x)
  invertZoomDirection: false, // false: roll up zooms in; true: roll up zooms out
  smoothZoom: true, // fluid progressive zooming
  maxZoomLimit: 30, // Default up to 3000% (30x, configurable up to 5000% / 50x)
};

const getInitialMouseWheelSettings = (): MouseWheelSettings => {
  if (typeof window === 'undefined') return DEFAULT_MOUSE_WHEEL_SETTINGS;
  try {
    const raw = localStorage.getItem('cizim_mouse_wheel_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_MOUSE_WHEEL_SETTINGS,
          ...parsed,
        };
      }
    }
  } catch {}
  return DEFAULT_MOUSE_WHEEL_SETTINGS;
};

export const adaptElementsForTheme = (
  elements: CanvasElement[],
  isDark: boolean,
  targetTextColor: string,
  prevTextColor?: string
): CanvasElement[] => {
  const isLightMonochrome = (c: string) =>
    c === '#f8fafc' ||
    c === '#ffffff' ||
    c === '#fff' ||
    c === '#f1f5f9' ||
    c === '#e2e8f0' ||
    c === '#f8f9fa';

  const isDarkMonochrome = (c: string) =>
    c === '#1e293b' ||
    c === '#000000' ||
    c === '#1e1e1e' ||
    c === '#334155' ||
    c === '#0f172a' ||
    c === '#18181b';

  return elements.map((el) => {
    // 1. Text elements: strokeColor is the text color
    if (el.type === 'text') {
      const c = el.strokeColor?.trim().toLowerCase();
      if (
        !c ||
        c === 'transparent' ||
        (isDark && isDarkMonochrome(c)) ||
        (!isDark && isLightMonochrome(c)) ||
        (prevTextColor && c === prevTextColor.toLowerCase())
      ) {
        return { ...el, strokeColor: targetTextColor };
      }
      return el;
    }

    // 2. Shapes (rectangle, diamond, ellipse, etc.):
    // If stroke color is monochrome or previous theme text/stroke color, contrast it for the new theme
    let newStroke = el.strokeColor;
    const strokeLower = el.strokeColor?.trim().toLowerCase();
    if (strokeLower) {
      if (
        (isDark && isDarkMonochrome(strokeLower)) ||
        (!isDark && isLightMonochrome(strokeLower)) ||
        (prevTextColor && strokeLower === prevTextColor.toLowerCase())
      ) {
        newStroke = targetTextColor;
      }
    }

    // If background fill color is monochrome solid/tint (e.g. white vs dark background), contrast it
    let newBg = el.backgroundColor;
    const bgLower = el.backgroundColor?.trim().toLowerCase();
    if (bgLower && bgLower !== 'transparent') {
      if (isDark && isLightMonochrome(bgLower)) {
        newBg = '#1e1e24';
      } else if (!isDark && (isDarkMonochrome(bgLower) || bgLower === '#1e1e24')) {
        newBg = '#ffffff';
      }
    }

    if (newStroke !== el.strokeColor || newBg !== el.backgroundColor) {
      return {
        ...el,
        strokeColor: newStroke,
        backgroundColor: newBg,
      };
    }

    return el;
  });
};

export const adaptTextElementsForTheme = adaptElementsForTheme;

const initialElementsRaw: CanvasElement[] = [
  {
    id: 'welcome-rect',
    type: 'rectangle',
    x: 80,
    y: 120,
    width: 220,
    height: 140,
    strokeColor: '#4f46e5',
    backgroundColor: '#e0e7ff',
    strokeWidth: 2,
    roughness: 1.2,
    seed: 142857,
    fillStyle: 'hachure',
    edgeType: 'round',
  },
  {
    id: 'welcome-diamond',
    type: 'diamond',
    x: 350,
    y: 110,
    width: 160,
    height: 160,
    strokeColor: '#d97706',
    backgroundColor: '#fef3c7',
    strokeWidth: 2,
    roughness: 1.2,
    seed: 456789,
    fillStyle: 'hachure',
    edgeType: 'round',
  },
  {
    id: 'welcome-ellipse',
    type: 'ellipse',
    x: 560,
    y: 120,
    width: 180,
    height: 140,
    strokeColor: '#059669',
    backgroundColor: '#d1fae5',
    strokeWidth: 2,
    roughness: 1.4,
    seed: 285714,
    fillStyle: 'hachure',
  },
  {
    id: 'welcome-arrow',
    type: 'arrow',
    x: 300,
    y: 190,
    width: 50,
    height: 0,
    strokeColor: '#dc2626',
    backgroundColor: 'transparent',
    strokeWidth: 2.5,
    roughness: 1,
    seed: 357913,
  },
  {
    id: 'welcome-text',
    type: 'text',
    x: 100,
    y: 300,
    width: 200,
    height: 36,
    strokeColor: initialIsDark ? initialTextColorDark : initialTextColorLight,
    backgroundColor: 'transparent',
    strokeWidth: 2,
    roughness: 1,
    seed: 888888,
    text: 'Hand-Drawn Whiteboard',
    fontSize: 24,
  },
];

const targetInitTextColor = initialIsDark ? initialTextColorDark : initialTextColorLight;
const prevInitTextColor = initialIsDark ? initialTextColorLight : initialTextColorDark;
const initialElements = adaptTextElementsForTheme(
  initialElementsRaw,
  initialIsDark,
  targetInitTextColor,
  prevInitTextColor
);

export const useStore = create<CanvasState>((set, get) => ({
  elements: initialElements,
  selectedId: null,
  selectedIds: [],
  activeTool: 'selection',
  isToolLocked: true,
  zoom: 1,
  panX: 0,
  panY: 0,

  theme: initialTheme,
  canvasBackgroundColor: initialIsDark ? '#121212' : '#ffffff',
  language: 'English',
  isShortcutsModalOpen: false,
  setIsShortcutsModalOpen: (open: boolean) => set({ isShortcutsModalOpen: open }),

  // Grid and Snapping
  showGrid: getInitialShowGrid(),
  snapToGrid: getInitialSnapToGrid(),
  gridSize: getInitialGridSize(),
  setShowGrid: (show) =>
    set((state) => {
      const next = typeof show === 'function' ? show(state.showGrid) : show;
      try {
        localStorage.setItem('cizim_show_grid', String(next));
      } catch {}
      return { showGrid: next };
    }),
  setSnapToGrid: (snap) =>
    set((state) => {
      const next = typeof snap === 'function' ? snap(state.snapToGrid) : snap;
      try {
        localStorage.setItem('cizim_snap_to_grid', String(next));
      } catch {}
      const nextShowGrid = next ? true : state.showGrid;
      try {
        localStorage.setItem('cizim_show_grid', String(nextShowGrid));
      } catch {}
      return { snapToGrid: next, showGrid: nextShowGrid };
    }),
  setGridSize: (size) =>
    set(() => {
      try {
        localStorage.setItem('cizim_grid_size', String(size));
      } catch {}
      return { gridSize: size };
    }),
  toggleGrid: () =>
    set((state) => {
      const next = !state.showGrid;
      try {
        localStorage.setItem('cizim_show_grid', String(next));
      } catch {}
      return { showGrid: next };
    }),
  toggleSnapToGrid: () =>
    set((state) => {
      const next = !state.snapToGrid;
      try {
        localStorage.setItem('cizim_snap_to_grid', String(next));
      } catch {}
      const nextShowGrid = next ? true : state.showGrid;
      try {
        localStorage.setItem('cizim_show_grid', String(nextShowGrid));
      } catch {}
      return { snapToGrid: next, showGrid: nextShowGrid };
    }),

  // Smart Guides
  smartGuides: getInitialSmartGuides(),
  setSmartGuides: (enabled) =>
    set((state) => {
      const next = typeof enabled === 'function' ? enabled(state.smartGuides) : enabled;
      try {
        localStorage.setItem('cizim_smart_guides', String(next));
      } catch {}
      return { smartGuides: next };
    }),
  toggleSmartGuides: () =>
    set((state) => {
      const next = !state.smartGuides;
      try {
        localStorage.setItem('cizim_smart_guides', String(next));
      } catch {}
      return { smartGuides: next };
    }),

  // Shape Templates & Flowchart Library Panel
  isShapePanelOpen: false,
  setIsShapePanelOpen: (open: boolean) => set({ isShapePanelOpen: open }),
  toggleShapePanel: () => set((state) => ({ isShapePanelOpen: !state.isShapePanelOpen })),

  // Home Screen Dashboard (Recent Projects)
  isHomeScreenOpen: true,
  setIsHomeScreenOpen: (open: boolean) => set({ isHomeScreenOpen: open }),
  isPropertiesPanelHidden: true,
  setIsPropertiesPanelHidden: (hidden: boolean) => set({ isPropertiesPanelHidden: hidden }),

  // Main Hamburger Menu (closing properties panel when menu is opened)
  isMainMenuOpen: false,
  setIsMainMenuOpen: (open: boolean) =>
    set({
      isMainMenuOpen: open,
      ...(open ? { isPropertiesPanelHidden: true } : {}),
    }),
  toggleMainMenu: () =>
    set((state) => {
      const next = !state.isMainMenuOpen;
      return {
        isMainMenuOpen: next,
        ...(next ? { isPropertiesPanelHidden: true } : {}),
      };
    }),

  // Project Version History & Snapshots
  isVersionHistoryOpen: false,
  setIsVersionHistoryOpen: (open: boolean) => set({ isVersionHistoryOpen: open }),
  toggleVersionHistory: () => set((state) => ({ isVersionHistoryOpen: !state.isVersionHistoryOpen })),
  previewVersion: null,
  setPreviewVersion: (version) => set({ previewVersion: version }),
  activeProjectId: 'default-project',
  setActiveProjectId: (id: string) => set({ activeProjectId: id }),

  // Excalidraw List & Layers Overlay
  isListOverlayOpen: false,
  setIsListOverlayOpen: (open: boolean) => set({ isListOverlayOpen: open }),
  toggleListOverlay: () => set((state) => ({ isListOverlayOpen: !state.isListOverlayOpen })),

  // Mouse Wheel & Zoom Settings
  mouseWheelSettings: getInitialMouseWheelSettings(),
  setMouseWheelSettings: (settings) =>
    set((state) => {
      const next =
        typeof settings === 'function'
          ? settings(state.mouseWheelSettings)
          : { ...state.mouseWheelSettings, ...settings };
      try {
        localStorage.setItem('cizim_mouse_wheel_settings', JSON.stringify(next));
      } catch {}
      return { mouseWheelSettings: next };
    }),
  resetMouseWheelSettings: () => {
    try {
      localStorage.removeItem('cizim_mouse_wheel_settings');
    } catch {}
    set({ mouseWheelSettings: DEFAULT_MOUSE_WHEEL_SETTINGS });
  },
  isMouseWheelSettingsOpen: false,
  setIsMouseWheelSettingsOpen: (open: boolean) => set({ isMouseWheelSettingsOpen: open }),
  toggleMouseWheelSettings: () =>
    set((state) => ({ isMouseWheelSettingsOpen: !state.isMouseWheelSettingsOpen })),

  // Minimap & Navigation
  showMinimap: getInitialShowMinimap(),
  toggleMinimap: () =>
    set((state) => {
      const next = !state.showMinimap;
      try {
        localStorage.setItem('cizim_show_minimap', String(next));
      } catch {}
      return { showMinimap: next };
    }),
  setShowMinimap: (show: boolean) => {
    try {
      localStorage.setItem('cizim_show_minimap', String(show));
    } catch {}
    set({ showMinimap: show });
  },

  // Smart Drawing & Shape Recognition
  autoShapeRecognition: getInitialAutoShapeRecognition(),
  toggleAutoShapeRecognition: () =>
    set((state) => {
      const next = !state.autoShapeRecognition;
      try {
        localStorage.setItem('cizim_auto_shape_rec', String(next));
      } catch {}
      return { autoShapeRecognition: next };
    }),

  // Real-Time Multi-User Collaboration
  activeRoomId: null,
  isCollaborating: false,
  collaboratorName: getMyCollaboratorName(),
  collaboratorColor: getMyCollaboratorColor(),
  collaborators: [] as Collaborator[],
  isCollaborationModalOpen: false,
  setIsCollaborationModalOpen: (open: boolean) => set({ isCollaborationModalOpen: open }),
  setCollaboratorName: (name: string) => {
    set({ collaboratorName: name });
    saveMyCollaboratorProfile(name, get().collaboratorColor);
  },
  setCollaboratorColor: (color: string) => {
    set({ collaboratorColor: color });
    saveMyCollaboratorProfile(get().collaboratorName, color);
  },
  setActiveRoomId: (roomId: string | null) =>
    set({ activeRoomId: roomId, isCollaborating: Boolean(roomId) }),
  setCollaborators: (collaborators: Collaborator[]) => set({ collaborators }),
  applyRemoteElements: (remoteElements: CanvasElement[]) => {
    const merged = collaborationManager.mergeElements(remoteElements, get().elements);
    set({ elements: merged });
  },

  currentSceneTitle: 'NewScene',
  setCurrentSceneTitle: (title: string) => set({ currentSceneTitle: title }),
  currentSceneLocation: 'C:\\Projeler\\Whiteboard\\NewScene.json',
  setCurrentSceneLocation: (location: string) => set({ currentSceneLocation: location }),

  keybindings: getInitialKeybindings(),
  updateKeybinding: (id: string, keys: string[]) => {
    set((state) => {
      const updated = { ...state.keybindings, [id]: keys };
      try {
        localStorage.setItem('cizim_keybindings', JSON.stringify(updated));
      } catch {}
      return { keybindings: updated };
    });
  },
  resetKeybindings: () => {
    const defaults = getDefaultKeybindingsMap();
    try {
      localStorage.removeItem('cizim_keybindings');
    } catch {}
    set({ keybindings: defaults });
  },
  resetKeybinding: (id: string) => {
    set((state) => {
      const defaults = getDefaultKeybindingsMap();
      const updated = { ...state.keybindings, [id]: defaults[id] || [] };
      try {
        localStorage.setItem('cizim_keybindings', JSON.stringify(updated));
      } catch {}
      return { keybindings: updated };
    });
  },

  textColorLight: initialTextColorLight,
  textColorDark: initialTextColorDark,

  strokePaletteLight: initialStrokePaletteLight,
  strokePaletteDark: initialStrokePaletteDark,
  bgPalette: initialBgPalette,

  strokeColor: initialIsDark ? initialTextColorDark : initialTextColorLight,
  backgroundColor: 'transparent',
  strokeWidth: 2,
  roughness: 1.2,
  strokeStyle: 'solid',
  arrowType: 'elbow',
  arrowheadStart: 'none',
  arrowheadEnd: 'arrow',
  fillStyle: 'hachure',
  fontSize: 22,
  fontFamily: 'caveat',
  customFonts: getSavedCustomFonts(),
  isFontManagerOpen: false,
  textAlign: 'left',
  bold: false,
  italic: false,
  underline: false,
  textHighlight: 'transparent',
  verticalAlign: 'middle',
  lineHeight: 1.35,
  opacity: 100,
  edgeType: 'round',

  history: [initialElements],
  historyIndex: 0,

  // Auto-sync configuration and state
  autoSyncEnabled:
    typeof window !== 'undefined'
      ? localStorage.getItem('cizim_autosync_enabled') === 'true'
      : false,
  autoSyncTargetType:
    typeof window !== 'undefined'
      ? ((localStorage.getItem('cizim_autosync_target_type') as any) || 'none')
      : 'none',
  autoSyncTargetName:
    typeof window !== 'undefined'
      ? localStorage.getItem('cizim_autosync_target_name')
      : null,
  autoSyncWebhookUrl:
    typeof window !== 'undefined'
      ? localStorage.getItem('cizim_autosync_webhook_url') || ''
      : '',
  autoSyncStatus: 'idle',
  autoSyncLastTime: null,
  autoSyncLastError: null,

  setAutoSyncConfig: (config) => {
    if (typeof window !== 'undefined') {
      if (config.enabled !== undefined) {
        localStorage.setItem('cizim_autosync_enabled', String(config.enabled));
      }
      if (config.targetType !== undefined) {
        localStorage.setItem('cizim_autosync_target_type', config.targetType);
      }
      if (config.targetName !== undefined) {
        if (config.targetName) {
          localStorage.setItem('cizim_autosync_target_name', config.targetName);
        } else {
          localStorage.removeItem('cizim_autosync_target_name');
        }
      }
      if (config.webhookUrl !== undefined) {
        localStorage.setItem('cizim_autosync_webhook_url', config.webhookUrl);
      }
    }
    set((prev) => ({
      autoSyncEnabled: config.enabled !== undefined ? config.enabled : prev.autoSyncEnabled,
      autoSyncTargetType:
        config.targetType !== undefined ? config.targetType : prev.autoSyncTargetType,
      autoSyncTargetName:
        config.targetName !== undefined ? config.targetName : prev.autoSyncTargetName,
      autoSyncWebhookUrl:
        config.webhookUrl !== undefined ? config.webhookUrl : prev.autoSyncWebhookUrl,
    }));
  },

  setAutoSyncStatus: (status, time = null, error = null) => {
    set({
      autoSyncStatus: status,
      autoSyncLastTime: time !== undefined ? time : get().autoSyncLastTime,
      autoSyncLastError: error,
    });
  },

  setTheme: (newTheme: ThemeMode) => {
    const currentBg = get().canvasBackgroundColor;
    const currentStroke = get().strokeColor;
    const textColorLight = get().textColorLight;
    const textColorDark = get().textColorDark;
    const activeTool = get().activeTool;
    const elements = get().elements;

    try {
      localStorage.setItem('excalidraw_theme', newTheme);
    } catch {}

    const isDark = computeIsDarkTheme(newTheme);
    const targetTextColor = isDark ? textColorDark : textColorLight;
    const prevTextColor = isDark ? textColorLight : textColorDark;

    // Adapt text elements that were using the previous theme's text color or default contrast
    const updatedElements = adaptTextElementsForTheme(
      elements,
      isDark,
      targetTextColor,
      prevTextColor
    );

    if (isDark) {
      document.documentElement.classList.add('dark');
      const isCurrentBgLight =
        LIGHT_CANVAS_BG_PRESETS.includes(currentBg.toLowerCase()) ||
        currentBg === '#ffffff' ||
        currentBg === '#fff';

      const nextBg = isCurrentBgLight ? '#121212' : currentBg;
      const nextStroke =
        activeTool === 'text'
          ? targetTextColor
          : currentStroke === '#1e293b' ||
            currentStroke === '#000000' ||
            currentStroke === '#0f172a' ||
            currentStroke === '#18181b' ||
            currentStroke === prevTextColor
          ? targetTextColor
          : currentStroke;

      set({
        theme: newTheme,
        canvasBackgroundColor: nextBg,
        strokeColor: nextStroke,
        elements: updatedElements,
      });
    } else {
      document.documentElement.classList.remove('dark');
      const isCurrentBgDark =
        DARK_CANVAS_BG_PRESETS.includes(currentBg.toLowerCase()) ||
        currentBg === '#121212' ||
        currentBg === '#000000' ||
        currentBg === '#1e1e1e';

      const nextBg = isCurrentBgDark ? '#ffffff' : currentBg;
      const nextStroke =
        activeTool === 'text'
          ? targetTextColor
          : currentStroke === '#f8fafc' ||
            currentStroke === '#ffffff' ||
            currentStroke === '#fff' ||
            currentStroke === prevTextColor
          ? targetTextColor
          : currentStroke;

      set({
        theme: newTheme,
        canvasBackgroundColor: nextBg,
        strokeColor: nextStroke,
        elements: updatedElements,
      });
    }
  },

  setCanvasBackgroundColor: (color: string) => {
    set({ canvasBackgroundColor: color });
  },

  setLanguage: (lang: string) => {
    set({ language: lang });
  },

  setActiveTool: (tool: Tool) => {
    const isDark = computeIsDarkTheme(get().theme);
    const presets = get().toolPresets;
    const presetForTool = presets[tool as PresetToolId];

    let nextStroke =
      tool === 'text'
        ? isDark
          ? get().textColorDark
          : get().textColorLight
        : get().strokeColor;

    if (presetForTool?.strokeColor) {
      nextStroke = presetForTool.strokeColor;
    }

    set({
      activeTool: tool,
      strokeColor: nextStroke,
      selectedId: tool === 'selection' ? get().selectedId : null,
    });

    if (
      tool === 'rectangle' ||
      tool === 'diamond' ||
      tool === 'ellipse' ||
      tool === 'arrow' ||
      tool === 'line' ||
      tool === 'text'
    ) {
      get().applyToolPreset(tool as PresetToolId);
    }
  },

  setIsToolLocked: (lockedOrFn) => {
    set((state) => ({
      isToolLocked:
        typeof lockedOrFn === 'function'
          ? lockedOrFn(state.isToolLocked)
          : lockedOrFn,
    }));
  },

  setZoom: (zoomOrFn) => {
    set((state) => {
      const maxLimit = state.mouseWheelSettings?.maxZoomLimit ?? 30;
      const nextZoom =
        typeof zoomOrFn === 'function' ? zoomOrFn(state.zoom) : zoomOrFn;
      const clamped = Math.min(Math.max(nextZoom, 0.02), maxLimit);
      return { zoom: clamped };
    });
  },

  setPan: (panX: number, panY: number) => {
    set({ panX, panY });
  },

  setZoomAndPan: (zoom: number, panX: number, panY: number) => {
    const maxLimit = get().mouseWheelSettings?.maxZoomLimit ?? 30;
    const clamped = Math.min(Math.max(zoom, 0.02), maxLimit);
    set({ zoom: clamped, panX, panY });
  },

  zoomAtPoint: (
    targetZoomOrFn: number | ((prev: number) => number),
    screenX?: number,
    screenY?: number
  ) => {
    set((state) => {
      const maxLimit = state.mouseWheelSettings?.maxZoomLimit ?? 30;
      const nextZoom =
        typeof targetZoomOrFn === 'function'
          ? targetZoomOrFn(state.zoom)
          : targetZoomOrFn;
      const clampedZoom = Math.min(Math.max(nextZoom, 0.02), maxLimit);
      if (Math.abs(clampedZoom - state.zoom) < 0.00001) return state;

      const sx =
        screenX !== undefined
          ? screenX
          : typeof window !== 'undefined'
          ? window.innerWidth / 2
          : 0;
      const sy =
        screenY !== undefined
          ? screenY
          : typeof window !== 'undefined'
          ? window.innerHeight / 2
          : 0;

      const worldX = (sx - state.panX) / state.zoom;
      const worldY = (sy - state.panY) / state.zoom;

      const newPanX = sx - worldX * clampedZoom;
      const newPanY = sy - worldY * clampedZoom;

      return {
        zoom: clampedZoom,
        panX: newPanX,
        panY: newPanY,
      };
    });
  },

  setSelectedId: (id: string | null) => {
    set((state) => {
      if (id) {
        const found = state.elements.find((el) => el.id === id);
        const newSelectedIds = state.selectedIds && state.selectedIds.includes(id) && state.selectedIds.length > 1
          ? state.selectedIds
          : [id];
        if (found) {
          return {
            selectedId: id,
            selectedIds: newSelectedIds,
            strokeColor: found.strokeColor,
            backgroundColor: found.backgroundColor,
            strokeWidth: found.strokeWidth,
            roughness: found.roughness,
            strokeStyle: found.strokeStyle || state.strokeStyle,
            arrowType: found.arrowType || state.arrowType,
            arrowheadStart: found.arrowheadStart || state.arrowheadStart,
            arrowheadEnd: found.arrowheadEnd || state.arrowheadEnd,
            fillStyle: found.fillStyle || state.fillStyle,
            fontSize: found.fontSize || state.fontSize,
            fontFamily: found.fontFamily || state.fontFamily,
            textAlign: found.textAlign || state.textAlign,
            bold: found.bold !== undefined ? found.bold : false,
            italic: found.italic !== undefined ? found.italic : false,
            underline: found.underline !== undefined ? found.underline : false,
            opacity: found.opacity !== undefined ? found.opacity : state.opacity,
          };
        }
        return { selectedId: id, selectedIds: newSelectedIds };
      }
      return { selectedId: null, selectedIds: [] };
    });
  },

  setSelectedIds: (ids: string[]) => {
    set((state) => {
      if (ids && ids.length > 0) {
        const primaryId = ids[ids.length - 1];
        const found = state.elements.find((el) => el.id === primaryId);
        if (found) {
          return {
            selectedId: primaryId,
            selectedIds: ids,
            strokeColor: found.strokeColor,
            backgroundColor: found.backgroundColor,
            strokeWidth: found.strokeWidth,
            roughness: found.roughness,
            strokeStyle: found.strokeStyle || state.strokeStyle,
            arrowType: found.arrowType || state.arrowType,
            arrowheadStart: found.arrowheadStart || state.arrowheadStart,
            arrowheadEnd: found.arrowheadEnd || state.arrowheadEnd,
            fillStyle: found.fillStyle || state.fillStyle,
            fontSize: found.fontSize || state.fontSize,
            fontFamily: found.fontFamily || state.fontFamily,
            textAlign: found.textAlign || state.textAlign,
            bold: found.bold !== undefined ? found.bold : false,
            italic: found.italic !== undefined ? found.italic : false,
            underline: found.underline !== undefined ? found.underline : false,
            opacity: found.opacity !== undefined ? found.opacity : state.opacity,
          };
        }
        return { selectedId: primaryId, selectedIds: ids };
      }
      return { selectedId: null, selectedIds: [] };
    });
  },

  setElements: (elements: CanvasElement[]) => {
    set({ elements });
  },

  addElement: (element: CanvasElement) => {
    set((state) => ({
      elements: [...state.elements, element],
    }));
    if (get().activeRoomId) {
      collaborationManager.syncElement(element);
    }
  },

  updateElement: (id: string, updates: Partial<CanvasElement>) => {
    set((state) => {
      const nextElements = state.elements.map((el) =>
        el.id === id ? { ...el, ...updates } : el
      );
      return { elements: nextElements };
    });
    if (get().activeRoomId) {
      const target = get().elements.find((el) => el.id === id);
      if (target) {
        collaborationManager.syncElementThrottled(target);
      }
    }
  },

  commitToHistory: (newElements?: CanvasElement[]) => {
    const state = get();
    const currentElements = newElements ? newElements : state.elements;
    if (state.activeRoomId && currentElements) {
      const myId = getMyCollaboratorId();
      const prevElements = state.history[state.historyIndex] || [];
      const prevMap = new Map(prevElements.map((el) => [el.id, el]));

      currentElements.forEach((el) => {
        const prevEl = prevMap.get(el.id);
        const isNew = !prevEl;
        const hasChanged = isNew || JSON.stringify(prevEl) !== JSON.stringify(el);
        if (hasChanged && (!el.updatedBy || el.updatedBy === myId)) {
          collaborationManager.syncElement(el);
        }
      });
    }
    const elementsClone: CanvasElement[] = JSON.parse(
      JSON.stringify(currentElements)
    );
    const newHistory = state.history.slice(0, state.historyIndex + 1);

    if (newHistory.length >= MAX_HISTORY) {
      newHistory.shift();
    }
    newHistory.push(elementsClone);

    set({
      elements: elementsClone,
      history: newHistory,
      historyIndex: newHistory.length - 1,
    });
  },

  deleteSelected: () => {
    const { selectedId, selectedIds, elements, activeRoomId } = get();
    const idsToDelete =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (idsToDelete.length === 0) return;
    if (activeRoomId) {
      idsToDelete.forEach((id) => collaborationManager.syncDeleteElement(id));
    }
    const deleteSet = new Set(idsToDelete);
    const remaining = elements
      .filter((el) => !deleteSet.has(el.id))
      .map((el) => {
        if (
          (el.startBinding && deleteSet.has(el.startBinding.elementId)) ||
          (el.endBinding && deleteSet.has(el.endBinding.elementId))
        ) {
          return {
            ...el,
            startBinding: el.startBinding && deleteSet.has(el.startBinding.elementId) ? null : el.startBinding,
            endBinding: el.endBinding && deleteSet.has(el.endBinding.elementId) ? null : el.endBinding,
          };
        }
        return el;
      });
    set({ elements: remaining, selectedId: null, selectedIds: [] });
    get().commitToHistory(remaining);
  },

  deleteElement: (id: string) => {
    const { elements, selectedId, selectedIds, activeRoomId } = get();
    if (activeRoomId) {
      collaborationManager.syncDeleteElement(id);
    }
    const remaining = elements
      .filter((el) => el.id !== id)
      .map((el) => {
        if (el.startBinding?.elementId === id || el.endBinding?.elementId === id) {
          return {
            ...el,
            startBinding: el.startBinding?.elementId === id ? null : el.startBinding,
            endBinding: el.endBinding?.elementId === id ? null : el.endBinding,
          };
        }
        return el;
      });
    const nextSelectedIds = selectedIds.filter((selId) => selId !== id);
    set({
      elements: remaining,
      selectedId: selectedId === id ? (nextSelectedIds[0] || null) : selectedId,
      selectedIds: nextSelectedIds,
    });
    get().commitToHistory(remaining);
  },

  deleteElements: (ids: string[]) => {
    if (!ids || ids.length === 0) return;
    const { elements, selectedId, selectedIds, activeRoomId } = get();
    if (activeRoomId) {
      ids.forEach((id) => collaborationManager.syncDeleteElement(id));
    }
    const idSet = new Set(ids);
    const remaining = elements
      .filter((el) => !idSet.has(el.id))
      .map((el) => {
        let updated = el;
        if (el.startBinding && idSet.has(el.startBinding.elementId)) {
          updated = { ...updated, startBinding: null };
        }
        if (el.endBinding && idSet.has(el.endBinding.elementId)) {
          updated = { ...updated, endBinding: null };
        }
        return updated;
      });
    const nextSelectedIds = selectedIds.filter((selId) => !idSet.has(selId));
    set({
      elements: remaining,
      selectedId: selectedId && idSet.has(selectedId) ? (nextSelectedIds[0] || null) : selectedId,
      selectedIds: nextSelectedIds,
    });
    get().commitToHistory(remaining);
  },

  duplicateSelected: () => {
    const { selectedId, selectedIds, elements } = get();
    const idsToDup =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (idsToDup.length === 0) return;
    const dupSet = new Set(idsToDup);

    // If a frame is selected, also duplicate all child elements inside the frame
    for (const el of elements) {
      if (dupSet.has(el.id) && el.type === 'frame') {
        const children = getElementsInsideFrame(el, elements);
        for (const child of children) {
          dupSet.add(child.id);
        }
      }
    }

    const targets = elements.filter((el) => dupSet.has(el.id));
    if (targets.length === 0) return;

    const idMap = new Map<string, string>();
    const groupIdMap = new Map<string, string>();
    for (const target of targets) {
      idMap.set(target.id, crypto.randomUUID());
      if (target.groupIds) {
        for (const gid of target.groupIds) {
          if (!groupIdMap.has(gid)) {
            groupIdMap.set(gid, crypto.randomUUID());
          }
        }
      }
    }

    const duplicatedList: CanvasElement[] = targets.map((target) => {
      const cloned: CanvasElement = JSON.parse(JSON.stringify(target));
      cloned.id = idMap.get(target.id) || crypto.randomUUID();
      cloned.x = target.x + 24;
      cloned.y = target.y + 24;
      cloned.seed = Math.floor(Math.random() * 2000000000) + 1;

      if (cloned.groupIds && cloned.groupIds.length > 0) {
        cloned.groupIds = cloned.groupIds.map((gid) => groupIdMap.get(gid) || gid);
      }

      if (cloned.startBinding && idMap.has(cloned.startBinding.elementId)) {
        cloned.startBinding = {
          ...cloned.startBinding,
          elementId: idMap.get(cloned.startBinding.elementId)!,
        };
      }
      if (cloned.endBinding && idMap.has(cloned.endBinding.elementId)) {
        cloned.endBinding = {
          ...cloned.endBinding,
          elementId: idMap.get(cloned.endBinding.elementId)!,
        };
      }
      return cloned;
    });

    const nextElements = [...elements, ...duplicatedList];
    const newSelectedIds = duplicatedList.map((el) => el.id);
    set({
      elements: nextElements,
      selectedId: newSelectedIds[newSelectedIds.length - 1] || null,
      selectedIds: newSelectedIds,
    });
    get().commitToHistory(nextElements);
  },

  duplicateAndConnect: (sourceId: string, direction: 'top' | 'right' | 'bottom' | 'left') => {
    const { elements } = get();
    const sourceEl = elements.find((el) => el.id === sourceId);
    if (!sourceEl) return;

    const w = Math.abs(sourceEl.width);
    const h = Math.abs(sourceEl.height);
    const spacing = 80;

    let newX = sourceEl.x;
    let newY = sourceEl.y;
    let startAnchor = { x: 0.5, y: 0.5 };
    let endAnchor = { x: 0.5, y: 0.5 };
    let arrowStartX = sourceEl.x;
    let arrowStartY = sourceEl.y;
    let arrowEndX = sourceEl.x;
    let arrowEndY = sourceEl.y;

    if (direction === 'right') {
      newX = sourceEl.x + w + spacing;
      newY = sourceEl.y;
      startAnchor = { x: 1, y: 0.5 };
      endAnchor = { x: 0, y: 0.5 };
      arrowStartX = sourceEl.x + w;
      arrowStartY = sourceEl.y + h / 2;
      arrowEndX = newX;
      arrowEndY = newY + h / 2;
    } else if (direction === 'left') {
      newX = sourceEl.x - w - spacing;
      newY = sourceEl.y;
      startAnchor = { x: 0, y: 0.5 };
      endAnchor = { x: 1, y: 0.5 };
      arrowStartX = sourceEl.x;
      arrowStartY = sourceEl.y + h / 2;
      arrowEndX = newX + w;
      arrowEndY = newY + h / 2;
    } else if (direction === 'bottom') {
      newX = sourceEl.x;
      newY = sourceEl.y + h + spacing;
      startAnchor = { x: 0.5, y: 1 };
      endAnchor = { x: 0.5, y: 0 };
      arrowStartX = sourceEl.x + w / 2;
      arrowStartY = sourceEl.y + h;
      arrowEndX = newX + w / 2;
      arrowEndY = newY;
    } else if (direction === 'top') {
      newX = sourceEl.x;
      newY = sourceEl.y - h - spacing;
      startAnchor = { x: 0.5, y: 0 };
      endAnchor = { x: 0.5, y: 1 };
      arrowStartX = sourceEl.x + w / 2;
      arrowStartY = sourceEl.y;
      arrowEndX = newX + w / 2;
      arrowEndY = newY + h;
    }

    const newElId = crypto.randomUUID();
    const newEl: CanvasElement = {
      ...sourceEl,
      id: newElId,
      x: newX,
      y: newY,
      seed: Math.floor(Math.random() * 2000000000) + 1,
      text: '', // clear text for new node so user can label it
      groupIds: undefined,
      locked: false,
    };

    const arrowId = crypto.randomUUID();
    const arrowW = arrowEndX - arrowStartX;
    const arrowH = arrowEndY - arrowStartY;
    const newArrow: CanvasElement = {
      id: arrowId,
      type: 'arrow',
      x: arrowStartX,
      y: arrowStartY,
      width: arrowW,
      height: arrowH,
      strokeColor: sourceEl.strokeColor && sourceEl.strokeColor !== 'transparent' ? sourceEl.strokeColor : '#475569',
      backgroundColor: 'transparent',
      strokeWidth: sourceEl.strokeWidth || 2,
      roughness: sourceEl.roughness ?? 1,
      seed: Math.floor(Math.random() * 2000000000) + 1,
      arrowType: 'round',
      arrowheadEnd: 'arrow',
      startBinding: {
        elementId: sourceEl.id,
        anchorRatio: startAnchor,
      },
      endBinding: {
        elementId: newElId,
        anchorRatio: endAnchor,
      },
      midPoint: {
        x: arrowW / 2,
        y: arrowH / 2,
      },
    };

    const nextElements = [...elements, newEl, newArrow];
    set({
      elements: nextElements,
      selectedId: newElId,
      selectedIds: [newElId],
    });
    get().commitToHistory(nextElements);
  },

  morphShape: (
    id: string,
    newType: ElementType,
    customShape?: string,
    edgeType?: EdgeType
  ) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === id);
    if (!target) return;

    const updatedTarget: CanvasElement = {
      ...target,
      type: newType,
      customShape: customShape,
      edgeType: edgeType !== undefined ? edgeType : (customShape ? undefined : target.edgeType),
      seed: Math.floor(Math.random() * 2000000000) + 1,
    };

    const updatedMap = new Map<string, CanvasElement>([[id, updatedTarget]]);
    const updatedElements = updateBoundArrows(
      elements.map((el) => (el.id === id ? updatedTarget : el)),
      updatedMap
    );

    set({ elements: updatedElements });
    get().commitToHistory(updatedElements);
    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedTarget);
    }
  },

  morphSelectedShapes: (
    newType: ElementType,
    customShape?: string,
    edgeType?: EdgeType
  ) => {
    const { selectedId, selectedIds, elements } = get();
    const targetIds =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (targetIds.length === 0) return;

    const updatedMap = new Map<string, CanvasElement>();
    const updatedList = elements.map((el) => {
      if (targetIds.includes(el.id)) {
        if (['rectangle', 'diamond', 'ellipse', 'sticky'].includes(el.type) || el.customShape) {
          const updatedEl: CanvasElement = {
            ...el,
            type: newType,
            customShape: customShape,
            edgeType: edgeType !== undefined ? edgeType : (customShape ? undefined : el.edgeType),
            seed: Math.floor(Math.random() * 2000000000) + 1,
          };
          updatedMap.set(el.id, updatedEl);
          return updatedEl;
        }
      }
      return el;
    });

    if (updatedMap.size === 0) return;

    const finalElements = updateBoundArrows(updatedList, updatedMap);
    set({ elements: finalElements });
    get().commitToHistory(finalElements);

    if (get().activeRoomId) {
      updatedMap.forEach((el) => {
        collaborationManager.syncElementThrottled(el);
      });
    }
  },

  createChecklistElement: (x?: number, y?: number, title?: string, items?: string[]) => {
    const { zoom, panX, panY, elements, theme } = get();
    const isDark =
      theme === 'dark' ||
      (theme === 'system' &&
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    // Default center placement if coordinates not provided
    const posX =
      x !== undefined
        ? x
        : ((window.innerWidth / 2 - panX) / zoom) - 140;
    const posY =
      y !== undefined
        ? y
        : ((window.innerHeight / 2 - panY) / zoom) - 100;

    const initialItems: ChecklistItem[] = items && items.length > 0
      ? items.map((text, idx) => ({
          id: `${Date.now()}-${idx}`,
          text,
          completed: false,
        }))
      : DEFAULT_CHECKLIST_ITEMS.map((item, idx) => ({
          ...item,
          id: `${Date.now()}-${idx}`,
        }));

    const cardHeight = calculateChecklistMinHeight(initialItems.length);
    const id = `checklist-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const newElement: CanvasElement = {
      id,
      type: 'checklist',
      x: posX,
      y: posY,
      width: 280,
      height: cardHeight,
      strokeColor: isDark ? '#3b3b4f' : '#e2e8f0',
      backgroundColor: isDark ? '#1e1e28' : '#ffffff',
      strokeWidth: 1.5,
      roughness: 0,
      seed: Math.floor(Math.random() * 2000000000) + 1,
      checklistTitle: title || 'Yapılacaklar',
      text: title || 'Yapılacaklar',
      checklistStyle: 'checkbox',
      checklistItems: initialItems,
    };

    const nextElements = [...elements, newElement];
    set({
      elements: nextElements,
      selectedId: id,
      selectedIds: [id],
    });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(newElement);
    }

    return id;
  },

  addChecklistItem: (elementId: string, text?: string) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = target.checklistItems || [];
    const newItem: ChecklistItem = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      text: text !== undefined ? text : 'Yeni madde',
      completed: false,
    };

    const updatedItems = [...currentItems, newItem];
    const newMinHeight = calculateChecklistMinHeight(updatedItems.length);
    const updatedHeight = Math.max(target.height, newMinHeight);

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: updatedItems,
      height: updatedHeight,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  toggleChecklistItem: (elementId: string, itemId: string) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = target.checklistItems || [];
    const updatedItems = currentItems.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: updatedItems,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  updateChecklistItem: (elementId: string, itemId: string, text: string) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = target.checklistItems || [];
    const updatedItems = currentItems.map((item) =>
      item.id === itemId ? { ...item, text } : item
    );

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: updatedItems,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  removeChecklistItem: (elementId: string, itemId: string) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = target.checklistItems || [];
    const updatedItems = currentItems.filter((item) => item.id !== itemId);
    const newMinHeight = calculateChecklistMinHeight(updatedItems.length);

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: updatedItems,
      height: Math.max(160, Math.min(target.height, newMinHeight)),
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  reorderChecklistItems: (elementId: string, fromIndex: number, toIndex: number) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = [...(target.checklistItems || [])];
    if (fromIndex < 0 || fromIndex >= currentItems.length || toIndex < 0 || toIndex >= currentItems.length) return;

    const [moved] = currentItems.splice(fromIndex, 1);
    currentItems.splice(toIndex, 0, moved);

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: currentItems,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  setChecklistStyle: (elementId: string, style: ChecklistStyle) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const updatedElement: CanvasElement = {
      ...target,
      checklistStyle: style,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  setChecklistTitle: (elementId: string, title: string) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const updatedElement: CanvasElement = {
      ...target,
      checklistTitle: title,
      text: title,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  setAllChecklistItemsCompleted: (elementId: string, completed: boolean) => {
    const { elements } = get();
    const target = elements.find((el) => el.id === elementId);
    if (!target || target.type !== 'checklist') return;

    const currentItems = target.checklistItems || [];
    const updatedItems = currentItems.map((item) => ({ ...item, completed }));

    const updatedElement: CanvasElement = {
      ...target,
      checklistItems: updatedItems,
    };

    const nextElements = elements.map((el) => (el.id === elementId ? updatedElement : el));
    set({ elements: nextElements });
    get().commitToHistory(nextElements);

    if (get().activeRoomId) {
      collaborationManager.syncElementThrottled(updatedElement);
    }
  },

  copySelected: async () => {
    const { selectedId, selectedIds, elements } = get();
    const idsToCopy =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (idsToCopy.length === 0) return false;
    const copySet = new Set(idsToCopy);

    // If a frame is selected, also copy all child elements inside the frame
    for (const el of elements) {
      if (copySet.has(el.id) && el.type === 'frame') {
        const children = getElementsInsideFrame(el, elements);
        for (const child of children) {
          copySet.add(child.id);
        }
      }
    }

    const targets = elements.filter((el) => copySet.has(el.id));
    if (targets.length === 0) return false;

    const cloned = JSON.parse(JSON.stringify(targets));
    memoryClipboard = cloned;

    const jsonPayload = JSON.stringify(
      { type: 'cizim/elements', version: 1, elements: cloned },
      null,
      2
    );

    try {
      localStorage.setItem('cizim_clipboard', JSON.stringify(cloned));
    } catch {}

    // Prepare system clipboard text
    const textEls = targets.filter((el) => (el.type === 'text' || el.type === 'sticky') && el.text);
    let plainText = '';
    if (textEls.length > 0 && textEls.length === targets.length) {
      plainText = textEls.map((el) => el.text).join('\n');
    } else if (textEls.length > 0) {
      plainText = textEls.map((el) => el.text).join('\n');
    } else {
      plainText = jsonPayload;
    }

    if (typeof navigator !== 'undefined') {
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          const escapedText = plainText
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
          const htmlPayload = `<div data-cizim-data="${encodeURIComponent(
            jsonPayload
          )}"><pre>${escapedText}</pre></div>`;
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/plain': new Blob([plainText], { type: 'text/plain' }),
              'text/html': new Blob([htmlPayload], { type: 'text/html' }),
            }),
          ]);
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(plainText);
        }
      } catch {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(plainText);
          }
        } catch {}
      }
    }

    return true;
  },

  cutSelected: async () => {
    const success = await get().copySelected();
    if (success) {
      get().deleteSelected();
    }
    return success;
  },

  pasteElements: (elementsToPaste: CanvasElement[], targetPos?: { x: number; y: number }) => {
    if (!elementsToPaste || elementsToPaste.length === 0) return;
    const { elements } = get();

    const idMap = new Map<string, string>();
    const groupIdMap = new Map<string, string>();
    for (const el of elementsToPaste) {
      idMap.set(el.id, crypto.randomUUID());
      if (el.groupIds) {
        for (const gid of el.groupIds) {
          if (!groupIdMap.has(gid)) {
            groupIdMap.set(gid, crypto.randomUUID());
          }
        }
      }
    }

    let dx = 24;
    let dy = 24;

    if (targetPos) {
      let minX = Infinity;
      let minY = Infinity;
      for (const el of elementsToPaste) {
        const bbox = getElementBoundingBox(el);
        if (bbox.minX < minX) minX = bbox.minX;
        if (bbox.minY < minY) minY = bbox.minY;
      }
      if (minX !== Infinity && minY !== Infinity) {
        dx = targetPos.x - minX;
        dy = targetPos.y - minY;
      }
    }

    const pastedList: CanvasElement[] = elementsToPaste.map((orig) => {
      const cloned: CanvasElement = JSON.parse(JSON.stringify(orig));
      const newId = idMap.get(orig.id) || crypto.randomUUID();

      cloned.id = newId;
      cloned.x = orig.x + dx;
      cloned.y = orig.y + dy;
      cloned.seed = Math.floor(Math.random() * 2000000000) + 1;

      if (cloned.groupIds && cloned.groupIds.length > 0) {
        cloned.groupIds = cloned.groupIds.map((gid) => groupIdMap.get(gid) || gid);
      }

      if (cloned.startBinding && idMap.has(cloned.startBinding.elementId)) {
        cloned.startBinding = {
          ...cloned.startBinding,
          elementId: idMap.get(cloned.startBinding.elementId)!,
        };
      }
      if (cloned.endBinding && idMap.has(cloned.endBinding.elementId)) {
        cloned.endBinding = {
          ...cloned.endBinding,
          elementId: idMap.get(cloned.endBinding.elementId)!,
        };
      }

      // Apply smart text dimensions if cloned text element
      if (cloned.type === 'text' && cloned.text) {
        const fontCss = getFontFamilyString(cloned.fontFamily);
        const dims = calculateSmartTextDimensions(
          cloned.text,
          cloned.fontSize || 16,
          fontCss,
          cloned.autoWidth === false ? cloned.width : undefined,
          cloned.autoWidth,
          cloned.bold,
          cloned.italic,
          cloned.underline
        );
        cloned.width = dims.width;
        cloned.height = dims.height;
      }

      return cloned;
    });

    const nextElements = [...elements, ...pastedList];
    const newSelectedIds = pastedList.map((el) => el.id);

    set({
      elements: nextElements,
      selectedId: newSelectedIds[newSelectedIds.length - 1] || null,
      selectedIds: newSelectedIds,
    });
    get().commitToHistory(nextElements);
  },

  toggleLockSelected: () => {
    const { selectedId, selectedIds, elements } = get();
    const activeIds =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (activeIds.length === 0) return;
    const targetEl = elements.find((el) => activeIds.includes(el.id));
    const nextLocked = targetEl ? !targetEl.locked : true;
    const updated = elements.map((el) =>
      activeIds.includes(el.id) ? { ...el, locked: nextLocked } : el
    );
    set({
      elements: updated,
      selectedId: nextLocked ? null : selectedId,
      selectedIds: nextLocked ? [] : selectedIds,
    });
    get().commitToHistory(updated);
  },

  toggleElementLock: (id: string) => {
    const { elements, selectedId, selectedIds } = get();
    const targetEl = elements.find((el) => el.id === id);
    if (!targetEl) return;
    const nextLocked = !targetEl.locked;
    const updated = elements.map((el) =>
      el.id === id ? { ...el, locked: nextLocked } : el
    );
    set({
      elements: updated,
      selectedId: nextLocked && selectedId === id ? null : selectedId,
      selectedIds: nextLocked ? selectedIds.filter((sid) => sid !== id) : selectedIds,
    });
    get().commitToHistory(updated);
  },

  groupSelected: () => {
    const { selectedId, selectedIds } = get();
    const activeIds =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (activeIds.length < 2) return;
    get().groupElements(activeIds);
  },

  ungroupSelected: () => {
    const { selectedId, selectedIds } = get();
    const activeIds =
      selectedIds && selectedIds.length > 0
        ? selectedIds
        : selectedId
        ? [selectedId]
        : [];
    if (activeIds.length === 0) return;
    get().ungroupElements(activeIds);
  },

  groupElements: (elementIds: string[]) => {
    if (!elementIds || elementIds.length < 2) return;
    const { elements } = get();
    const newGroupId = crypto.randomUUID();
    const idSet = new Set(elementIds);
    const updated = elements.map((el) => {
      if (idSet.has(el.id)) {
        return {
          ...el,
          groupIds: [...(el.groupIds || []), newGroupId],
        };
      }
      return el;
    });
    set({
      elements: updated,
      selectedIds: elementIds,
      selectedId: elementIds[elementIds.length - 1],
    });
    get().commitToHistory(updated);
  },

  ungroupElements: (elementIds: string[]) => {
    if (!elementIds || elementIds.length === 0) return;
    const { elements } = get();
    const idSet = new Set(elementIds);
    const targetElements = elements.filter(
      (el) => idSet.has(el.id) && el.groupIds && el.groupIds.length > 0
    );
    if (targetElements.length === 0) return;

    // Collect all topmost (last added) groupIds among all selected elements
    const groupIdsToRemove = new Set<string>();
    targetElements.forEach((el) => {
      if (el.groupIds && el.groupIds.length > 0) {
        groupIdsToRemove.add(el.groupIds[el.groupIds.length - 1]);
      }
    });
    if (groupIdsToRemove.size === 0) return;

    const updated = elements.map((el) => {
      if (el.groupIds && el.groupIds.some((gid) => groupIdsToRemove.has(gid))) {
        const remainingGroupIds = el.groupIds.filter((gid) => !groupIdsToRemove.has(gid));
        return {
          ...el,
          groupIds: remainingGroupIds.length > 0 ? remainingGroupIds : undefined,
        };
      }
      return el;
    });

    // Keep all affected elements selected so user sees the ungrouped set
    const allAffectedIds = updated
      .filter((el) => idSet.has(el.id) || (el.groupIds === undefined && targetElements.some((te) => te.id === el.id)))
      .map((el) => el.id);
    const finalSelectedIds = allAffectedIds.length > 0 ? allAffectedIds : elementIds;
    const primaryId = finalSelectedIds[finalSelectedIds.length - 1];
    set({
      elements: updated,
      selectedId: primaryId,
      selectedIds: finalSelectedIds,
    });
    get().commitToHistory(updated);
  },

  clearCanvas: () => {
    const { elements, activeRoomId } = get();
    if (activeRoomId && elements.length > 0) {
      elements.forEach((el) => collaborationManager.syncDeleteElement(el.id));
    }
    set({ elements: [], selectedId: null, selectedIds: [] });
    get().commitToHistory([]);
  },

  setTextColor: (color: string) => {
    const isDark = computeIsDarkTheme(get().theme);
    const { selectedId, selectedIds, elements } = get();

    if (isDark) {
      set({ textColorDark: color });
      try {
        localStorage.setItem('excalidraw_text_color_dark', color);
      } catch {}
    } else {
      set({ textColorLight: color });
      try {
        localStorage.setItem('excalidraw_text_color_light', color);
      } catch {}
    }

    set({ strokeColor: color });
    const targetIds = new Set<string>();
    if (selectedId) targetIds.add(selectedId);
    if (selectedIds && selectedIds.length > 0) {
      selectedIds.forEach((id) => targetIds.add(id));
    }

    if (targetIds.size > 0) {
      const updated = elements.map((el) =>
        targetIds.has(el.id) ? { ...el, strokeColor: color } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setStrokeColor: (color: string) => {
    const { activeTool, selectedId, selectedIds, elements } = get();
    const selectedElement = selectedId
      ? elements.find((el) => el.id === selectedId)
      : null;
    const isText =
      activeTool === 'text' ||
      selectedElement?.type === 'text' ||
      (selectedIds &&
        selectedIds.some(
          (id) => elements.find((el) => el.id === id)?.type === 'text'
        ));

    if (isText) {
      get().setTextColor(color);
      return;
    }

    set({ strokeColor: color });
    const targetIds = new Set<string>();
    if (selectedId) targetIds.add(selectedId);
    if (selectedIds && selectedIds.length > 0) {
      selectedIds.forEach((id) => targetIds.add(id));
    }

    if (targetIds.size > 0) {
      const updated = elements.map((el) =>
        targetIds.has(el.id) ? { ...el, strokeColor: color } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setBackgroundColor: (color: string) => {
    const { selectedId, elements } = get();
    set({ backgroundColor: color });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId && el.type !== 'arrow' && el.type !== 'line'
          ? { ...el, backgroundColor: color }
          : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setStrokePaletteColor: (index: number, color: string, isDark: boolean) => {
    if (isDark) {
      const updated = [...get().strokePaletteDark];
      if (index >= 0 && index < updated.length) {
        updated[index] = color;
        try {
          localStorage.setItem(STORAGE_STROKE_DARK, JSON.stringify(updated));
        } catch {}
        set({ strokePaletteDark: updated });
      }
    } else {
      const updated = [...get().strokePaletteLight];
      if (index >= 0 && index < updated.length) {
        updated[index] = color;
        try {
          localStorage.setItem(STORAGE_STROKE_LIGHT, JSON.stringify(updated));
        } catch {}
        set({ strokePaletteLight: updated });
      }
    }
  },

  setBgPaletteColor: (index: number, color: string) => {
    const updated = [...get().bgPalette];
    if (index >= 0 && index < updated.length) {
      updated[index] = color;
      try {
        localStorage.setItem(STORAGE_BG, JSON.stringify(updated));
      } catch {}
      set({ bgPalette: updated });
    }
  },

  resetStrokePalette: (isDark: boolean) => {
    if (isDark) {
      try {
        localStorage.removeItem(STORAGE_STROKE_DARK);
      } catch {}
      set({ strokePaletteDark: [...DEFAULT_DARK_STROKE_COLORS] });
    } else {
      try {
        localStorage.removeItem(STORAGE_STROKE_LIGHT);
      } catch {}
      set({ strokePaletteLight: [...DEFAULT_LIGHT_STROKE_COLORS] });
    }
  },

  resetBgPalette: () => {
    try {
      localStorage.removeItem(STORAGE_BG);
    } catch {}
    set({ bgPalette: [...DEFAULT_BG_COLORS] });
  },

  setStrokeWidth: (width: number) => {
    const { selectedId, elements } = get();
    set({ strokeWidth: width });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, strokeWidth: width } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setRoughness: (roughness: number) => {
    const { selectedId, elements } = get();
    set({ roughness });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, roughness } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setStrokeStyle: (strokeStyle: any) => {
    const { selectedId, elements } = get();
    set({ strokeStyle });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, strokeStyle } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setArrowType: (arrowType: any) => {
    const { selectedId, elements } = get();
    set({ arrowType });
    if (selectedId) {
      const updated = elements.map((el) => {
        if (el.id !== selectedId) return el;
        let midPoint = el.midPoint;
        let elbowPoints = el.elbowPoints;
        if (arrowType === 'elbow') {
          midPoint = undefined;
          elbowPoints = getElbowPoints(el);
        } else if (arrowType === 'round') {
          if (!midPoint) {
            const w = el.width;
            const h = el.height;
            const dist = Math.hypot(w, h);
            if (dist > 5) {
              let nx = h / dist;
              let ny = -w / dist;
              if (ny > 0) {
                nx = -nx;
                ny = -ny;
              }
              midPoint = {
                x: w / 2 + nx * dist * 0.22,
                y: h / 2 + ny * dist * 0.22,
              };
            } else {
              midPoint = {
                x: w / 2,
                y: h / 2 - 25,
              };
            }
          }
          elbowPoints = undefined;
        } else if (arrowType === 'sharp') {
          midPoint = undefined;
          elbowPoints = undefined;
        }
        return { ...el, arrowType, midPoint, elbowPoints };
      });
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setArrowheadStart: (arrowheadStart: any) => {
    const { selectedId, elements } = get();
    set({ arrowheadStart });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, arrowheadStart } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setArrowheadEnd: (arrowheadEnd: any) => {
    const { selectedId, elements } = get();
    set({ arrowheadEnd });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, arrowheadEnd } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setFillStyle: (fillStyle: 'hachure' | 'solid' | 'cross-hatch' | 'dots') => {
    const { selectedId, elements } = get();
    set({ fillStyle });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId && el.type !== 'arrow' && el.type !== 'line'
          ? { ...el, fillStyle }
          : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  sendToBack: () => {
    const { selectedId, elements, commitToHistory } = get();
    if (!selectedId) return;
    const target = elements.find((el) => el.id === selectedId);
    if (!target) return;
    const others = elements.filter((el) => el.id !== selectedId);
    const updated = [target, ...others];
    set({ elements: updated });
    commitToHistory(updated);
  },

  sendBackward: () => {
    const { selectedId, elements, commitToHistory } = get();
    if (!selectedId) return;
    const idx = elements.findIndex((el) => el.id === selectedId);
    if (idx <= 0) return;
    const updated = [...elements];
    const temp = updated[idx];
    updated[idx] = updated[idx - 1];
    updated[idx - 1] = temp;
    set({ elements: updated });
    commitToHistory(updated);
  },

  bringForward: () => {
    const { selectedId, elements, commitToHistory } = get();
    if (!selectedId) return;
    const idx = elements.findIndex((el) => el.id === selectedId);
    if (idx < 0 || idx >= elements.length - 1) return;
    const updated = [...elements];
    const temp = updated[idx];
    updated[idx] = updated[idx + 1];
    updated[idx + 1] = temp;
    set({ elements: updated });
    commitToHistory(updated);
  },

  bringToFront: () => {
    const { selectedId, elements, commitToHistory } = get();
    if (!selectedId) return;
    const target = elements.find((el) => el.id === selectedId);
    if (!target) return;
    const others = elements.filter((el) => el.id !== selectedId);
    const updated = [...others, target];
    set({ elements: updated });
    commitToHistory(updated);
  },

  setFontSize: (fontSize: number) => {
    const { selectedId, elements } = get();
    set({ fontSize });
    if (selectedId) {
      let targetUpdatedEl: CanvasElement | null = null;
      const updated = elements.map((el) => {
        if (el.id === selectedId) {
          if (el.type === 'text') {
            const fontCss = getFontFamilyString(el.fontFamily || get().fontFamily);
            const dims = calculateSmartTextDimensions(
              el.text || '',
              fontSize,
              fontCss,
              el.autoWidth === false ? el.width : undefined,
              el.autoWidth,
              el.bold,
              el.italic,
              el.underline
            );
            targetUpdatedEl = {
              ...el,
              fontSize,
              width: dims.width,
              height: dims.height,
            };
            return targetUpdatedEl;
          }
          if (el.type === 'sticky') {
            const stickyW = Math.abs(el.width) || 180;
            const minH = calculateStickyMinHeight(
              el.text || '',
              stickyW,
              fontSize,
              el.fontFamily || get().fontFamily
            );
            const newHeight = Math.max(Math.abs(el.height) || 180, minH);
            targetUpdatedEl = { ...el, fontSize, height: newHeight };
            return targetUpdatedEl;
          }
          targetUpdatedEl = { ...el, fontSize };
          return targetUpdatedEl;
        }
        return el;
      });
      const finalElements = targetUpdatedEl
        ? updateBoundArrows(updated, new Map([[selectedId, targetUpdatedEl]]))
        : updated;
      set({ elements: finalElements });
      get().commitToHistory(finalElements);
    }
  },

  setFontFamily: (fontFamily: string) => {
    const { selectedId, selectedIds, elements } = get();
    set({ fontFamily });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updatedElementsMap = new Map<string, CanvasElement>();
      const updated = elements.map((el) => {
        if (targetIds.includes(el.id)) {
          let updatedEl: CanvasElement = { ...el, fontFamily };
          if (el.type === 'text') {
            const fontCss = getFontFamilyString(fontFamily);
            const dims = calculateSmartTextDimensions(
              el.text || '',
              el.fontSize || get().fontSize,
              fontCss,
              el.autoWidth === false ? el.width : undefined,
              el.autoWidth,
              el.bold,
              el.italic,
              el.underline
            );
            updatedEl = {
              ...el,
              fontFamily,
              width: dims.width,
              height: dims.height,
            };
          } else if (el.type === 'sticky') {
            const stickyW = Math.abs(el.width) || 180;
            const minH = calculateStickyMinHeight(
              el.text || '',
              stickyW,
              el.fontSize || get().fontSize,
              fontFamily
            );
            const newHeight = Math.max(Math.abs(el.height) || 180, minH);
            updatedEl = { ...el, fontFamily, height: newHeight };
          }
          updatedElementsMap.set(el.id, updatedEl);
          return updatedEl;
        }
        return el;
      });
      const finalElements = updatedElementsMap.size > 0
        ? updateBoundArrows(updated, updatedElementsMap)
        : updated;
      set({ elements: finalElements });
      get().commitToHistory(finalElements);
    }
  },

  setIsFontManagerOpen: (isFontManagerOpen: boolean) => set({ isFontManagerOpen }),

  addCustomFont: async (font: CustomFont) => {
    await registerCustomFont(font);
    const existing = get().customFonts;
    const filtered = existing.filter((f) => f.id !== font.id);
    const updated = [font, ...filtered];
    saveCustomFonts(updated);
    set({ customFonts: updated, fontFamily: font.id });
    get().setFontFamily(font.id);
  },

  removeCustomFont: (id: string) => {
    const updated = get().customFonts.filter((f) => f.id !== id);
    saveCustomFonts(updated);
    set({ customFonts: updated });
    if (get().fontFamily === id) {
      set({ fontFamily: 'caveat' });
      get().setFontFamily('caveat');
    }
  },

  setTextAlign: (textAlign: import('../types').TextAlign) => {
    const { selectedId, selectedIds, elements } = get();
    set({ textAlign });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => {
        if (!targetIds.includes(el.id)) return el;
        return { ...el, textAlign };
      });
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setOpacity: (opacity: number) => {
    const { selectedId, elements } = get();
    set({ opacity });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, opacity } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setEdgeType: (edgeType: import('../types').EdgeType) => {
    const { selectedId, elements } = get();
    set({ edgeType });
    if (selectedId) {
      const updated = elements.map((el) =>
        el.id === selectedId ? { ...el, edgeType } : el
      );
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setBold: (bold: boolean) => {
    const { selectedId, selectedIds, elements } = get();
    set({ bold });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => {
        if (!targetIds.includes(el.id)) return el;
        const newEl = { ...el, bold };
        if (el.type === 'text') {
          const fontCss = getFontFamilyString(el.fontFamily || get().fontFamily);
          const dims = calculateSmartTextDimensions(
            el.text || '',
            el.fontSize || get().fontSize,
            fontCss,
            el.autoWidth === false ? el.width : undefined,
            el.autoWidth,
            bold,
            el.italic,
            el.underline
          );
          newEl.width = dims.width;
          newEl.height = dims.height;
        }
        return newEl;
      });
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setItalic: (italic: boolean) => {
    const { selectedId, selectedIds, elements } = get();
    set({ italic });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => {
        if (!targetIds.includes(el.id)) return el;
        const newEl = { ...el, italic };
        if (el.type === 'text') {
          const fontCss = getFontFamilyString(el.fontFamily || get().fontFamily);
          const dims = calculateSmartTextDimensions(
            el.text || '',
            el.fontSize || get().fontSize,
            fontCss,
            el.autoWidth === false ? el.width : undefined,
            el.autoWidth,
            el.bold,
            italic,
            el.underline
          );
          newEl.width = dims.width;
          newEl.height = dims.height;
        }
        return newEl;
      });
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setUnderline: (underline: boolean) => {
    const { selectedId, selectedIds, elements } = get();
    set({ underline });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => {
        if (!targetIds.includes(el.id)) return el;
        const newEl = { ...el, underline };
        if (el.type === 'text') {
          const fontCss = getFontFamilyString(el.fontFamily || get().fontFamily);
          const dims = calculateSmartTextDimensions(
            el.text || '',
            el.fontSize || get().fontSize,
            fontCss,
            el.autoWidth === false ? el.width : undefined,
            el.autoWidth,
            el.bold,
            el.italic,
            underline
          );
          newEl.width = dims.width;
          newEl.height = dims.height;
        }
        return newEl;
      });
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setTextHighlight: (textHighlight: string) => {
    const { selectedId, selectedIds, elements } = get();
    set({ textHighlight });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => (targetIds.includes(el.id) ? { ...el, textHighlight } : el));
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setVerticalAlign: (verticalAlign: 'top' | 'middle' | 'bottom') => {
    const { selectedId, selectedIds, elements } = get();
    set({ verticalAlign });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => (targetIds.includes(el.id) ? { ...el, verticalAlign } : el));
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  setLineHeight: (lineHeight: number) => {
    const { selectedId, selectedIds, elements } = get();
    set({ lineHeight });
    const targetIds = selectedIds && selectedIds.length > 0 ? selectedIds : (selectedId ? [selectedId] : []);
    if (targetIds.length > 0) {
      const updated = elements.map((el) => (targetIds.includes(el.id) ? { ...el, lineHeight } : el));
      set({ elements: updated });
      get().commitToHistory(updated);
    }
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const targetState = JSON.parse(JSON.stringify(history[newIndex]));
      set({
        elements: targetState,
        historyIndex: newIndex,
        selectedId: null,
      });
    }
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const targetState = JSON.parse(JSON.stringify(history[newIndex]));
      set({
        elements: targetState,
        historyIndex: newIndex,
        selectedId: null,
      });
    }
  },

  canUndo: () => get().historyIndex > 0,
  canRedo: () => get().historyIndex < get().history.length - 1,

  // Customizable tool presets for items 2, 3, 4, 5, 6, 8 (persisted in localStorage)
  toolPresets: loadInitialToolPresets(),
  activePresetModalTool: null,
  setActivePresetModalTool: (tool: PresetToolId | null) => set({ activePresetModalTool: tool }),

  saveToolPreset: (toolId: PresetToolId, preset: ToolPresetValues) => {
    set((state) => {
      const nextPresets = {
        ...state.toolPresets,
        [toolId]: {
          ...(state.toolPresets[toolId] || {}),
          ...preset,
        },
      };
      try {
        localStorage.setItem('cizim_tool_presets', JSON.stringify(nextPresets));
      } catch (err) {
        console.error('Failed to save tool preset:', err);
      }
      return { toolPresets: nextPresets };
    });

    if (get().activeTool === toolId) {
      get().applyToolPreset(toolId);
    }
  },

  resetToolPreset: (toolId: PresetToolId) => {
    set((state) => {
      const nextPresets = { ...state.toolPresets };
      delete nextPresets[toolId];
      try {
        localStorage.setItem('cizim_tool_presets', JSON.stringify(nextPresets));
      } catch (err) {
        console.error('Failed to reset tool preset:', err);
      }
      return { toolPresets: nextPresets };
    });
  },

  applyToolPreset: (toolId: PresetToolId) => {
    const preset = get().toolPresets[toolId];
    if (!preset) return;

    const updates: Partial<CanvasState> = {};
    if (preset.strokeColor !== undefined) updates.strokeColor = preset.strokeColor;
    if (preset.backgroundColor !== undefined) updates.backgroundColor = preset.backgroundColor;
    if (preset.strokeWidth !== undefined) updates.strokeWidth = preset.strokeWidth;
    if (preset.roughness !== undefined) updates.roughness = preset.roughness;
    if (preset.strokeStyle !== undefined) updates.strokeStyle = preset.strokeStyle;
    if (preset.arrowType !== undefined) updates.arrowType = preset.arrowType;
    if (preset.arrowheadStart !== undefined) updates.arrowheadStart = preset.arrowheadStart;
    if (preset.arrowheadEnd !== undefined) updates.arrowheadEnd = preset.arrowheadEnd;
    if (preset.fillStyle !== undefined) updates.fillStyle = preset.fillStyle;
    if (preset.fontSize !== undefined) updates.fontSize = preset.fontSize;
    if (preset.fontFamily !== undefined) updates.fontFamily = preset.fontFamily;
    if (preset.textAlign !== undefined) updates.textAlign = preset.textAlign;
    if (preset.opacity !== undefined) updates.opacity = preset.opacity;
    if (preset.edgeType !== undefined) updates.edgeType = preset.edgeType;

    set(updates);
  },
}));

if (typeof window !== 'undefined') {
  initCustomFonts();
}
