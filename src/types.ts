export type ElementType =
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'freedraw'
  | 'text'
  | 'sticky'
  | 'image'
  | 'frame'
  | 'checklist';

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type ArrowType = 'sharp' | 'round' | 'elbow';

export interface CustomFont {
  id: string;
  name: string;
  familyDisplayName: string;
  fontFamilyCss: string;
  source: 'google' | 'file';
  styleCategory: 'handwriting' | 'mono' | 'sans' | 'serif' | 'display';
  categoryLabelTr: string;
  categoryLabelEn: string;
  url?: string;
  fileData?: string;
  createdAt: number;
}
export type Arrowhead =
  | 'none'
  | 'arrow'
  | 'triangle'
  | 'triangle-outline'
  | 'dot'
  | 'circle'
  | 'diamond'
  | 'diamond-outline'
  | 'bar'
  | 'crowfoot-one'
  | 'crowfoot-many'
  | 'crowfoot-one-or-many'
  | 'crowfoot-only-one'
  | 'crowfoot-zero-or-one'
  | 'crowfoot-zero-or-many';
export type EdgeType = 'sharp' | 'round';

export type Tool =
  | 'hand'
  | 'selection'
  | 'rectangle'
  | 'diamond'
  | 'ellipse'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'sticky'
  | 'image'
  | 'eraser'
  | 'frame'
  | 'checklist';

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export type ChecklistStyle = 'checkbox' | 'bullet' | 'number';

export type PresetToolId = 'rectangle' | 'diamond' | 'ellipse' | 'arrow' | 'line' | 'text';

export interface ToolPresetValues {
  strokeColor?: string;
  backgroundColor?: string;
  strokeWidth?: number;
  roughness?: number;
  strokeStyle?: StrokeStyle;
  arrowType?: ArrowType;
  arrowheadStart?: Arrowhead;
  arrowheadEnd?: Arrowhead;
  fillStyle?: 'hachure' | 'solid' | 'cross-hatch' | 'dots';
  fontSize?: number;
  fontFamily?: string;
  textAlign?: TextAlign;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  textHighlight?: string;
  lineHeight?: number;
  opacity?: number;
  edgeType?: EdgeType;
}

export type ToolPresetsMap = Partial<Record<PresetToolId, ToolPresetValues>>;

export interface Point {
  x: number;
  y: number;
}

export type AnchorPosition = 'top' | 'right' | 'bottom' | 'left' | 'center';

export interface PointBinding {
  elementId: string;
  anchorRatio: { x: number; y: number };
  anchor?: AnchorPosition;
}

