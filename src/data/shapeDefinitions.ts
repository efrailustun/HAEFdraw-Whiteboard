import { ElementType, EdgeType } from '../types';

export interface MorphShapeItem {
  id: string;
  type: ElementType;
  customShape?: string;
  edgeType?: EdgeType;
  labelTr: string;
  labelEn: string;
  category: 'basic' | 'symbols' | 'flowchart' | 'architecture';
  shortcut?: string;
}

export const MORPH_SHAPE_ITEMS: MorphShapeItem[] = [
  // 1. Basic Shapes
  {
    id: 'rectangle',
    type: 'rectangle',
    edgeType: 'sharp',
    labelTr: 'Dikdörtgen (İşlem)',
    labelEn: 'Rectangle (Process)',
    category: 'basic',
  },
  {
    id: 'rounded-rectangle',
    type: 'rectangle',
    edgeType: 'round',
    labelTr: 'Yuvarlak Dikdörtgen',
    labelEn: 'Rounded Rectangle',
    category: 'basic',
  },
  {
    id: 'diamond',
    type: 'diamond',
    edgeType: 'sharp',
    labelTr: 'Baklava (Karar)',
    labelEn: 'Diamond (Decision)',
    category: 'basic',
  },
  {
    id: 'ellipse',
    type: 'ellipse',
    edgeType: 'round',
    labelTr: 'Daire / Elips (Sonlandırıcı)',
    labelEn: 'Ellipse / Circle',
    category: 'basic',
  },
  {
    id: 'capsule',
    type: 'rectangle',
    customShape: 'capsule',
    labelTr: 'Kapsül (Başlat / Bitir)',
    labelEn: 'Capsule (Terminator)',
    category: 'basic',
  },
  {
    id: 'sticky',
    type: 'sticky',
    labelTr: 'Yapışkan Not',
    labelEn: 'Sticky Note',
    category: 'basic',
  },

  // 1.5. Special Marks & Symbols (Özel İşaretler)
  {
    id: 'checkmark',
    type: 'rectangle',
    customShape: 'checkmark',
    labelTr: 'Okey / Onay İşareti (✓)',
    labelEn: 'Checkmark (✓)',
    category: 'symbols',
  },
  {
    id: 'cross',
    type: 'rectangle',
    customShape: 'cross',
    labelTr: 'X / İptal İşareti (✗)',
    labelEn: 'Cross (✗)',
    category: 'symbols',
  },
  {
    id: 'badge-check',
    type: 'rectangle',
    customShape: 'badge-check',
    labelTr: 'Onay Rozeti (✓)',
    labelEn: 'Check Badge (✓)',
    category: 'symbols',
  },
  {
    id: 'badge-cross',
    type: 'rectangle',
    customShape: 'badge-cross',
    labelTr: 'Hata Rozeti (✗)',
    labelEn: 'Cross Badge (✗)',
    category: 'symbols',
  },
  {
    id: 'star',
    type: 'rectangle',
    customShape: 'star',
    labelTr: 'Yıldız İşareti (★)',
    labelEn: 'Star (★)',
    category: 'symbols',
  },
  {
    id: 'heart',
    type: 'rectangle',
    customShape: 'heart',
    labelTr: 'Kalp Simgesi (♥)',
    labelEn: 'Heart (♥)',
    category: 'symbols',
  },
  {
    id: 'question',
    type: 'rectangle',
    customShape: 'question',
    labelTr: 'Soru İşareti (?)',
    labelEn: 'Question Mark (?)',
    category: 'symbols',
  },
  {
    id: 'exclamation',
    type: 'rectangle',
    customShape: 'exclamation',
    labelTr: 'Ünlem / Dikkat (!)',
    labelEn: 'Exclamation (!)',
    category: 'symbols',
  },

  // 2. Flowchart Elements
  {
    id: 'cylinder',
    type: 'rectangle',
    customShape: 'cylinder',
    labelTr: 'Silindir (Veritabanı)',
    labelEn: 'Cylinder (Database)',
    category: 'flowchart',
  },
  {
    id: 'parallelogram',
    type: 'rectangle',
    customShape: 'parallelogram',
    labelTr: 'Paralelkenar (Veri Giriş/Çıkış)',
    labelEn: 'Parallelogram (I/O Data)',
    category: 'flowchart',
  },
  {
    id: 'document',
    type: 'rectangle',
    customShape: 'document',
    labelTr: 'Belge (Rapor / Çıktı)',
    labelEn: 'Document',
    category: 'flowchart',
  },
  {
    id: 'hexagon',
    type: 'rectangle',
    customShape: 'hexagon',
    labelTr: 'Altıgen (Hazırlık / Döngü)',
    labelEn: 'Hexagon (Preparation)',
    category: 'flowchart',
  },
  {
    id: 'trapezoid',
    type: 'rectangle',
    customShape: 'trapezoid',
    labelTr: 'Yamuk (Manuel İşlem)',
    labelEn: 'Trapezoid (Manual Op)',
    category: 'flowchart',
  },
  {
    id: 'subroutine',
    type: 'rectangle',
    customShape: 'subroutine',
    labelTr: 'Alt Yordam (Ön Tanımlı Süreç)',
    labelEn: 'Subroutine (Predefined)',
    category: 'flowchart',
  },
  {
    id: 'delay',
    type: 'rectangle',
    customShape: 'delay',
    labelTr: 'Gecikme (Bekleme)',
    labelEn: 'Delay (Buffer)',
    category: 'flowchart',
  },

  // 3. Architecture & System Shapes
  {
    id: 'cloud',
    type: 'rectangle',
    customShape: 'cloud',
    labelTr: 'Bulut (Ağ / İnternet)',
    labelEn: 'Cloud (Network)',
    category: 'architecture',
  },
  {
    id: 'server',
    type: 'rectangle',
    customShape: 'server',
    labelTr: 'Sunucu (Server Host)',
    labelEn: 'Server (Host Rack)',
    category: 'architecture',
  },
  {
    id: 'queue',
    type: 'rectangle',
    customShape: 'queue',
    labelTr: 'Mesaj Kuyruğu (Queue)',
    labelEn: 'Queue (Buffer)',
    category: 'architecture',
  },
  {
    id: 'actor',
    type: 'rectangle',
    customShape: 'actor',
    labelTr: 'Aktör (Kullanıcı / Rol)',
    labelEn: 'Actor (User / Role)',
    category: 'architecture',
  },
];

/**
 * Helper to identify which MorphShapeItem matches a canvas element
 */
export function getMatchingShapeId(element: {
  type: ElementType;
  customShape?: string;
  edgeType?: EdgeType;
}): string {
  if (element.customShape) {
    return element.customShape;
  }
  if (element.type === 'rectangle') {
    return element.edgeType === 'round' ? 'rounded-rectangle' : 'rectangle';
  }
  return element.type;
}

export const PRIMARY_MORPH_SHAPES: MorphShapeItem[] = [
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'rectangle')!,
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'rounded-rectangle')!,
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'diamond')!,
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'ellipse')!,
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'cylinder')!,
  MORPH_SHAPE_ITEMS.find((s) => s.id === 'parallelogram')!,
];
