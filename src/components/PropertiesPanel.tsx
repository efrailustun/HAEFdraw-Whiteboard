import React, { useState, useRef, useEffect } from 'react';
import {
  Paintbrush,
  Ban,
  ArrowDownToLine,
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  CopyPlus,
  Trash2,
  PenLine,
  Code2,
  Sparkles,
  Search,
  Link as LinkIcon,
  Check,
  ExternalLink,
  Terminal,
  X,
  ChevronDown,
  ChevronUp,
  Frame as FrameIcon,
  Lock,
  Unlock,
  Group,
  Ungroup,
  RotateCcw,
  Sliders,
  Save,
  Settings2,
  CheckSquare,
  List,
  ListOrdered,
  Plus,
  Bold,
  Italic,
  Underline,
  Code,
  Download,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { StrokeStyle, ArrowType, Arrowhead, PresetToolId } from '../types';
import { getElbowPoints } from '../utils/mathUtils';
import { ShapeIcon } from './ShapeIcon';
import { ShapeMorphPicker } from './ShapeMorphPicker';
import { FontManagerModal } from './FontManagerModal';
import { PRIMARY_MORPH_SHAPES, getMatchingShapeId } from '../data/shapeDefinitions';

const STROKE_WIDTHS = [
  { label: 'Thin', value: 1.5, barH: 'h-[1.5px]' },
  { label: 'Medium', value: 2.5, barH: 'h-[2.5px]' },
  { label: 'Bold', value: 4, barH: 'h-[4px]' },
];

const STROKE_STYLES: Array<{ value: StrokeStyle; label: string }> = [
  { value: 'solid', label: 'Solid' },
  { value: 'dashed', label: 'Dashed' },
  { value: 'dotted', label: 'Dotted' },
];

const SLOPPINESS_LEVELS = [
  { label: 'Architect', value: 0 },
  { label: 'Artist', value: 1.2 },
  { label: 'Cartoonist', value: 2.5 },
];

const ARROW_TYPES: Array<{ value: ArrowType; label: string }> = [
  { value: 'sharp', label: 'Straight' },
  { value: 'round', label: 'Curved' },
  { value: 'elbow', label: 'Elbow' },
];

const FILL_STYLES: Array<'hachure' | 'solid' | 'cross-hatch' | 'dots'> = [
  'hachure',
  'solid',
  'cross-hatch',
  'dots',
];

const FONT_SIZES = [
  { label: 'S', value: 16 },
  { label: 'M', value: 22 },
  { label: 'L', value: 32 },
  { label: 'XL', value: 44 },
];

interface FontItem {
  id: string;
  name: string;
  familyDisplayName: string;
  styleCategory: 'handwriting' | 'mono' | 'sans' | 'serif' | 'display';
  categoryLabelTr: string;
  categoryLabelEn: string;
  category: 'scene' | 'available';
  fontFamilyCss: string;
  iconType: 'pen' | 'code' | 'sans' | 'display' | 'sparkle' | 'mono' | 'serif';
  sampleText?: string;
}

const normalizeFontId = (fontId?: string): string => {
  if (!fontId) return 'caveat';
  if (fontId === 'excalifont') return 'caveat';
  if (fontId === 'comic-shanns') return 'comic-neue';
  return fontId;
};

const FONTS: FontItem[] = [
  {
    id: 'caveat',
    name: 'Caveat',
    familyDisplayName: 'Caveat (El Yazısı)',
    styleCategory: 'handwriting',
    categoryLabelTr: 'El Yazısı',
    categoryLabelEn: 'Handwriting',
    category: 'scene',
    fontFamilyCss: "'Caveat', cursive, sans-serif",
    iconType: 'pen',
    sampleText: 'Özgür akıcı el yazısı 123',
  },
  {
    id: 'comic-neue',
    name: 'Comic Neue',
    familyDisplayName: 'Comic Neue (Çizgi Roman)',
    styleCategory: 'handwriting',
    categoryLabelTr: 'Çizgi El Yazısı',
    categoryLabelEn: 'Comic Script',
    category: 'scene',
    fontFamilyCss: "'Comic Neue', cursive, monospace",
    iconType: 'sparkle',
    sampleText: 'Okunaklı beyaz tahta yazısı',
  },
  {
    id: 'roboto-mono',
    name: 'Roboto Mono',
    familyDisplayName: 'Roboto Mono (Monospace / Kod)',
    styleCategory: 'mono',
    categoryLabelTr: 'Monospace Kod',
    categoryLabelEn: 'Monospace Code',
    category: 'scene',
    fontFamilyCss: "'Roboto Mono', monospace",
    iconType: 'mono',
    sampleText: 'function draw() { return true; }',
  },
  {
    id: 'nunito',
    name: 'Nunito',
    familyDisplayName: 'Nunito (Modern Sans)',
    styleCategory: 'sans',
    categoryLabelTr: 'Sans-Serif',
    categoryLabelEn: 'Sans-Serif',
    category: 'scene',
    fontFamilyCss: "'Nunito', sans-serif",
    iconType: 'sans',
    sampleText: 'Net ve yuvarlak hatlı modern sans',
  },
  {
    id: 'plus-jakarta-sans',
    name: 'Plus Jakarta Sans',
    familyDisplayName: 'Plus Jakarta Sans (Temiz Düz)',
    styleCategory: 'sans',
    categoryLabelTr: 'Geometrik Sans',
    categoryLabelEn: 'Geometric Sans',
    category: 'available',
    fontFamilyCss: "'Plus Jakarta Sans', sans-serif",
    iconType: 'sans',
    sampleText: 'Modern arayüz ve diyagram tipografisi',
  },
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    familyDisplayName: 'Playfair Display (Zarif Serif)',
    styleCategory: 'serif',
    categoryLabelTr: 'Klasik Serif',
    categoryLabelEn: 'Classic Serif',
    category: 'available',
    fontFamilyCss: "'Playfair Display', serif",
    iconType: 'serif',
    sampleText: 'Zarif tırnaklı editoryal başlık',
  },
  {
    id: 'lilita-one',
    name: 'Lilita One',
    familyDisplayName: 'Lilita One (Vurucu Başlık)',
    styleCategory: 'display',
    categoryLabelTr: 'Vurucu Başlık',
    categoryLabelEn: 'Bold Display',
    category: 'available',
    fontFamilyCss: "'Lilita One', cursive, sans-serif",
    iconType: 'display',
    sampleText: 'BOLD EYE-CATCHING TITLE',
  },
];

interface ArrowheadOption {
  value: Arrowhead;
  label: string;
  shortcut?: string;
}

const STANDARD_ARROWHEADS: ArrowheadOption[] = [
  { value: 'none', label: 'None', shortcut: 'q' },
  { value: 'arrow', label: 'Arrow', shortcut: 'w' },
  { value: 'triangle', label: 'Triangle', shortcut: 'e' },
  { value: 'triangle-outline', label: 'Triangle outline', shortcut: 'r' },
];

const MORE_ARROWHEADS: ArrowheadOption[] = [
  { value: 'dot', label: 'Dot', shortcut: 'a' },
  { value: 'circle', label: 'Circle', shortcut: 's' },
  { value: 'diamond', label: 'Diamond', shortcut: 'd' },
  { value: 'diamond-outline', label: 'Diamond outline', shortcut: 'f' },
  { value: 'bar', label: 'Bar', shortcut: 'z' },
];

const CARDINALITY_ARROWHEADS: ArrowheadOption[] = [
  { value: 'crowfoot-one', label: 'One', shortcut: 'x' },
  { value: 'crowfoot-many', label: 'Many', shortcut: 'c' },
  { value: 'crowfoot-one-or-many', label: 'One or many', shortcut: 'v' },
  { value: 'crowfoot-only-one', label: 'Only one' },
  { value: 'crowfoot-zero-or-one', label: 'Zero or one' },
  { value: 'crowfoot-zero-or-many', label: 'Zero or many' },
];