export type TextAlign = 'left' | 'center' | 'right';

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  roughness: number;
  seed: number;
  strokeStyle?: StrokeStyle;
  arrowType?: ArrowType;
  arrowheadStart?: Arrowhead;
  arrowheadEnd?: Arrowhead;
  midPoint?: Point;
  points?: Point[];
  elbowPoints?: Point[];
  fillStyle?: 'hachure' | 'solid' | 'cross-hatch' | 'dots';
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  textAlign?: TextAlign;
  verticalAlign?: 'top' | 'middle' | 'bottom';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  textHighlight?: string;
  lineHeight?: number;
  textPositionRatio?: number;
  opacity?: number; // 0 - 100
  edgeType?: EdgeType;
  link?: string;
  imageUrl?: string;
  dateText?: string;
  frameTitle?: string;
  startBinding?: PointBinding | null;
  endBinding?: PointBinding | null;
  locked?: boolean;
  groupIds?: string[];
  angle?: number; // rotation in radians
  autoWidth?: boolean; // When true or omitted, text box auto-sizes to content up to 680px. When false, wraps at user-resized width.
  customShape?: string; // flowchart custom shape & marks: cylinder, parallelogram, document, cloud, hexagon, trapezoid, subroutine, delay, capsule, server, queue, actor, checkmark, cross, badge-check, badge-cross, star, heart, question, exclamation
  avoidObstacles?: boolean; // Smart connector dynamic routing to avoid intersecting overlapping shapes
  checklistItems?: ChecklistItem[];
  checklistTitle?: string;
  checklistStyle?: ChecklistStyle;
  updatedAt?: string;
  updatedBy?: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface CanvasState {
  elements: CanvasElement[];
  selectedId: string | null;
  selectedIds: string[];
  activeTool: Tool;
  isToolLocked: boolean;
  zoom: number;
  panX: number;
  panY: number;

  // Theme & Canvas background
  theme: ThemeMode;
  canvasBackgroundColor: string;
  language: string;
  isShortcutsModalOpen: boolean;
  setIsShortcutsModalOpen: (open: boolean) => void;

  // Shape Templates & Flowchart Library Panel
  isShapePanelOpen: boolean;
  setIsShapePanelOpen: (open: boolean) => void;
  toggleShapePanel: () => void;

  // Grid and Snapping
  showGrid: boolean;
  snapToGrid: boolean;
  gridSize: number;
  setShowGrid: (show: boolean | ((prev: boolean) => boolean)) => void;
  setSnapToGrid: (snap: boolean | ((prev: boolean) => boolean)) => void;
  setGridSize: (size: number) => void;
  toggleGrid: () => void;
  toggleSnapToGrid: () => void;

  // Smart Guides (Element-to-element alignment guidelines)
  smartGuides: boolean;
  setSmartGuides: (enabled: boolean | ((prev: boolean) => boolean)) => void;
  toggleSmartGuides: () => void;

  // Home Screen Dashboard (Recent Projects)
  isHomeScreenOpen: boolean;
  setIsHomeScreenOpen: (open: boolean) => void;

  // Properties Panel Visibility State
  isPropertiesPanelHidden: boolean;
  setIsPropertiesPanelHidden: (hidden: boolean) => void;

  // Main Hamburger Menu State
  isMainMenuOpen: boolean;
  setIsMainMenuOpen: (open: boolean) => void;
  toggleMainMenu: () => void;

  currentSceneTitle: string;
  setCurrentSceneTitle: (title: string) => void;
  currentSceneLocation: string;
  setCurrentSceneLocation: (location: string) => void;

  // Customizable keybindings (persisted in localStorage)
  keybindings: Record<string, string[]>;
  updateKeybinding: (id: string, keys: string[]) => void;
  resetKeybindings: () => void;
  resetKeybinding: (id: string) => void;

  // Text color preferences per theme (memorized in localStorage)
  textColorLight: string;
  textColorDark: string;

  // Customizable color palettes (memorized in localStorage)
  strokePaletteLight: string[];
  strokePaletteDark: string[];
  bgPalette: string[];
  setStrokePaletteColor: (index: number, color: string, isDark: boolean) => void;
  setBgPaletteColor: (index: number, color: string) => void;
  resetStrokePalette: (isDark: boolean) => void;
  resetBgPalette: () => void;

  // Default properties for next created elements
  strokeColor: string;
  backgroundColor: string;
  strokeWidth: number;
  roughness: number;
  strokeStyle: StrokeStyle;
  arrowType: ArrowType;
  arrowheadStart: Arrowhead;
  arrowheadEnd: Arrowhead;
  fillStyle: 'hachure' | 'solid' | 'cross-hatch' | 'dots';
  fontSize: number;
  fontFamily: string;
  customFonts: CustomFont[];
  addCustomFont: (font: CustomFont) => void;
  removeCustomFont: (id: string) => void;
  isFontManagerOpen: boolean;
  setIsFontManagerOpen: (open: boolean) => void;
  textAlign: TextAlign;
  opacity: number;
  edgeType: EdgeType;

  // History state for undo/redo
  history: CanvasElement[][];
  historyIndex: number;

  // Auto-sync / auto-copy configuration to user-specified location
  autoSyncEnabled: boolean;
  autoSyncTargetType: 'file' | 'webhook' | 'clipboard' | 'none';
  autoSyncTargetName: string | null;
  autoSyncWebhookUrl: string;
  autoSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  autoSyncLastTime: string | null;
  autoSyncLastError: string | null;
  setAutoSyncConfig: (config: Partial<{
    enabled: boolean;
    targetType: 'file' | 'webhook' | 'clipboard' | 'none';
    targetName: string | null;
    webhookUrl: string;
  }>) => void;
  setAutoSyncStatus: (
    status: 'idle' | 'syncing' | 'synced' | 'error',
    time?: string | null,
    error?: string | null
  ) => void;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  setCanvasBackgroundColor: (color: string) => void;
  setLanguage: (lang: string) => void;
  setActiveTool: (tool: Tool) => void;
  setIsToolLocked: (locked: boolean | ((prev: boolean) => boolean)) => void;
  setZoom: (zoom: number | ((prev: number) => number)) => void;
  setPan: (panX: number, panY: number) => void;
  setZoomAndPan: (zoom: number, panX: number, panY: number) => void;
  zoomAtPoint: (
    targetZoomOrFn: number | ((prev: number) => number),
    screenX?: number,
    screenY?: number
  ) => void;
  setSelectedId: (id: string | null) => void;
  setSelectedIds: (ids: string[]) => void;

  // Element mutations
  setElements: (elements: CanvasElement[]) => void;
  addElement: (element: CanvasElement) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  commitToHistory: (newElements?: CanvasElement[]) => void;
  deleteSelected: () => void;
  deleteElement: (id: string) => void;
  deleteElements: (ids: string[]) => void;
  duplicateSelected: () => void;
  copySelected: () => Promise<boolean>;
  cutSelected: () => Promise<boolean>;
  pasteElements: (elementsToPaste: CanvasElement[], targetPos?: { x: number; y: number }) => void;
  toggleLockSelected: () => void;
  toggleElementLock: (id: string) => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  groupElements: (elementIds: string[]) => void;
  ungroupElements: (elementIds: string[]) => void;
  clearCanvas: () => void;

  // Layer order actions
  sendToBack: () => void;
  sendBackward: () => void;
  bringForward: () => void;
  bringToFront: () => void;

  // Property setters
  setStrokeColor: (color: string) => void;
  setTextColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setRoughness: (roughness: number) => void;
  setStrokeStyle: (style: StrokeStyle) => void;
  setArrowType: (type: ArrowType) => void;
  setArrowheadStart: (head: Arrowhead) => void;
  setArrowheadEnd: (head: Arrowhead) => void;
  setFillStyle: (style: 'hachure' | 'solid' | 'cross-hatch' | 'dots') => void;
  setFontSize: (size: number) => void;
  setFontFamily: (font: string) => void;
  setTextAlign: (align: TextAlign) => void;
  bold: boolean;
  setBold: (bold: boolean) => void;
  italic: boolean;
  setItalic: (italic: boolean) => void;
  underline: boolean;
  setUnderline: (underline: boolean) => void;
  textHighlight: string;
  setTextHighlight: (color: string) => void;
  verticalAlign: 'top' | 'middle' | 'bottom';
  setVerticalAlign: (align: 'top' | 'middle' | 'bottom') => void;
  lineHeight: number;
  setLineHeight: (lineHeight: number) => void;
  setOpacity: (opacity: number) => void;
  setEdgeType: (edgeType: EdgeType) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Customizable tool presets for items 2, 3, 4, 5, 6, 8 (persisted in localStorage)
  toolPresets: ToolPresetsMap;
  saveToolPreset: (toolId: PresetToolId, preset: ToolPresetValues) => void;
  resetToolPreset: (toolId: PresetToolId) => void;
  applyToolPreset: (toolId: PresetToolId) => void;
  activePresetModalTool: PresetToolId | null;
  setActivePresetModalTool: (tool: PresetToolId | null) => void;

  // Minimap & Navigation
  showMinimap: boolean;
  toggleMinimap: () => void;
  setShowMinimap: (show: boolean) => void;

  // Smart Drawing & Shape Recognition
  autoShapeRecognition: boolean;
  toggleAutoShapeRecognition: () => void;

  // Quick Connect & Duplicate Node (Miro/Lucidchart style)
  duplicateAndConnect: (sourceId: string, direction: 'top' | 'right' | 'bottom' | 'left') => void;

  // Morph & Change Shape (Transform shapes into any basic or flowchart shape)
  morphShape: (
    id: string,
    newType: ElementType,
    customShape?: string,
    edgeType?: EdgeType
  ) => void;
  morphSelectedShapes: (
    newType: ElementType,
    customShape?: string,
    edgeType?: EdgeType
  ) => void;

  // Milanote Checklist / Task List Actions
  createChecklistElement: (x?: number, y?: number, title?: string, items?: string[]) => string;
  addChecklistItem: (elementId: string, text?: string) => void;
  toggleChecklistItem: (elementId: string, itemId: string) => void;
  updateChecklistItem: (elementId: string, itemId: string, text: string) => void;
  removeChecklistItem: (elementId: string, itemId: string) => void;
  reorderChecklistItems: (elementId: string, fromIndex: number, toIndex: number) => void;
  setChecklistStyle: (elementId: string, style: ChecklistStyle) => void;
  setChecklistTitle: (elementId: string, title: string) => void;
  setAllChecklistItemsCompleted: (elementId: string, completed: boolean) => void;

  // Real-Time Multi-User Collaboration
  activeRoomId: string | null;
  isCollaborating: boolean;
  collaboratorName: string;
  collaboratorColor: string;
  collaborators: Collaborator[];
  isCollaborationModalOpen: boolean;
  setIsCollaborationModalOpen: (open: boolean) => void;
  setCollaboratorName: (name: string) => void;
  setCollaboratorColor: (color: string) => void;
  setActiveRoomId: (roomId: string | null) => void;
  setCollaborators: (collaborators: Collaborator[]) => void;
  applyRemoteElements: (elements: CanvasElement[]) => void;

  // Project Version History & Snapshots
  isVersionHistoryOpen: boolean;
  setIsVersionHistoryOpen: (open: boolean) => void;
  toggleVersionHistory: () => void;
  previewVersion: ProjectVersion | null;
  setPreviewVersion: (version: ProjectVersion | null) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;

  // Excalidraw List & Layers Overlay
  isListOverlayOpen: boolean;
  setIsListOverlayOpen: (open: boolean) => void;
  toggleListOverlay: () => void;

  // Mouse Wheel & Zoom Settings
  mouseWheelSettings: MouseWheelSettings;
  setMouseWheelSettings: (settings: Partial<MouseWheelSettings> | ((prev: MouseWheelSettings) => MouseWheelSettings)) => void;
  resetMouseWheelSettings: () => void;
  isMouseWheelSettingsOpen: boolean;
  setIsMouseWheelSettingsOpen: (open: boolean) => void;
  toggleMouseWheelSettings: () => void;
}