const ArrowheadSvgIcon: React.FC<{
  type: Arrowhead;
  isStart?: boolean;
  className?: string;
}> = ({ type, isStart = false, className = 'w-6 h-5' }) => {
  return (
    <svg
      className={`${className} ${isStart ? '-scale-x-100' : ''}`}
      viewBox="0 0 28 20"
      fill="none"
      stroke="currentColor"
    >
      {type === 'none' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="19"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="20"
            y1="7"
            x2="24"
            y2="13"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="24"
            y1="7"
            x2="20"
            y2="13"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'arrow' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="21"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polyline
            points="16 6 21 10 16 14"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'triangle' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="15"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polygon
            points="15 5 23 10 15 15"
            fill="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'triangle-outline' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="15"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polygon
            points="15 5 23 10 15 15"
            fill="none"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'dot' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="18"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="19"
            cy="10"
            r="3.5"
            fill="currentColor"
            strokeWidth="1"
          />
        </>
      )}

      {type === 'circle' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="16"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="19"
            cy="10"
            r="3.5"
            fill="none"
            strokeWidth="1.8"
          />
        </>
      )}

      {type === 'diamond' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="14"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polygon
            points="18 5 23 10 18 15 13 10"
            fill="currentColor"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'diamond-outline' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="13"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <polygon
            points="18 5 23 10 18 15 13 10"
            fill="none"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'bar' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="22"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="22"
            y1="5"
            x2="22"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-one' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="22"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="18"
            y1="5"
            x2="18"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-many' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="14"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="14"
            y1="10"
            x2="23"
            y2="5"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="14"
            y1="10"
            x2="24"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="14"
            y1="10"
            x2="23"
            y2="15"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-one-or-many' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="15"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="10"
            y1="5"
            x2="10"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="10"
            x2="23"
            y2="5"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="10"
            x2="24"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="10"
            x2="23"
            y2="15"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-only-one' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="23"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="16"
            y1="5"
            x2="16"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="22"
            y1="5"
            x2="22"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-zero-or-one' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="9"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="13"
            cy="10"
            r="3.2"
            fill="none"
            strokeWidth="1.8"
          />
          <line
            x1="17"
            y1="10"
            x2="23"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="22"
            y1="5"
            x2="22"
            y2="15"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {type === 'crowfoot-zero-or-many' && (
        <>
          <line
            x1="4"
            y1="10"
            x2="7"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle
            cx="11"
            cy="10"
            r="3.2"
            fill="none"
            strokeWidth="1.8"
          />
          <line
            x1="15"
            y1="10"
            x2="23"
            y2="5"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="10"
            x2="24"
            y2="10"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="10"
            x2="23"
            y2="15"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
};

export const PropertiesPanel: React.FC = () => {
  const theme = useStore((s) => s.theme);
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const strokePaletteLight = useStore((s) => s.strokePaletteLight);
  const strokePaletteDark = useStore((s) => s.strokePaletteDark);
  const bgPalette = useStore((s) => s.bgPalette);
  const setStrokePaletteColor = useStore((s) => s.setStrokePaletteColor);
  const setBgPaletteColor = useStore((s) => s.setBgPaletteColor);
  const resetStrokePalette = useStore((s) => s.resetStrokePalette);
  const resetBgPalette = useStore((s) => s.resetBgPalette);

  const strokeColors = isDark ? strokePaletteDark : strokePaletteLight;
  const bgColors = bgPalette;

  const activeTool = useStore((s) => s.activeTool);
  const selectedId = useStore((s) => s.selectedId);
  const selectedIds = useStore((s) => s.selectedIds);
  const elements = useStore((s) => s.elements);

  const effectiveSelectedId =
    selectedId || (selectedIds && selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null);

  const strokeColor = useStore((s) => s.strokeColor);
  const setStrokeColor = useStore((s) => s.setStrokeColor);
  const textColorLight = useStore((s) => s.textColorLight);
  const textColorDark = useStore((s) => s.textColorDark);

  const backgroundColor = useStore((s) => s.backgroundColor);
  const setBackgroundColor = useStore((s) => s.setBackgroundColor);

  const strokeWidth = useStore((s) => s.strokeWidth);
  const setStrokeWidth = useStore((s) => s.setStrokeWidth);

  const roughness = useStore((s) => s.roughness);
  const setRoughness = useStore((s) => s.setRoughness);

  const strokeStyle = useStore((s) => s.strokeStyle);
  const setStrokeStyle = useStore((s) => s.setStrokeStyle);

  const arrowType = useStore((s) => s.arrowType);
  const setArrowType = useStore((s) => s.setArrowType);

  const arrowheadStart = useStore((s) => s.arrowheadStart);
  const setArrowheadStart = useStore((s) => s.setArrowheadStart);

  const arrowheadEnd = useStore((s) => s.arrowheadEnd);
  const setArrowheadEnd = useStore((s) => s.setArrowheadEnd);

  const fillStyle = useStore((s) => s.fillStyle);
  const setFillStyle = useStore((s) => s.setFillStyle);

  const fontSize = useStore((s) => s.fontSize);
  const setFontSize = useStore((s) => s.setFontSize);

  const fontFamily = useStore((s) => s.fontFamily);
  const setFontFamily = useStore((s) => s.setFontFamily);
  const customFonts = useStore((s) => s.customFonts);
  const setIsFontManagerOpen = useStore((s) => s.setIsFontManagerOpen);

  const textAlign = useStore((s) => s.textAlign);
  const setTextAlign = useStore((s) => s.setTextAlign);

  const bold = useStore((s) => s.bold);
  const setBold = useStore((s) => s.setBold);
  const italic = useStore((s) => s.italic);
  const setItalic = useStore((s) => s.setItalic);
  const underline = useStore((s) => s.underline);
  const setUnderline = useStore((s) => s.setUnderline);

  const opacity = useStore((s) => s.opacity);
  const setOpacity = useStore((s) => s.setOpacity);

  const edgeType = useStore((s) => s.edgeType);
  const setEdgeType = useStore((s) => s.setEdgeType);

  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const copySelected = useStore((s) => s.copySelected);
  const deleteSelected = useStore((s) => s.deleteSelected);
  const toggleLockSelected = useStore((s) => s.toggleLockSelected);
  const groupSelected = useStore((s) => s.groupSelected);
  const ungroupSelected = useStore((s) => s.ungroupSelected);
  const updateElement = useStore((s) => s.updateElement);
  const morphShape = useStore((s) => s.morphShape);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const language = useStore((s) => s.language);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [isMorphPopoverOpen, setIsMorphPopoverOpen] = useState(false);

  const canGroup = Boolean(selectedIds && selectedIds.length > 1);
  const canUngroup = elements.some(
    (el) =>
      (selectedIds.includes(el.id) || el.id === effectiveSelectedId) &&
      el.groupIds &&
      el.groupIds.length > 0
  );

  const sendToBack = useStore((s) => s.sendToBack);
  const sendBackward = useStore((s) => s.sendBackward);
  const bringForward = useStore((s) => s.bringForward);
  const bringToFront = useStore((s) => s.bringToFront);

  const toolPresets = useStore((s) => s.toolPresets);
  const saveToolPreset = useStore((s) => s.saveToolPreset);
  const resetToolPreset = useStore((s) => s.resetToolPreset);
  const setActivePresetModalTool = useStore((s) => s.setActivePresetModalTool);
  const [presetSavedToast, setPresetSavedToast] = useState<string | null>(null);

  // More fonts flyout menu state
  const [isFontFlyoutOpen, setIsFontFlyoutOpen] = useState(false);
  const [fontSearch, setFontSearch] = useState('');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [flyoutTop, setFlyoutTop] = useState<number>(128);

  const propertiesPanelRef = useRef<HTMLDivElement | null>(null);
  const moreFontsBtnRef = useRef<HTMLButtonElement | null>(null);
  const fontFlyoutRef = useRef<HTMLDivElement | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const strokeColorInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const customStrokeInputRef = useRef<HTMLInputElement | null>(null);
  const bgColorInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Arrowhead popover menu state
  const [activeArrowheadPopover, setActiveArrowheadPopover] = useState<
    'start' | 'end' | null
  >(null);
  const [isMoreArrowheadsOpen, setIsMoreArrowheadsOpen] = useState(true);
  const [arrowheadPopoverTop, setArrowheadPopoverTop] = useState<number>(200);

  const arrowheadStartBtnRef = useRef<HTMLButtonElement | null>(null);
  const arrowheadEndBtnRef = useRef<HTMLButtonElement | null>(null);
  const arrowheadPopoverRef = useRef<HTMLDivElement | null>(null);

  const isPropertiesPanelHidden = useStore((s) => s.isPropertiesPanelHidden);
  const setIsPropertiesPanelHidden = useStore((s) => s.setIsPropertiesPanelHidden);
  const isMainMenuOpen = useStore((s) => s.isMainMenuOpen);

  // Visible only when not hidden, main menu is closed, AND (a drawing tool is active or an element is selected)
  const isVisible =
    !isPropertiesPanelHidden &&
    !isMainMenuOpen &&
    ((activeTool !== 'selection' && activeTool !== 'hand' && activeTool !== 'eraser') ||
      effectiveSelectedId !== null);

  const selectedElement = effectiveSelectedId
    ? elements.find((el) => el.id === effectiveSelectedId)
    : null;

  const targetPresetTool: PresetToolId | null =
    selectedElement &&
    ['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'text'].includes(selectedElement.type)
      ? (selectedElement.type as PresetToolId)
      : ['rectangle', 'diamond', 'ellipse', 'arrow', 'line', 'text'].includes(activeTool)
      ? (activeTool as PresetToolId)
      : null;

  const handleSaveCurrentAsPreset = () => {
    if (!targetPresetTool) return;
    const current = selectedElement || {
      strokeColor,
      backgroundColor,
      strokeWidth,
      roughness,
      strokeStyle,
      arrowType,
      arrowheadStart,
      arrowheadEnd,
      fillStyle,
      fontSize,
      fontFamily,
      textAlign,
      opacity,
      edgeType,
    };

    saveToolPreset(targetPresetTool, {
      strokeColor: current.strokeColor,
      backgroundColor: current.backgroundColor,
      strokeWidth: current.strokeWidth,
      roughness: current.roughness,
      strokeStyle: current.strokeStyle,
      arrowType: current.arrowType,
      arrowheadStart: current.arrowheadStart,
      arrowheadEnd: current.arrowheadEnd,
      fillStyle: current.fillStyle,
      fontSize: current.fontSize,
      fontFamily: current.fontFamily,
      textAlign: current.textAlign,
      opacity: current.opacity,
      edgeType: current.edgeType,
    });

    const toolName =
      targetPresetTool === 'rectangle'
        ? 'Dikdörtgen (2)'
        : targetPresetTool === 'diamond'
        ? 'Eşkenar Dörtgen (3)'
        : targetPresetTool === 'ellipse'
        ? 'Elips (4)'
        : targetPresetTool === 'arrow'
        ? 'Ok (5)'
        : targetPresetTool === 'line'
        ? 'Çizgi (6)'
        : 'Metin (8)';

    setPresetSavedToast(
      language === 'Türkçe'
        ? `${toolName} ayarları hafızaya kaydedildi!`
        : `${toolName} saved to memory!`
    );
    setTimeout(() => setPresetSavedToast(null), 3000);
  };

  const isTextMode =
    activeTool === 'text' || selectedElement?.type === 'text';

  const isStickyMode =
    activeTool === 'sticky' || selectedElement?.type === 'sticky';

  const hasTextOnArrow =
    (selectedElement?.type === 'arrow' || selectedElement?.type === 'line') &&
    Boolean(selectedElement.text && selectedElement.text.trim().length > 0);

  const hasContainerText = Boolean(
    selectedElement &&
    selectedElement.text !== undefined
  );

  const showTextControls = isTextMode || hasTextOnArrow || isStickyMode || hasContainerText;

  const currentBold = selectedElement?.bold !== undefined ? selectedElement.bold : bold;
  const currentItalic = selectedElement?.italic !== undefined ? selectedElement.italic : italic;
  const currentUnderline = selectedElement?.underline !== undefined ? selectedElement.underline : underline;

  const isArrowMode =
    activeTool === 'arrow' ||
    activeTool === 'line' ||
    selectedElement?.type === 'arrow' ||
    selectedElement?.type === 'line';

  const isEdgeMode =
    activeTool === 'rectangle' ||
    activeTool === 'diamond' ||
    selectedElement?.type === 'rectangle' ||
    selectedElement?.type === 'diamond' ||
    (selectedElement?.type === 'arrow' && selectedElement?.arrowType === 'elbow') ||
    (activeTool === 'arrow' && arrowType === 'elbow');

  // Sync link input when selectedElement changes
  useEffect(() => {
    if (selectedElement?.link) {
      setLinkInput(selectedElement.link);
    } else {
      setLinkInput('');
    }
  }, [selectedId, selectedElement?.link]);

  // Position the independent flyout panel right beside the stroke panel
  useEffect(() => {
    if (isFontFlyoutOpen) {
      if (moreFontsBtnRef.current) {
        const rect = moreFontsBtnRef.current.getBoundingClientRect();
        const calculatedTop = Math.max(
          56,
          Math.min(window.innerHeight - 380, rect.top - 20)
        );
        setFlyoutTop(calculatedTop);
      } else {
        setFlyoutTop(128);
      }
    }
  }, [isFontFlyoutOpen]);

  // Close flyout on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        fontFlyoutRef.current &&
        !fontFlyoutRef.current.contains(target) &&
        moreFontsBtnRef.current &&
        !moreFontsBtnRef.current.contains(target)
      ) {
        setIsFontFlyoutOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFontFlyoutOpen(false);
      }
    };

    if (isFontFlyoutOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFontFlyoutOpen]);

  // Position arrowhead popover relative to clicked start or end button
  useEffect(() => {
    if (activeArrowheadPopover) {
      const btn =
        activeArrowheadPopover === 'start'
          ? arrowheadStartBtnRef.current
          : arrowheadEndBtnRef.current;
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const calculatedTop = Math.max(
          56,
          Math.min(window.innerHeight - 440, rect.top - 24)
        );
        setArrowheadPopoverTop(calculatedTop);
      }
    }
  }, [activeArrowheadPopover]);

  // Close arrowhead popover on outside click or Escape key, and support keyboard shortcuts
  useEffect(() => {
    if (!activeArrowheadPopover) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        arrowheadPopoverRef.current &&
        !arrowheadPopoverRef.current.contains(target) &&
        arrowheadStartBtnRef.current &&
        !arrowheadStartBtnRef.current.contains(target) &&
        arrowheadEndBtnRef.current &&
        !arrowheadEndBtnRef.current.contains(target)
      ) {
        setActiveArrowheadPopover(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveArrowheadPopover(null);
        return;
      }
      // "Tuşlara bastığında özellikler çalışmasın"
      // Keypress shortcuts are deactivated for properties
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeArrowheadPopover, setArrowheadStart, setArrowheadEnd]);

  useEffect(() => {
    if (!isArrowMode) {
      setActiveArrowheadPopover(null);
    }
  }, [isArrowMode]);

  if (!isVisible) {
    if (
      !isMainMenuOpen &&
      isPropertiesPanelHidden &&
      ((activeTool !== 'selection' && activeTool !== 'hand' && activeTool !== 'eraser') ||
        effectiveSelectedId !== null)
    ) {
      return (
        <button
          type="button"
          onClick={() => setIsPropertiesPanelHidden(false)}
          title={language === 'Türkçe' ? 'Özellikler Panelini Göster' : 'Show Properties Panel'}
          className={`fixed top-16 left-3 z-30 px-2.5 py-1.5 backdrop-blur-md border rounded-xl flex items-center gap-1.5 text-xs font-medium shadow-md transition-all hover:scale-105 active:scale-95 ${
            isDark
              ? 'bg-[#1e1e24]/90 border-[#31313c] text-slate-300 hover:text-white shadow-black/40'
              : 'bg-white/90 border-slate-200 text-slate-700 hover:text-slate-900 shadow-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-500" />
          <span className="text-[11px] font-semibold">
            {language === 'Türkçe' ? 'Özellikler' : 'Properties'}
          </span>
        </button>
      );
    }
    return null;
  }

  const currentStrokeColor =
    selectedElement?.strokeColor ||
    (isTextMode ? (isDark ? textColorDark : textColorLight) : strokeColor);
  const currentStrokeWidth =
    selectedElement?.strokeWidth !== undefined
      ? selectedElement.strokeWidth
      : strokeWidth;
  const currentRoughness =
    selectedElement?.roughness !== undefined
      ? selectedElement.roughness
      : roughness;
  const currentStrokeStyle =
    selectedElement?.strokeStyle || strokeStyle;
  const currentArrowType =
    selectedElement?.arrowType || arrowType;
  const currentArrowheadStart =
    selectedElement?.arrowheadStart || arrowheadStart;
  const currentArrowheadEnd =
    selectedElement?.arrowheadEnd || arrowheadEnd;
  const currentFontSize = selectedElement?.fontSize || fontSize;
  const currentFontFamily = selectedElement?.fontFamily || fontFamily;
  const normalizedCurrentFont = normalizeFontId(currentFontFamily);
  const customFontMatch = customFonts.find(
    (f) => f.id === currentFontFamily || f.id === normalizedCurrentFont
  );
  const activeFontDef = customFontMatch
    ? {
        id: customFontMatch.id,
        name: customFontMatch.name,
        familyDisplayName: customFontMatch.familyDisplayName,
        styleCategory: customFontMatch.styleCategory,
        categoryLabelTr: customFontMatch.categoryLabelTr,
        categoryLabelEn: customFontMatch.categoryLabelEn,
        category: 'scene' as const,
        fontFamilyCss: customFontMatch.fontFamilyCss,
        iconType: 'sparkle' as const,
        sampleText: customFontMatch.name,
      }
    : FONTS.find((f) => f.id === normalizedCurrentFont) || FONTS[0];
  const currentTextAlign = selectedElement?.textAlign || textAlign;
  const currentOpacity =
    selectedElement?.opacity !== undefined ? selectedElement.opacity : opacity;
  const currentEdgeType = selectedElement?.edgeType || edgeType;

  const filteredFonts = FONTS.filter(
    (f) =>
      f.name.toLowerCase().includes(fontSearch.toLowerCase().trim()) ||
      f.familyDisplayName.toLowerCase().includes(fontSearch.toLowerCase().trim()) ||
      f.categoryLabelTr.toLowerCase().includes(fontSearch.toLowerCase().trim()) ||
      f.styleCategory.toLowerCase().includes(fontSearch.toLowerCase().trim())
  );
  const handwritingFonts = filteredFonts.filter((f) => f.styleCategory === 'handwriting');
  const monoFonts = filteredFonts.filter((f) => f.styleCategory === 'mono');
  const sansFonts = filteredFonts.filter((f) => f.styleCategory === 'sans');
  const otherFonts = filteredFonts.filter(
    (f) => f.styleCategory === 'serif' || f.styleCategory === 'display'
  );

  const showFillOptions =
    !isTextMode &&
    !isArrowMode &&
    (selectedElement
      ? selectedElement.type === 'rectangle' ||
        selectedElement.type === 'ellipse' ||
        selectedElement.type === 'diamond' ||
        selectedElement.type === 'sticky'
      : activeTool === 'rectangle' ||
        activeTool === 'ellipse' ||
        activeTool === 'diamond' ||
        activeTool === 'sticky');

  const handleSaveLink = () => {
    if (effectiveSelectedId) {
      updateElement(effectiveSelectedId, { link: linkInput.trim() });
    }
    setShowLinkModal(false);
  };

  return (
    <>
      {/* MAIN PROPERTIES / STROKE PANEL */}
      <div
        ref={propertiesPanelRef}
        id="properties-panel"
        className={`fixed top-16 left-4 z-30 w-64 max-h-[calc(100vh-5rem)] overflow-y-auto p-3.5 backdrop-blur-md border rounded-2xl flex flex-col gap-3.5 text-xs font-sans select-none animate-in fade-in slide-in-from-left-2 duration-150 transition-colors shadow-2xl ${
          isDark
            ? 'bg-[#1e1e24]/95 border-[#31313c] text-slate-200 shadow-black/60'
            : 'bg-white/95 border-slate-200/90 text-slate-800 shadow-slate-300/50'
        }`}
      >
        {/* PANEL HEADER WITH HIDE / CLOSE BUTTON */}
        <div className="flex items-center justify-between pb-1 -mt-0.5 border-b border-slate-200/60 dark:border-[#31313c]/60">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {language === 'Türkçe' ? 'Özellikler' : 'Properties'}
          </span>
          <button
            type="button"
            onClick={() => setIsPropertiesPanelHidden(true)}
            title={language === 'Türkçe' ? 'Paneli Gizle (Sağ Tık)' : 'Hide Panel (Right Click)'}
            className="p-1 -mr-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {/* FRAME TITLE (when frame is selected) */}
        {selectedElement && selectedElement.type === 'frame' && (
          <div className="flex flex-col gap-1.5 pb-3 border-b border-slate-200/80 dark:border-[#31313c]/80">
            <div className="flex items-center justify-between">
              <label
                className={`font-semibold text-[11px] flex items-center gap-1.5 ${
                  isDark ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                <FrameIcon className="w-3.5 h-3.5 text-blue-500" />
                <span>{language === 'Türkçe' ? 'Çerçeve Başlığı' : 'Frame Name'}</span>
              </label>
              <span className="text-[10px] text-blue-500 font-normal">
                {language === 'Türkçe' ? 'Çift tıkla' : 'Double-click'}
              </span>
            </div>
            <input
              type="text"
              value={selectedElement.frameTitle ?? 'Frame'}
              placeholder={language === 'Türkçe' ? 'Çerçeve adı...' : 'Frame name...'}
              onChange={(e) => {
                updateElement(selectedElement.id, { frameTitle: e.target.value });
              }}
              onBlur={() => {
                if (!selectedElement.frameTitle || !selectedElement.frameTitle.trim()) {
                  updateElement(selectedElement.id, { frameTitle: 'Frame' });
                }
                commitToHistory();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              className={`w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none font-medium transition-all ${
                isDark
                  ? 'bg-[#282832] border-[#3f3f4e] text-slate-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
              }`}
            />
          </div>
        )}

        {/* SHAPE MORPH / CHANGE TYPE SECTION (When shape container is selected) */}
        {selectedElement && (['rectangle', 'diamond', 'ellipse', 'sticky'].includes(selectedElement.type) || Boolean(selectedElement.customShape)) && (
          <div className="flex flex-col gap-2 pb-3 border-b border-slate-200/80 dark:border-[#31313c]/80">
            <div className="flex items-center justify-between">
              <label
                className={`font-semibold text-[11px] flex items-center gap-1.5 ${
                  isDark ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                <ShapeIcon shapeId={getMatchingShapeId(selectedElement)} className="w-3.5 h-3.5 text-indigo-500" />
                <span>{language === 'Türkçe' ? 'Şekli Değiştir' : 'Change Shape'}</span>
              </label>
              <button
                type="button"
                onClick={() => setIsMorphPopoverOpen((prev) => !prev)}
                className="text-[10px] text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium flex items-center gap-0.5 cursor-pointer"
              >
                <span>{isMorphPopoverOpen ? (language === 'Türkçe' ? 'Kapat' : 'Close') : (language === 'Türkçe' ? 'Tümü' : 'All')}</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isMorphPopoverOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {/* Quick 6 Primary Shapes row */}
            <div className="grid grid-cols-6 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#282832]">
              {PRIMARY_MORPH_SHAPES.map((item) => {
                const isSelected = item.id === getMatchingShapeId(selectedElement);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => morphShape(selectedElement.id, item.type, item.customShape, item.edgeType)}
                    title={language === 'Türkçe' ? item.labelTr : item.labelEn}
                    className={`flex items-center justify-center p-1.5 rounded-lg transition-all ${
                      isSelected
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold ring-1 ring-indigo-400'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <ShapeIcon shapeId={item.id} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>

            {/* Expanded Full Shape Picker if opened */}
            {isMorphPopoverOpen && (
              <div className="mt-1 animate-in fade-in duration-150">
                <ShapeMorphPicker onSelect={() => setIsMorphPopoverOpen(false)} />
              </div>
            )}
          </div>
        )}

        {/* 1. STROKE / TEXT COLOR (2 ROWS OF 5 COLORS) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              className={`font-semibold text-[11px] ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {isTextMode ? 'Text color' : 'Stroke'}
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-[9.5px] text-slate-400 opacity-75">
                {language === 'Türkçe' ? 'Çift tık: Değiştir' : '2x click: Edit'}
              </span>
              <button
                type="button"
                onClick={() => resetStrokePalette(isDark)}
                title={
                  language === 'Türkçe'
                    ? 'Varsayılan renklere sıfırla'
                    : 'Reset to default colors'
                }
                className={`p-0.5 rounded transition-colors ${
                  isDark
                    ? 'text-slate-500 hover:text-slate-300 hover:bg-[#282832]'
                    : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                }`}
              >
                <RotateCcw className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 2 Rows of 5 Colors */}
            <div className="grid grid-cols-5 gap-1.5 flex-1">
              {strokeColors.map((c, index) => {
                const isSelected =
                  currentStrokeColor.toLowerCase() === c.toLowerCase();
                return (
                  <div key={`stroke-${index}`} className="relative group">
                    <button
                      type="button"
                      onClick={() => setStrokeColor(c)}
                      onDoubleClick={() => {
                        strokeColorInputRefs.current[index]?.click();
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        strokeColorInputRefs.current[index]?.click();
                      }}
                      title={`${c} (${
                        language === 'Türkçe'
                          ? 'Seçmek için tıkla, rengi değiştirmek ve kaydetmek için çift tıkla veya sağ tıkla'
                          : 'Click to select, double-click or right-click to customize'
                      })`}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                        isSelected
                          ? isDark
                            ? 'ring-2 ring-indigo-400 scale-110 shadow-sm border-white/20'
                            : 'ring-2 ring-indigo-500 scale-110 shadow-sm border-black/10'
                          : 'hover:scale-105 border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {isSelected && (
                        <Check
                          className={`w-3 h-3 ${
                            c.toLowerCase() === '#f8fafc' ||
                            c.toLowerCase() === '#ffffff' ||
                            c.toLowerCase() === '#fde047' ||
                            c.toLowerCase() === '#eab308'
                              ? 'text-slate-900'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                    {/* Hidden color picker input for this specific swatch */}
                    <input
                      ref={(el) => (strokeColorInputRefs.current[index] = el)}
                      type="color"
                      value={c.startsWith('#') ? c : '#1e293b'}
                      onChange={(e) => {
                        const newColor = e.target.value;
                        setStrokePaletteColor(index, newColor, isDark);
                        setStrokeColor(newColor);
                      }}
                      className="sr-only"
                    />
                  </div>
                );
              })}
            </div>

            {/* Divider */}
            <div
              className={`w-[1px] h-12 mx-0.5 ${
                isDark ? 'bg-[#31313c]' : 'bg-slate-200'
              }`}
            />

            {/* Custom color picker button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => customStrokeInputRef.current?.click()}
                title={
                  language === 'Türkçe'
                    ? 'Özel Renk Seç (Tıkla ve seç)'
                    : 'Custom Color'
                }
                className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-transform hover:scale-105 shadow-sm ${
                  isDark ? 'border-[#3f3f4e]' : 'border-slate-300'
                }`}
                style={{ backgroundColor: currentStrokeColor }}
              >
                <Paintbrush className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
              </button>
              <input
                ref={customStrokeInputRef}
                type="color"
                value={
                  currentStrokeColor.startsWith('#')
                    ? currentStrokeColor
                    : '#1e293b'
                }
                onChange={(e) => {
                  const newColor = e.target.value;
                  setStrokeColor(newColor);
                  const matchIdx = strokeColors.findIndex(
                    (sc) => sc.toLowerCase() === currentStrokeColor.toLowerCase()
                  );
                  if (matchIdx !== -1) {
                    setStrokePaletteColor(matchIdx, newColor, isDark);
                  }
                }}
                className="sr-only"
              />
            </div>
          </div>
        </div>

        {/* 2. TEXT SPECIFIC: FONT FAMILY DROPDOWN MENU */}
        {showTextControls && (
          <div className="flex flex-col gap-1.5 relative">
            <div className="flex items-center justify-between">
              <label
                className={`font-semibold text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {language === 'Türkçe' ? 'Yazı Tipi (Font)' : 'Font family'}
              </label>
              <span className="text-[10px] text-indigo-500 font-medium">
                {language === 'Türkçe' ? activeFontDef.categoryLabelTr : activeFontDef.categoryLabelEn}
              </span>
            </div>

            {/* Main Font Select Dropdown Trigger Button */}
            <button
              ref={moreFontsBtnRef}
              id="font-dropdown-btn"
              type="button"
              onClick={() => setIsFontFlyoutOpen((prev) => !prev)}
              title={language === 'Türkçe' ? 'Yazı tipi açılır menüsünü aç' : 'Open font dropdown menu'}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs transition-all shadow-sm ${
                isFontFlyoutOpen
                  ? isDark
                    ? 'bg-[#2a2a38] border-indigo-500/60 ring-2 ring-indigo-500/20'
                    : 'bg-white border-indigo-400 ring-2 ring-indigo-100'
                  : isDark
                  ? 'bg-[#282832] border-[#383846] hover:bg-[#2d2d3a] text-slate-100'
                  : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="flex items-center justify-center w-5 h-5 rounded-md bg-indigo-500/10 text-indigo-500 shrink-0">
                  {activeFontDef.styleCategory === 'handwriting' && <PenLine className="w-3.5 h-3.5" />}
                  {activeFontDef.styleCategory === 'mono' && <Terminal className="w-3.5 h-3.5" />}
                  {activeFontDef.styleCategory === 'sans' && <span className="font-bold text-xs">A</span>}
                  {activeFontDef.styleCategory === 'serif' && <span className="font-serif italic text-xs">S</span>}
                  {activeFontDef.styleCategory === 'display' && <span className="font-black text-xs">H</span>}
                </span>
                <span
                  className="font-medium truncate text-left text-xs"
                  style={{ fontFamily: activeFontDef.fontFamilyCss }}
                >
                  {activeFontDef.name}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0 text-slate-400">
                <span
                  className="text-[10px] opacity-75 hidden sm:inline"
                  style={{ fontFamily: activeFontDef.fontFamilyCss }}
                >
                  Aa
                </span>
                {isFontFlyoutOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </div>
            </button>

            {/* Quick 1-Click Font Selector Chips: Caveat, Comic Neue, Roboto Mono */}
            <div className="grid grid-cols-3 gap-1 pt-0.5">
              {[
                { id: 'caveat', name: 'Caveat', label: 'El Yazısı', icon: PenLine },
                { id: 'comic-neue', name: 'Comic', label: 'Çizgi', icon: Sparkles },
                { id: 'roboto-mono', name: 'Mono', label: 'Kod', icon: Terminal },
              ].map((qf) => {
                const isSelected = normalizedCurrentFont === qf.id;
                const Icon = qf.icon;
                return (
                  <button
                    key={qf.id}
                    type="button"
                    onClick={() => {
                      setFontFamily(qf.id);
                      setIsFontFlyoutOpen(false);
                    }}
                    title={`${qf.name} (${qf.label})`}
                    className={`flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10.5px] font-medium border transition-all ${
                      isSelected
                        ? isDark
                          ? 'bg-[#3b387e] border-indigo-500/50 text-[#e0e7ff] font-semibold shadow-sm'
                          : 'bg-indigo-600 border-indigo-600 text-white font-semibold shadow-sm'
                        : isDark
                        ? 'bg-[#282832]/80 border-[#383846] text-slate-300 hover:bg-[#323240] hover:text-white'
                        : 'bg-slate-100 border-slate-200/80 text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="truncate">{qf.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. TEXT SPECIFIC: FONT SIZE */}
        {showTextControls && (
          <div className="flex flex-col gap-1.5">
            <label
              className={`font-semibold text-[11px] ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Font size
            </label>
            <div
              className={`grid grid-cols-4 gap-1 p-1 rounded-xl ${
                isDark ? 'bg-[#282832]' : 'bg-slate-100'
              }`}
            >
              {FONT_SIZES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setFontSize(item.value)}
                  className={`py-1 rounded-lg text-xs font-semibold transition-all ${
                    currentFontSize === item.value
                      ? isDark
                        ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm'
                        : 'bg-indigo-600 text-white shadow-sm'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}



        {/* 4.5. TEXT SPECIFIC: RICH TEXT FORMATTING TOOLBAR */}
        {showTextControls && (
          <div className="flex flex-col gap-1.5">
            <label
              className={`font-semibold text-[11px] ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {language === 'Türkçe' ? 'Metin Biçimi' : 'Text style'}
            </label>
            <div
              className={`grid grid-cols-6 gap-1 p-1 rounded-xl ${
                isDark ? 'bg-[#282832]' : 'bg-slate-100'
              }`}
            >
              {/* Bold */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const next = !currentBold;
                  setBold(next);
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'bold' } })
                  );
                }}
                title={language === 'Türkçe' ? 'Kalın (Ctrl+B)' : 'Bold (Ctrl+B)'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  currentBold
                    ? isDark
                      ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-bold ring-1 ring-indigo-400/50'
                      : 'bg-indigo-600 text-white shadow-sm font-bold'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Bold className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>

              {/* Italic */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const next = !currentItalic;
                  setItalic(next);
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'italic' } })
                  );
                }}
                title={language === 'Türkçe' ? 'İtalik (Ctrl+I)' : 'Italic (Ctrl+I)'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  currentItalic
                    ? isDark
                      ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm ring-1 ring-indigo-400/50'
                      : 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>

              {/* Underline */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const next = !currentUnderline;
                  setUnderline(next);
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'underline' } })
                  );
                }}
                title={language === 'Türkçe' ? 'Altı Çizili (Ctrl+U)' : 'Underline (Ctrl+U)'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  currentUnderline
                    ? isDark
                      ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm ring-1 ring-indigo-400/50'
                      : 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Underline className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>

              {/* Code */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'code' } })
                  );
                }}
                title={language === 'Türkçe' ? 'Kod Rozeti (Ctrl+E)' : 'Inline Code (Ctrl+E)'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
              </button>

              {/* Bullet List */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'list' } })
                  );
                }}
                title={language === 'Türkçe' ? 'Madde İşaretli Liste' : 'Bullet List'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>

              {/* Numbered List */}
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('whiteboard:format-text', { detail: { command: 'numbered' } })
                  );
                }}
                title={language === 'Türkçe' ? 'Numaralı Liste' : 'Numbered List'}
                className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* SHAPE SPECIFIC: BACKGROUND COLOR & FILL (STRICTLY 1 ROW OF COLORS) */}
        {showFillOptions && (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  className={`font-semibold text-[11px] ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  Background
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9.5px] text-slate-400 opacity-75">
                    {language === 'Türkçe' ? 'Çift tık: Değiştir' : '2x click: Edit'}
                  </span>
                  <button
                    type="button"
                    onClick={resetBgPalette}
                    title={
                      language === 'Türkçe'
                        ? 'Varsayılan renklere sıfırla'
                        : 'Reset default background colors'
                    }
                    className={`p-0.5 rounded transition-colors ${
                      isDark
                        ? 'text-slate-500 hover:text-slate-300 hover:bg-[#282832]'
                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>

              {/* STRICTLY 1 ROW: 6 Equal Columns (Transparent + 5 Swatches) */}
              <div className="grid grid-cols-6 gap-1.5 w-full">
                {/* Transparent button */}
                <button
                  type="button"
                  onClick={() => setBackgroundColor('transparent')}
                  title={language === 'Türkçe' ? 'Saydam (Renk yok)' : 'Transparent'}
                  className={`w-full aspect-square rounded-lg border flex items-center justify-center transition-all ${
                    backgroundColor === 'transparent'
                      ? 'ring-2 ring-indigo-500 scale-105 shadow-sm'
                      : 'hover:scale-105'
                  } ${
                    isDark
                      ? 'border-[#3f3f4e] bg-[#282832]'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <Ban className="w-3.5 h-3.5 text-red-500" />
                </button>

                {/* 5 Background Color Swatches */}
                {bgColors.slice(0, 5).map((c, index) => {
                  const isSelected =
                    backgroundColor.toLowerCase() === c.toLowerCase();
                  return (
                    <div key={`bg-${index}`} className="relative group w-full aspect-square">
                      <button
                        type="button"
                        onClick={() => setBackgroundColor(c)}
                        onDoubleClick={() => {
                          bgColorInputRefs.current[index]?.click();
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          bgColorInputRefs.current[index]?.click();
                        }}
                        title={`${c} (${
                          language === 'Türkçe'
                            ? 'Seçmek için tıkla, rengi değiştirmek için çift tıkla'
                            : 'Click to select, double-click to customize'
                        })`}
                        className={`w-full h-full rounded-lg border flex items-center justify-center transition-all ${
                          isSelected
                            ? 'ring-2 ring-indigo-500 scale-105 shadow-sm border-transparent'
                            : 'hover:scale-105 border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      >
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-slate-800" />
                        )}
                      </button>
                      <input
                        ref={(el) => (bgColorInputRefs.current[index] = el)}
                        type="color"
                        value={c.startsWith('#') ? c : '#ffffff'}
                        onChange={(e) => {
                          const newColor = e.target.value;
                          setBgPaletteColor(index, newColor);
                          setBackgroundColor(newColor);
                        }}
                        className="sr-only"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                className={`font-semibold text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Fill style
              </label>
              <div
                className={`grid grid-cols-4 gap-1 p-1 rounded-xl ${
                  isDark ? 'bg-[#282832]' : 'bg-slate-100'
                }`}
              >
                {FILL_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setFillStyle(style)}
                    className={`py-1 px-1.5 rounded-lg capitalize text-[10px] font-medium transition-all ${
                      fillStyle === style
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {style === 'cross-hatch' ? 'Cross' : style}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* SHAPE & ARROW SPECIFIC: STROKE WIDTH, STYLE, SLOPPINESS, ARROW CONTROLS */}
        {!isTextMode && (
          <>
            {/* STROKE WIDTH */}
            <div className="flex flex-col gap-1.5">
              <label
                className={`font-semibold text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Stroke width
              </label>
              <div
                className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${
                  isDark ? 'bg-[#282832]' : 'bg-slate-100'
                }`}
              >
                {STROKE_WIDTHS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setStrokeWidth(item.value)}
                    title={`${item.label} (${item.value}px)`}
                    className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                      currentStrokeWidth === item.value
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <div className={`w-4 ${item.barH} bg-current rounded-full`} />
                  </button>
                ))}
              </div>
            </div>

            {/* STROKE STYLE */}
            <div className="flex flex-col gap-1.5">
              <label
                className={`font-semibold text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Stroke style
              </label>
              <div
                className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${
                  isDark ? 'bg-[#282832]' : 'bg-slate-100'
                }`}
              >
                {STROKE_STYLES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setStrokeStyle(item.value)}
                    title={item.label}
                    className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                      currentStrokeStyle === item.value
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    {item.value === 'solid' && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <line
                          x1="4"
                          y1="12"
                          x2="20"
                          y2="12"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                    {item.value === 'dashed' && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <line
                          x1="4"
                          y1="12"
                          x2="20"
                          y2="12"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeDasharray="3.5 3.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                    {item.value === 'dotted' && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <line
                          x1="4"
                          y1="12"
                          x2="20"
                          y2="12"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeDasharray="1.2 3.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* SLOPPINESS */}
            <div className="flex flex-col gap-1.5">
              <label
                className={`font-semibold text-[11px] ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Sloppiness
              </label>
              <div
                className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${
                  isDark ? 'bg-[#282832]' : 'bg-slate-100'
                }`}
              >
                {SLOPPINESS_LEVELS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setRoughness(item.value)}
                    title={`${item.label} (${item.value})`}
                    className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                      currentRoughness === item.value
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    {item.value === 0 && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M4 13C8 10 16 14 20 11"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                    {item.value === 1.2 && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M4 12C8 9 12 15 16 11C18 9.5 19 11.5 20 11"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                        <path
                          d="M4 14C8 11 12 16 16 12C18 10.5 19 12.5 20 12"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          opacity="0.6"
                        />
                      </svg>
                    )}
                    {item.value === 2.5 && (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                        <path
                          d="M4 13C7 9 12 16 17 10L20 11"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M3.5 11.5C8 8.5 13 15.5 17.5 10L20.5 11.5"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          opacity="0.7"
                        />
                        <path
                          d="M5 14.5C8.5 11 13.5 16.5 18 11.5"
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeLinecap="round"
                          opacity="0.5"
                        />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* EDGES (Tools 2 & 3: Rectangle & Diamond) */}
            {isEdgeMode && (
              <div className="flex flex-col gap-1.5">
                <label
                  className={`font-semibold text-[11px] ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  Edges
                </label>
                <div
                  className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${
                    isDark ? 'bg-[#282832]' : 'bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setEdgeType('sharp')}
                    title="Sharp edges"
                    className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                      currentEdgeType === 'sharp'
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <rect
                        x="5"
                        y="5"
                        width="14"
                        height="14"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeDasharray="2 2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEdgeType('round')}
                    title="Round edges"
                    className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                      currentEdgeType === 'round'
                        ? isDark
                          ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                          : 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : isDark
                        ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                      <rect
                        x="5"
                        y="5"
                        width="14"
                        height="14"
                        rx="4"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeDasharray="2 2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* ARROW SPECIFIC: ARROW TYPE & ARROWHEADS */}
            {isArrowMode && (
              <>
                <div className="flex flex-col gap-1.5">
                  <label
                    className={`font-semibold text-[11px] ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Arrow type
                  </label>
                  <div
                    className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${
                      isDark ? 'bg-[#282832]' : 'bg-slate-100'
                    }`}
                  >
                    {ARROW_TYPES.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setArrowType(item.value)}
                        title={item.label}
                        className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                          currentArrowType === item.value
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                              : 'bg-indigo-600 text-white shadow-sm font-semibold'
                            : isDark
                            ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                        }`}
                      >
                        {item.value === 'sharp' && (
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <line
                              x1="6"
                              y1="18"
                              x2="17"
                              y2="7"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <polyline
                              points="10 7 17 7 17 14"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        {item.value === 'round' && (
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M5 18C7 13 11 8 17 8"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <polyline
                              points="12 5 17 8 13 12"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                        {item.value === 'elbow' && (
                          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M5 17H11V8H17"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <polyline
                              points="13 5 17 8 13 11"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Obstacle Avoidance Toggle for Elbow Arrows */}
                {currentArrowType === 'elbow' && (
                  <div
                    className={`flex items-center justify-between p-2.5 rounded-xl text-xs border transition-colors ${
                      isDark
                        ? 'bg-[#22222b] border-[#32323e]'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className={`font-semibold text-[11px] ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                        Engelden Kaçınma
                      </span>
                      <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Şekillerin etrafından akıllı dolaş
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const currentVal = selectedElement?.avoidObstacles !== false;
                        if (selectedElement) {
                          const elements = useStore.getState().elements;
                          const updated = elements.map((el) => {
                            if (el.id === selectedElement.id) {
                              const newEl = { ...el, avoidObstacles: !currentVal, elbowPoints: undefined };
                              return { ...newEl, elbowPoints: getElbowPoints(newEl, elements) };
                            }
                            return el;
                          });
                          useStore.getState().setElements(updated);
                        }
                      }}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        selectedElement?.avoidObstacles !== false
                          ? 'bg-indigo-600'
                          : isDark
                          ? 'bg-neutral-700'
                          : 'bg-slate-300'
                      }`}
                      role="switch"
                      aria-checked={selectedElement?.avoidObstacles !== false}
                      title="Engellerin etrafından otomatik dolaş / Akıllı rota"
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          selectedElement?.avoidObstacles !== false ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label
                    className={`font-semibold text-[11px] ${
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    Arrowheads
                  </label>
                  <div
                    className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${
                      isDark ? 'bg-[#282832]' : 'bg-slate-100'
                    }`}
                  >
                    <button
                      ref={arrowheadStartBtnRef}
                      type="button"
                      onClick={() =>
                        setActiveArrowheadPopover((prev) =>
                          prev === 'start' ? null : 'start'
                        )
                      }
                      title={`Start arrowhead: ${currentArrowheadStart}`}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                        activeArrowheadPopover === 'start'
                          ? isDark
                            ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold ring-1 ring-indigo-400/50'
                            : 'bg-indigo-600 text-white shadow-sm font-semibold'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      <ArrowheadSvgIcon
                        type={currentArrowheadStart}
                        isStart={true}
                        className="w-6 h-5"
                      />
                    </button>
                    <button
                      ref={arrowheadEndBtnRef}
                      type="button"
                      onClick={() =>
                        setActiveArrowheadPopover((prev) =>
                          prev === 'end' ? null : 'end'
                        )
                      }
                      title={`End arrowhead: ${currentArrowheadEnd}`}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all ${
                        activeArrowheadPopover === 'end'
                          ? isDark
                            ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold ring-1 ring-indigo-400/50'
                            : 'bg-indigo-600 text-white shadow-sm font-semibold'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      <ArrowheadSvgIcon
                        type={currentArrowheadEnd}
                        isStart={false}
                        className="w-6 h-5"
                      />
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {/* 5. OPACITY */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-semibold text-[11px]">
            <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
              Opacity
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {currentOpacity}%
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={currentOpacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer h-1.5 rounded-lg bg-slate-200 dark:bg-slate-700"
          />
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono px-0.5">
            <span>0</span>
            <span>100</span>
          </div>
        </div>

        {/* 6. LAYERS */}
        <div className="flex flex-col gap-1.5">
          <label
            className={`font-semibold text-[11px] ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            Layers
          </label>
          <div
            className={`grid grid-cols-4 gap-1 p-1 rounded-xl ${
              isDark ? 'bg-[#282832]' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={sendToBack}
              disabled={!selectedId}
              title="Send to back"
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !selectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={sendBackward}
              disabled={!selectedId}
              title="Send backward"
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !selectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={bringForward}
              disabled={!selectedId}
              title="Bring forward"
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !selectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={bringToFront}
              disabled={!selectedId}
              title="Bring to front"
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !selectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <ArrowUpToLine className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 7. ACTIONS */}
        <div className="flex flex-col gap-1.5">
          <label
            className={`font-semibold text-[11px] ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            Actions
          </label>
          <div
            className={`grid grid-cols-7 gap-1 p-1 rounded-xl ${
              isDark ? 'bg-[#282832]' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={async () => {
                const res = await copySelected();
                if (res) {
                  setCopiedFeedback(true);
                  setTimeout(() => setCopiedFeedback(false), 1500);
                }
              }}
              disabled={!effectiveSelectedId}
              title={
                copiedFeedback
                  ? language === 'Türkçe'
                    ? 'Kopyalandı!'
                    : 'Copied!'
                  : language === 'Türkçe'
                  ? 'Kopyala (Ctrl+C)'
                  : 'Copy (Ctrl+C)'
              }
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !effectiveSelectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : copiedFeedback
                  ? 'bg-emerald-500/20 text-emerald-400 font-semibold'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {copiedFeedback ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={duplicateSelected}
              disabled={!effectiveSelectedId}
              title={language === 'Türkçe' ? 'Çoğalt (Ctrl+D)' : 'Duplicate (Ctrl+D)'}
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !effectiveSelectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <CopyPlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              disabled={!effectiveSelectedId}
              title={language === 'Türkçe' ? 'Sil' : 'Delete'}
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !effectiveSelectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : 'text-red-500 hover:bg-red-500/10'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowLinkModal((prev) => !prev)}
              disabled={!effectiveSelectedId}
              title={
                selectedElement?.link
                  ? `Link: ${selectedElement.link}`
                  : language === 'Türkçe'
                  ? 'Bağlantı ekle'
                  : 'Add link'
              }
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !effectiveSelectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : selectedElement?.link
                  ? 'text-indigo-400 font-bold bg-indigo-500/15'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleLockSelected}
              disabled={!effectiveSelectedId}
              title={
                selectedElement?.locked
                  ? language === 'Türkçe'
                    ? 'Kilidi Aç'
                    : 'Unlock'
                  : language === 'Türkçe'
                    ? 'Kilitle'
                    : 'Lock'
              }
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !selectedId
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : selectedElement?.locked
                  ? 'text-amber-500 bg-amber-500/20 font-bold ring-1 ring-amber-500/40'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {selectedElement?.locked ? (
                <Lock className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <Unlock className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={groupSelected}
              disabled={!canGroup}
              title={
                language === 'Türkçe'
                  ? 'Seçimi Grupla (Ctrl+G)'
                  : 'Group Selection (Ctrl+G)'
              }
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !canGroup
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Group className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={ungroupSelected}
              disabled={!canUngroup}
              title={
                language === 'Türkçe'
                  ? 'Grubu Dağıt (Ctrl+Shift+G)'
                  : 'Ungroup Selection (Ctrl+Shift+G)'
              }
              className={`py-1 rounded-lg flex items-center justify-center transition-all ${
                !canUngroup
                  ? 'opacity-40 cursor-not-allowed text-slate-500'
                  : isDark
                  ? 'text-slate-300 hover:bg-[#383846]'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Ungroup className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Link Input Modal */}
          {showLinkModal && selectedId && (
            <div
              className={`p-2.5 rounded-xl border flex flex-col gap-2 mt-1 animate-in fade-in duration-100 ${
                isDark
                  ? 'bg-[#282832] border-[#3f3f4e]'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span>Attach URL link</span>
                {selectedElement?.link && (
                  <a
                    href={selectedElement.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline flex items-center gap-1 text-[10px]"
                  >
                    Open <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>
              <input
                type="url"
                placeholder="https://example.com"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveLink();
                }}
                className={`w-full px-2 py-1 rounded-lg border outline-none text-xs ${
                  isDark
                    ? 'bg-[#1e1e24] border-[#3a3a48] text-slate-100'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="px-2 py-0.5 rounded text-[10px] text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveLink}
                  className="px-2.5 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-[10px] shadow-sm"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* TOOL PRESET CARD FOR 2, 3, 4, 5, 6, 8 (EN ALT KISIMDA) */}
        {targetPresetTool && (
          <div className="mt-2 pt-2 border-t border-slate-200/80 dark:border-[#31313c]/80 flex flex-col gap-1.5">
            <span className="text-[10px] font-medium text-slate-400 px-1 uppercase tracking-wider">
              {language === 'Türkçe' ? 'Öğe Set Ayarları' : 'Tool Presets'}
            </span>
            <div
              className={`p-2.5 rounded-xl border flex flex-col gap-2 transition-colors ${
                toolPresets[targetPresetTool]
                  ? isDark
                    ? 'bg-indigo-950/30 border-indigo-800/50 text-indigo-200'
                    : 'bg-indigo-50/80 border-indigo-200 text-indigo-900'
                  : isDark
                  ? 'bg-[#252530] border-[#373746] text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-[11px]">
                  <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                  <span>
                    {targetPresetTool === 'rectangle'
                      ? '2: Dikdörtgen'
                      : targetPresetTool === 'diamond'
                      ? '3: Eşkenar Dörtgen'
                      : targetPresetTool === 'ellipse'
                      ? '4: Elips'
                      : targetPresetTool === 'arrow'
                      ? '5: Ok'
                      : targetPresetTool === 'line'
                      ? '6: Çizgi'
                      : '8: Metin'}{' '}
                    Seti
                  </span>
                </div>
                {toolPresets[targetPresetTool] ? (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                    <span>Hafızada</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-normal text-slate-400">
                    Varsayılan
                  </span>
                )}
              </div>

              {presetSavedToast && (
                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
                  {presetSavedToast}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  onClick={handleSaveCurrentAsPreset}
                  title="Mevcut özellikleri bu araç için hafızaya varsayılan set olarak kaydet"
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] shadow-sm transition-all active:scale-95"
                >
                  <Save className="w-3 h-3" />
                  <span>Set Olarak Kaydet</span>
                </button>

                <button
                  onClick={() => setActivePresetModalTool(targetPresetTool)}
                  title="Öğe set ayarlarını aç ve düzenle"
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>

                {toolPresets[targetPresetTool] && (
                  <button
                    onClick={() => resetToolPreset(targetPresetTool)}
                    title="Varsayılan fabrika ayarlarına dön"
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* INDEPENDENT "MORE FONTS" PANEL (Rendered beside the stroke panel) */}
      {showTextControls && isFontFlyoutOpen && (
        <div
          ref={fontFlyoutRef}
          id="more-fonts-panel"
          style={{ top: `${flyoutTop}px`, left: '252px' }}
          className={`fixed z-40 w-64 p-3 rounded-2xl border shadow-2xl flex flex-col gap-2.5 text-xs backdrop-blur-md select-none animate-in fade-in slide-in-from-left-2 duration-150 ${
            isDark
              ? 'bg-[#1e1e24]/98 border-[#31313c] text-slate-100 shadow-black/70'
              : 'bg-white/98 border-slate-200 text-slate-800 shadow-slate-300/60'
          }`}
        >
          {/* Subtle pointer indicator pointing to stroke panel */}
          <div
            className={`absolute -left-1.5 top-6 w-3 h-3 rotate-45 border-l border-b ${
              isDark
                ? 'bg-[#1e1e24] border-[#31313c]'
                : 'bg-white border-slate-200'
            }`}
          />

          {/* Quick Search input header */}
          <div className="flex items-center justify-between gap-1.5">
            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border flex-1 ${
                isDark
                  ? 'bg-[#282832] border-[#3a3a48] text-slate-100'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={fontSearch}
                onChange={(e) => setFontSearch(e.target.value)}
                placeholder="Quick search"
                className="w-full bg-transparent outline-none text-xs placeholder:text-slate-400"
                autoFocus
              />
            </div>
            <button
              type="button"
              onClick={() => setIsFontFlyoutOpen(false)}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Categorized font groups */}
          <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-0.5">
            {/* Custom Installed Fonts */}
            {customFonts.length > 0 && (
              <div className="flex flex-col gap-1 border-b pb-2 mb-0.5 border-slate-200/20">
                <span className="text-[10.5px] font-semibold text-indigo-400 px-1 flex items-center justify-between">
                  <span>✨ {language === 'Türkçe' ? 'Yüklediğim Özel Fontlar' : 'Custom Installed Fonts'}</span>
                  <span className="text-[9px] opacity-75">{customFonts.length} font</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  {customFonts.map((cf) => {
                    const isSelected = normalizedCurrentFont === cf.id || currentFontFamily === cf.id;
                    return (
                      <button
                        key={cf.id}
                        type="button"
                        onClick={() => {
                          setFontFamily(cf.id);
                          setIsFontFlyoutOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                              : 'bg-indigo-50 text-indigo-600 font-semibold shadow-sm'
                            : isDark
                            ? 'hover:bg-[#2a2a36] text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span
                              className="text-xs truncate font-medium"
                              style={{ fontFamily: cf.fontFamilyCss }}
                            >
                              {cf.name}
                            </span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-indigo-500/10 text-indigo-400">
                              {cf.source === 'google' ? 'Google' : 'Dosya'}
                            </span>
                          </div>
                          <span
                            className="text-[11px] opacity-75 mt-0.5 truncate pl-5"
                            style={{ fontFamily: cf.fontFamilyCss }}
                          >
                            Örnek yazı 123
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Handwriting fonts: Caveat & Comic Neue */}
            {handwritingFonts.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[10.5px] font-semibold text-slate-400 px-1 flex items-center justify-between">
                  <span>✍️ {language === 'Türkçe' ? 'El Yazısı' : 'Handwriting'}</span>
                  <span className="text-[9px] opacity-75">Caveat • Comic Neue</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  {handwritingFonts.map((f) => {
                    const isSelected = normalizedCurrentFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFontFamily(f.id);
                          setIsFontFlyoutOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                              : 'bg-indigo-50 text-indigo-600 font-semibold shadow-sm'
                            : isDark
                            ? 'hover:bg-[#2a2a36] text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            {f.iconType === 'pen' ? (
                              <PenLine className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                            )}
                            <span
                              className="text-xs truncate font-medium"
                              style={{ fontFamily: f.fontFamilyCss }}
                            >
                              {f.familyDisplayName}
                            </span>
                          </div>
                          <span
                            className="text-[11px] opacity-75 mt-0.5 truncate pl-5"
                            style={{ fontFamily: f.fontFamilyCss }}
                          >
                            {f.sampleText}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Monospace code fonts: Roboto Mono */}
            {monoFonts.length > 0 && (
              <div className="flex flex-col gap-1 border-t pt-2 border-slate-200/20">
                <span className="text-[10.5px] font-semibold text-slate-400 px-1 flex items-center justify-between">
                  <span>💻 {language === 'Türkçe' ? 'Monospace & Kod' : 'Monospace Code'}</span>
                  <span className="text-[9px] opacity-75">Roboto Mono</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  {monoFonts.map((f) => {
                    const isSelected = normalizedCurrentFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFontFamily(f.id);
                          setIsFontFlyoutOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                              : 'bg-indigo-50 text-indigo-600 font-semibold shadow-sm'
                            : isDark
                            ? 'hover:bg-[#2a2a36] text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span
                              className="text-xs truncate font-medium font-mono"
                              style={{ fontFamily: f.fontFamilyCss }}
                            >
                              {f.familyDisplayName}
                            </span>
                          </div>
                          <span
                            className="text-[10.5px] opacity-75 mt-0.5 truncate pl-5 font-mono"
                            style={{ fontFamily: f.fontFamilyCss }}
                          >
                            {f.sampleText}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Modern Sans-Serif: Nunito & Plus Jakarta Sans */}
            {sansFonts.length > 0 && (
              <div className="flex flex-col gap-1 border-t pt-2 border-slate-200/20">
                <span className="text-[10.5px] font-semibold text-slate-400 px-1 flex items-center justify-between">
                  <span>🔤 {language === 'Türkçe' ? 'Sans-Serif (Düz & Temiz)' : 'Modern Sans-Serif'}</span>
                  <span className="text-[9px] opacity-75">Nunito • Jakarta</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  {sansFonts.map((f) => {
                    const isSelected = normalizedCurrentFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFontFamily(f.id);
                          setIsFontFlyoutOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                              : 'bg-indigo-50 text-indigo-600 font-semibold shadow-sm'
                            : isDark
                            ? 'hover:bg-[#2a2a36] text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="w-3.5 h-3.5 flex items-center justify-center font-bold text-xs text-blue-400 shrink-0">
                              A
                            </span>
                            <span
                              className="text-xs truncate font-medium"
                              style={{ fontFamily: f.fontFamilyCss }}
                            >
                              {f.familyDisplayName}
                            </span>
                          </div>
                          <span
                            className="text-[11px] opacity-75 mt-0.5 truncate pl-5"
                            style={{ fontFamily: f.fontFamilyCss }}
                          >
                            {f.sampleText}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Serif & Display */}
            {otherFonts.length > 0 && (
              <div className="flex flex-col gap-1 border-t pt-2 border-slate-200/20">
                <span className="text-[10.5px] font-semibold text-slate-400 px-1 flex items-center justify-between">
                  <span>📖 {language === 'Türkçe' ? 'Serif & Başlık' : 'Serif & Display'}</span>
                  <span className="text-[9px] opacity-75">Playfair • Lilita</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  {otherFonts.map((f) => {
                    const isSelected = normalizedCurrentFont === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFontFamily(f.id);
                          setIsFontFlyoutOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] font-semibold shadow-sm'
                              : 'bg-indigo-50 text-indigo-600 font-semibold shadow-sm'
                            : isDark
                            ? 'hover:bg-[#2a2a36] text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            {f.styleCategory === 'serif' ? (
                              <span className="w-3.5 h-3.5 flex items-center justify-center font-serif italic text-xs text-yellow-400 shrink-0">
                                S
                              </span>
                            ) : (
                              <span className="w-3.5 h-3.5 flex items-center justify-center font-black text-xs text-purple-400 shrink-0">
                                H
                              </span>
                            )}
                            <span
                              className="text-xs truncate font-medium"
                              style={{ fontFamily: f.fontFamilyCss }}
                            >
                              {f.familyDisplayName}
                            </span>
                          </div>
                          <span
                            className="text-[11px] opacity-75 mt-0.5 truncate pl-5"
                            style={{ fontFamily: f.fontFamilyCss }}
                          >
                            {f.sampleText}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="w-4 h-4 text-indigo-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Download & Upload Font Button at bottom of flyout */}
            <div className="pt-2 border-t border-slate-200/20">
              <button
                type="button"
                onClick={() => {
                  setIsFontFlyoutOpen(false);
                  setIsFontManagerOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{language === 'Türkçe' ? '➕ Font İndir & Yükle' : '➕ Download & Upload Fonts'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INDEPENDENT ARROWHEAD SELECTION POPOVER */}
      {isArrowMode && activeArrowheadPopover && (
        <div
          ref={arrowheadPopoverRef}
          id="arrowhead-popover"
          style={{ top: `${arrowheadPopoverTop}px`, left: '252px' }}
          className={`fixed z-40 w-[236px] p-2.5 rounded-2xl border shadow-2xl flex flex-col gap-2.5 text-xs backdrop-blur-md select-none animate-in fade-in slide-in-from-left-2 duration-150 ${
            isDark
              ? 'bg-[#1e1e24]/98 border-[#31313c] text-slate-100 shadow-black/70'
              : 'bg-white/98 border-slate-200 text-slate-800 shadow-slate-300/60'
          }`}
        >
          {/* Pointer indicator */}
          <div
            className={`absolute -left-1.5 top-6 w-3 h-3 rotate-45 border-l border-b ${
              isDark
                ? 'bg-[#1e1e24] border-[#31313c]'
                : 'bg-white border-slate-200'
            }`}
          />

          {/* Standard row (4 options: none, arrow, triangle, triangle-outline) */}
          <div
            className={`grid grid-cols-4 gap-1 p-1 rounded-xl ${
              isDark ? 'bg-[#282832]' : 'bg-slate-100'
            }`}
          >
            {STANDARD_ARROWHEADS.map((opt) => {
              const currentVal =
                activeArrowheadPopover === 'start'
                  ? currentArrowheadStart
                  : currentArrowheadEnd;
              const isSelected = currentVal === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    if (activeArrowheadPopover === 'start') {
                      setArrowheadStart(opt.value);
                    } else {
                      setArrowheadEnd(opt.value);
                    }
                  }}
                  title={`${opt.label}${opt.shortcut ? ` (${opt.shortcut.toUpperCase()})` : ''}`}
                  className={`h-9 rounded-lg flex items-center justify-center relative transition-all ${
                    isSelected
                      ? isDark
                        ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                        : 'bg-indigo-600 text-white shadow-sm font-semibold'
                      : isDark
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  <ArrowheadSvgIcon
                    type={opt.value}
                    isStart={activeArrowheadPopover === 'start'}
                    className="w-5 h-4"
                  />
                  {opt.shortcut && (
                    <span className="absolute bottom-0.5 right-1 text-[8.5px] font-mono opacity-50 select-none pointer-events-none">
                      {opt.shortcut}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* More options accordion */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setIsMoreArrowheadsOpen((prev) => !prev)}
              className={`flex items-center justify-between text-[11px] font-semibold px-1 py-0.5 rounded transition-colors ${
                isDark
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>More options</span>
              {isMoreArrowheadsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {isMoreArrowheadsOpen && (
              <div
                className={`flex flex-col gap-1 p-1 rounded-xl ${
                  isDark ? 'bg-[#282832]' : 'bg-slate-100'
                }`}
              >
                {/* Row 1: dot, circle, diamond, diamond-outline */}
                <div className="grid grid-cols-4 gap-1">
                  {MORE_ARROWHEADS.slice(0, 4).map((opt) => {
                    const currentVal =
                      activeArrowheadPopover === 'start'
                        ? currentArrowheadStart
                        : currentArrowheadEnd;
                    const isSelected = currentVal === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          if (activeArrowheadPopover === 'start') {
                            setArrowheadStart(opt.value);
                          } else {
                            setArrowheadEnd(opt.value);
                          }
                        }}
                        title={`${opt.label}${opt.shortcut ? ` (${opt.shortcut.toUpperCase()})` : ''}`}
                        className={`h-9 rounded-lg flex items-center justify-center relative transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                              : 'bg-indigo-600 text-white shadow-sm font-semibold'
                            : isDark
                            ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                        }`}
                      >
                        <ArrowheadSvgIcon
                          type={opt.value}
                          isStart={activeArrowheadPopover === 'start'}
                          className="w-5 h-4"
                        />
                        {opt.shortcut && (
                          <span className="absolute bottom-0.5 right-1 text-[8.5px] font-mono opacity-50 select-none pointer-events-none">
                            {opt.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Row 2: bar */}
                <div className="grid grid-cols-4 gap-1">
                  {MORE_ARROWHEADS.slice(4).map((opt) => {
                    const currentVal =
                      activeArrowheadPopover === 'start'
                        ? currentArrowheadStart
                        : currentArrowheadEnd;
                    const isSelected = currentVal === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          if (activeArrowheadPopover === 'start') {
                            setArrowheadStart(opt.value);
                          } else {
                            setArrowheadEnd(opt.value);
                          }
                        }}
                        title={`${opt.label}${opt.shortcut ? ` (${opt.shortcut.toUpperCase()})` : ''}`}
                        className={`h-9 rounded-lg flex items-center justify-center relative transition-all ${
                          isSelected
                            ? isDark
                              ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                              : 'bg-indigo-600 text-white shadow-sm font-semibold'
                            : isDark
                            ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                        }`}
                      >
                        <ArrowheadSvgIcon
                          type={opt.value}
                          isStart={activeArrowheadPopover === 'start'}
                          className="w-5 h-4"
                        />
                        {opt.shortcut && (
                          <span className="absolute bottom-0.5 right-1 text-[8.5px] font-mono opacity-50 select-none pointer-events-none">
                            {opt.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Cardinality section */}
          <div className="flex flex-col gap-1.5">
            <label
              className={`text-[11px] font-semibold px-1 ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              Cardinality
            </label>
            <div
              className={`flex flex-col gap-1 p-1 rounded-xl ${
                isDark ? 'bg-[#282832]' : 'bg-slate-100'
              }`}
            >
              {/* Row 1: crowfoot-one, crowfoot-many, crowfoot-one-or-many, crowfoot-only-one */}
              <div className="grid grid-cols-4 gap-1">
                {CARDINALITY_ARROWHEADS.slice(0, 4).map((opt) => {
                  const currentVal =
                    activeArrowheadPopover === 'start'
                      ? currentArrowheadStart
                      : currentArrowheadEnd;
                  const isSelected = currentVal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (activeArrowheadPopover === 'start') {
                          setArrowheadStart(opt.value);
                        } else {
                          setArrowheadEnd(opt.value);
                        }
                      }}
                      title={`${opt.label}${opt.shortcut ? ` (${opt.shortcut.toUpperCase()})` : ''}`}
                      className={`h-9 rounded-lg flex items-center justify-center relative transition-all ${
                        isSelected
                          ? isDark
                            ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                            : 'bg-indigo-600 text-white shadow-sm font-semibold'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      <ArrowheadSvgIcon
                        type={opt.value}
                        isStart={activeArrowheadPopover === 'start'}
                        className="w-5 h-4"
                      />
                      {opt.shortcut && (
                        <span className="absolute bottom-0.5 right-1 text-[8.5px] font-mono opacity-50 select-none pointer-events-none">
                          {opt.shortcut}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Row 2: crowfoot-zero-or-one, crowfoot-zero-or-many */}
              <div className="grid grid-cols-4 gap-1">
                {CARDINALITY_ARROWHEADS.slice(4).map((opt) => {
                  const currentVal =
                    activeArrowheadPopover === 'start'
                      ? currentArrowheadStart
                      : currentArrowheadEnd;
                  const isSelected = currentVal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        if (activeArrowheadPopover === 'start') {
                          setArrowheadStart(opt.value);
                        } else {
                          setArrowheadEnd(opt.value);
                        }
                      }}
                      title={`${opt.label}${opt.shortcut ? ` (${opt.shortcut.toUpperCase()})` : ''}`}
                      className={`h-9 rounded-lg flex items-center justify-center relative transition-all ${
                        isSelected
                          ? isDark
                            ? 'bg-[#3b387e] text-[#e0e7ff] shadow-sm font-semibold'
                            : 'bg-indigo-600 text-white shadow-sm font-semibold'
                          : isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-[#32323e]'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                      }`}
                    >
                      <ArrowheadSvgIcon
                        type={opt.value}
                        isStart={activeArrowheadPopover === 'start'}
                        className="w-5 h-4"
                      />
                      {opt.shortcut && (
                        <span className="absolute bottom-0.5 right-1 text-[8.5px] font-mono opacity-50 select-none pointer-events-none">
                          {opt.shortcut}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* FONT MANAGER MODAL */}
      <FontManagerModal />
    </>
  );
};