export type WheelMode = 'zoom' | 'pan';

export interface MouseWheelSettings {
  wheelMode: WheelMode; // 'zoom': wheel zooms directly; 'pan': wheel scrolls canvas, Ctrl+wheel zooms
  zoomSpeed: number; // Zoom speed multiplier: 0.2 - 3.0 (default 1.0)
  preventSlowScrollStall: boolean; // Fixes stall/stuttering on slow, high-precision mouse wheels
  pinchZoomSensitivity: number; // Touchpad pinch & Ctrl+wheel sensitivity: 0.2 - 3.0 (default 1.0)
  invertZoomDirection: boolean; // Invert scroll zoom direction (up to zoom in vs out)
  smoothZoom: boolean; // Continuous adaptive smoothing
  maxZoomLimit?: number; // Maximum zoom limit: 5 (500%), 10 (1000%), 20 (2000%), 30 (3000%), 50 (5000%)
}

export interface Collaborator {
  id: string;
  name: string;
  color: string;
  cursor: { x: number; y: number } | null;
  activeTool?: string;
  selectedIds?: string[];
  lastSeen: number;
}

export interface ProjectVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  name: string;
  description?: string;
  createdAt: number;
  createdBy: {
    id: string;
    name: string;
    color?: string;
  };
  elementCount: number;
  thumbnail?: string;
  elements: CanvasElement[];
  isManualSnapshot?: boolean;
}

