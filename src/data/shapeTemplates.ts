import { CanvasElement } from '../types';

export type TemplateCategory = 'all' | 'symbols' | 'flowchart' | 'arrows' | 'templates' | 'architecture';

export interface ShapeTemplateDef {
  id: string;
  name: string;
  nameTr: string;
  category: 'symbols' | 'flowchart' | 'arrows' | 'templates' | 'architecture';
  description: string;
  descriptionTr: string;
  badge?: string;
  previewSvg: string; // SVG inner content or markup for instant crisp preview
  elements: Array<Partial<CanvasElement>>;
}

export const SHAPE_TEMPLATES: ShapeTemplateDef[] = [
  // ==========================================
  // 0. SPECIAL MARKS & SYMBOLS (ÖZEL İŞARETLER)
  // ==========================================
  {
    id: 'sym-checkmark',
    name: 'Checkmark (Okey / Approved)',
    nameTr: 'Okey / Onay İşareti (✓)',
    category: 'symbols',
    description: 'Clean hand-drawn green checkmark for approvals and status marking',
    descriptionTr: 'Onay, kabul ve tamamlandı durumları için yeşil okey işareti',
    badge: 'Popüler',
    previewSvg: `
      <polyline points="10,26 23,39 50,11" fill="none" stroke="#10b981" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'checkmark',
        x: 0,
        y: 0,
        width: 80,
        height: 80,
        strokeColor: '#10b981',
        backgroundColor: 'transparent',
        strokeWidth: 3,
        roughness: 1,
      },
    ],
  },
  {
    id: 'sym-cross',
    name: 'Cross (X / Cancelled)',
    nameTr: 'X / İptal İşareti (✗)',
    category: 'symbols',
    description: 'Red cross mark for rejection, errors, warnings and cancellations',
    descriptionTr: 'İptal, hata, ret ve uyarı durumları için kırmızı X işareti',
    badge: 'Popüler',
    previewSvg: `
      <line x1="14" y1="14" x2="46" y2="46" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round" />
      <line x1="46" y1="14" x2="14" y2="46" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'cross',
        x: 0,
        y: 0,
        width: 80,
        height: 80,
        strokeColor: '#ef4444',
        backgroundColor: 'transparent',
        strokeWidth: 3,
        roughness: 1,
      },
    ],
  },
  {
    id: 'sym-badge-check',
    name: 'Approval Badge',
    nameTr: 'Onay Rozeti (✓)',
    category: 'symbols',
    description: 'Circle badge with checkmark inside for successful items',
    descriptionTr: 'Daire içerisinde okey/onay rozeti',
    badge: 'Rozet',
    previewSvg: `
      <circle cx="30" cy="30" r="22" fill="#ecfdf5" stroke="#10b981" stroke-width="2.5" />
      <polyline points="20,29 27,37 41,21" fill="none" stroke="#10b981" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'badge-check',
        x: 0,
        y: 0,
        width: 90,
        height: 90,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2.5,
        roughness: 0.8,
      },
    ],
  },
  {
    id: 'sym-badge-cross',
    name: 'Rejection Badge',
    nameTr: 'Hata / İptal Rozeti (✗)',
    category: 'symbols',
    description: 'Circle badge with X inside for rejected or failed items',
    descriptionTr: 'Daire içerisinde X/iptal rozeti',
    badge: 'Rozet',
    previewSvg: `
      <circle cx="30" cy="30" r="22" fill="#fef2f2" stroke="#ef4444" stroke-width="2.5" />
      <line x1="21" y1="21" x2="39" y2="39" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" />
      <line x1="39" y1="21" x2="21" y2="39" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'badge-cross',
        x: 0,
        y: 0,
        width: 90,
        height: 90,
        strokeColor: '#ef4444',
        backgroundColor: '#fef2f2',
        fillStyle: 'solid',
        strokeWidth: 2.5,
        roughness: 0.8,
      },
    ],
  },
  {
    id: 'sym-star',
    name: 'Star (Favorite / Important)',
    nameTr: 'Yıldız İşareti (★)',
    category: 'symbols',
    description: 'Gold star for important highlights, ratings, and favorites',
    descriptionTr: 'Önemli noktalar, puanlama ve favoriler için yıldız simgesi',
    badge: 'Favori',
    previewSvg: `
      <polygon points="30,8 36,22 51,23 39,33 43,48 30,39 17,48 21,33 9,23 24,22" fill="#fef3c7" stroke="#f59e0b" stroke-width="2" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'star',
        x: 0,
        y: 0,
        width: 85,
        height: 85,
        strokeColor: '#f59e0b',
        backgroundColor: '#fef3c7',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
      },
    ],
  },
  {
    id: 'sym-heart',
    name: 'Heart Symbol',
    nameTr: 'Kalp Simgesi (♥)',
    category: 'symbols',
    description: 'Heart icon for likes, favorites, and health/wellness items',
    descriptionTr: 'Beğeni, sevilenler ve sağlık öğeleri için kalp simgesi',
    badge: 'Sembol',
    previewSvg: `
      <path d="M30 46 C15 36, 10 26, 17 17 C23 11, 28 17, 30 20 C32 17, 37 11, 43 17 C50 26, 45 36, 30 46 Z" fill="#fce7f3" stroke="#ec4899" stroke-width="2" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'heart',
        x: 0,
        y: 0,
        width: 85,
        height: 80,
        strokeColor: '#ec4899',
        backgroundColor: '#fce7f3',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
      },
    ],
  },
  {
    id: 'sym-question',
    name: 'Question Mark',
    nameTr: 'Soru İşareti (?)',
    category: 'symbols',
    description: 'Question mark for pending review, doubts or FAQ notes',
    descriptionTr: 'İnceleme bekleyen, soru veya netleşmemiş durumlar için',
    badge: 'Bilgi',
    previewSvg: `
      <circle cx="30" cy="30" r="22" fill="#eff6ff" stroke="#3b82f6" stroke-width="2" />
      <text x="30" y="38" font-size="24" font-family="sans-serif" font-weight="bold" fill="#2563eb" text-anchor="middle">?</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'question',
        x: 0,
        y: 0,
        width: 75,
        height: 85,
        strokeColor: '#3b82f6',
        backgroundColor: 'transparent',
        strokeWidth: 2.5,
        roughness: 1,
      },
    ],
  },
  {
    id: 'sym-exclamation',
    name: 'Exclamation / Alert',
    nameTr: 'Ünlem / Dikkat İşareti (!)',
    category: 'symbols',
    description: 'Exclamation mark for important alerts, warnings and critical items',
    descriptionTr: 'Önemli uyarılar, kritik notlar ve dikkat gerektiren adımlar için',
    badge: 'Uyarı',
    previewSvg: `
      <circle cx="30" cy="30" r="22" fill="#fff7ed" stroke="#f97316" stroke-width="2" />
      <text x="30" y="38" font-size="24" font-family="sans-serif" font-weight="bold" fill="#ea580c" text-anchor="middle">!</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'exclamation',
        x: 0,
        y: 0,
        width: 65,
        height: 85,
        strokeColor: '#f97316',
        backgroundColor: 'transparent',
        strokeWidth: 2.5,
        roughness: 1,
      },
    ],
  },
  {
    id: 'fc-process',
    name: 'Process / Step',
    nameTr: 'İşlem / Adım',
    category: 'flowchart',
    description: 'Standard action or execution step in a workflow',
    descriptionTr: 'İş akışında standart bir eylem veya işlem adımı',
    badge: 'Standard',
    previewSvg: `
      <rect x="6" y="10" width="48" height="28" rx="3" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.8" />
      <text x="30" y="27" font-size="7.5" font-family="sans-serif" font-weight="600" fill="#1d4ed8" text-anchor="middle">Process</text>
    `,
    elements: [
      {
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 140,
        height: 70,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Process Step',
        fontSize: 16,
      },
    ],
  },
  {
    id: 'fc-terminator-start',
    name: 'Start Terminator',
    nameTr: 'Başlangıç (Start)',
    category: 'flowchart',
    description: 'Beginning point of the workflow or process',
    descriptionTr: 'Sürecin veya iş akışının başlangıç noktası',
    badge: 'Start',
    previewSvg: `
      <rect x="6" y="11" width="48" height="26" rx="13" fill="#ecfdf5" stroke="#10b981" stroke-width="1.8" />
      <text x="30" y="27" font-size="8" font-family="sans-serif" font-weight="600" fill="#047857" text-anchor="middle">Start</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 0,
        y: 0,
        width: 130,
        height: 60,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Start',
        fontSize: 16,
      },
    ],
  },
  {
    id: 'fc-terminator-end',
    name: 'End Terminator',
    nameTr: 'Bitiş (End)',
    category: 'flowchart',
    description: 'Ending or terminal state of the process',
    descriptionTr: 'Sürecin sonlanma veya tamamlanma durumu',
    badge: 'End',
    previewSvg: `
      <rect x="6" y="11" width="48" height="26" rx="13" fill="#fef2f2" stroke="#ef4444" stroke-width="1.8" />
      <text x="30" y="27" font-size="8" font-family="sans-serif" font-weight="600" fill="#b91c1c" text-anchor="middle">End</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 0,
        y: 0,
        width: 130,
        height: 60,
        strokeColor: '#ef4444',
        backgroundColor: '#fef2f2',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'End',
        fontSize: 16,
      },
    ],
  },
  {
    id: 'fc-decision',
    name: 'Decision / Condition',
    nameTr: 'Karar / Şart',
    category: 'flowchart',
    description: 'Branching point with multiple outcome paths',
    descriptionTr: 'Koşul kontrolü ve dallanma sağlayan karar eşkenarı',
    badge: 'Branch',
    previewSvg: `
      <polygon points="30,8 52,24 30,40 8,24" fill="#fefce8" stroke="#f59e0b" stroke-width="1.8" />
      <text x="30" y="26.5" font-size="6.8" font-family="sans-serif" font-weight="600" fill="#b45309" text-anchor="middle">Decision?</text>
    `,
    elements: [
      {
        type: 'diamond',
        x: 0,
        y: 0,
        width: 130,
        height: 90,
        strokeColor: '#f59e0b',
        backgroundColor: '#fefce8',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Decision?',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-data',
    name: 'Data / Input-Output',
    nameTr: 'Veri / Giriş-Çıkış',
    category: 'flowchart',
    description: 'Data entry, file read/write, or user input',
    descriptionTr: 'Veri girişi, dosya okuma/yazma veya kullanıcı girdisi',
    previewSvg: `
      <polygon points="14,10 54,10 46,38 6,38" fill="#faf5ff" stroke="#8b5cf6" stroke-width="1.8" />
      <text x="30" y="27" font-size="7.5" font-family="sans-serif" font-weight="600" fill="#6d28d9" text-anchor="middle">Data / I-O</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'parallelogram',
        x: 0,
        y: 0,
        width: 140,
        height: 65,
        strokeColor: '#8b5cf6',
        backgroundColor: '#faf5ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Input / Output',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-document',
    name: 'Document / Report',
    nameTr: 'Belge / Rapor',
    category: 'flowchart',
    description: 'Printed or digital document report output',
    descriptionTr: 'Yazılı veya dijital belge / rapor çıktısı',
    previewSvg: `
      <path d="M 10 9 L 50 9 L 50 34 Q 40 40 30 35 Q 20 30 10 37 Z" fill="#ecfeff" stroke="#06b6d4" stroke-width="1.8" />
      <text x="30" y="24" font-size="7.5" font-family="sans-serif" font-weight="600" fill="#0e7490" text-anchor="middle">Document</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'document',
        x: 0,
        y: 0,
        width: 130,
        height: 75,
        strokeColor: '#06b6d4',
        backgroundColor: '#ecfeff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Document',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-database',
    name: 'Database / Storage',
    nameTr: 'Veritabanı / Depo',
    category: 'flowchart',
    description: 'Structured database or persistent data storage',
    descriptionTr: 'Kalıcı veritabanı veya veri depolama birimi',
    badge: 'Storage',
    previewSvg: `
      <ellipse cx="30" cy="14" rx="20" ry="5.5" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.8" />
      <path d="M 10 14 L 10 34 A 20 5.5 0 0 0 50 34 L 50 14" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.8" />
      <ellipse cx="30" cy="34" rx="20" ry="5.5" fill="none" stroke="#6366f1" stroke-width="1.8" />
      <text x="30" y="27" font-size="7" font-family="sans-serif" font-weight="600" fill="#4338ca" text-anchor="middle">Database</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'cylinder',
        x: 0,
        y: 0,
        width: 120,
        height: 80,
        strokeColor: '#6366f1',
        backgroundColor: '#e0e7ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Database',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-subroutine',
    name: 'Subroutine / Predefined',
    nameTr: 'Alt İşlem / Fonksiyon',
    category: 'flowchart',
    description: 'Predefined sub-process, function or external procedure',
    descriptionTr: 'Önceden tanımlanmış alt işlem veya fonksiyon çağrısı',
    previewSvg: `
      <rect x="8" y="10" width="44" height="28" rx="2" fill="#f8fafc" stroke="#475569" stroke-width="1.8" />
      <line x1="15" y1="10" x2="15" y2="38" stroke="#475569" stroke-width="1.5" />
      <line x1="45" y1="10" x2="45" y2="38" stroke="#475569" stroke-width="1.5" />
      <text x="30" y="26" font-size="6.8" font-family="sans-serif" font-weight="600" fill="#334155" text-anchor="middle">Subroutine</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'subroutine',
        x: 0,
        y: 0,
        width: 140,
        height: 70,
        strokeColor: '#475569',
        backgroundColor: '#f8fafc',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Subroutine',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-preparation',
    name: 'Preparation / Loop',
    nameTr: 'Hazırlık / Döngü',
    category: 'flowchart',
    description: 'Initialization, setup, or loop header condition',
    descriptionTr: 'Döngü başlangıcı veya değişken hazırlık adımı',
    previewSvg: `
      <polygon points="17,10 43,10 52,24 43,38 17,38 8,24" fill="#fdf2f8" stroke="#db2777" stroke-width="1.8" />
      <text x="30" y="27" font-size="6.8" font-family="sans-serif" font-weight="600" fill="#be185d" text-anchor="middle">Prepare</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'hexagon',
        x: 0,
        y: 0,
        width: 135,
        height: 65,
        strokeColor: '#db2777',
        backgroundColor: '#fdf2f8',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Preparation',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-manual-op',
    name: 'Manual Operation',
    nameTr: 'Manuel İşlem',
    category: 'flowchart',
    description: 'Manual task performed by a human operator',
    descriptionTr: 'Kullanıcı veya operatör tarafından elle yapılan işlem',
    previewSvg: `
      <polygon points="8,10 52,10 44,38 16,38" fill="#fffbeb" stroke="#d97706" stroke-width="1.8" />
      <text x="30" y="27" font-size="7" font-family="sans-serif" font-weight="600" fill="#b45309" text-anchor="middle">Manual Op</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'trapezoid',
        x: 0,
        y: 0,
        width: 135,
        height: 65,
        strokeColor: '#d97706',
        backgroundColor: '#fffbeb',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Manual Task',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-delay',
    name: 'Delay / Wait Buffer',
    nameTr: 'Gecikme / Bekleme',
    category: 'flowchart',
    description: 'Waiting period, buffer, or planned delay',
    descriptionTr: 'Süreçteki bekleme süresi veya gecikme tamponu',
    previewSvg: `
      <path d="M 10 10 L 36 10 A 14 14 0 0 1 36 38 L 10 38 Z" fill="#f1f5f9" stroke="#64748b" stroke-width="1.8" />
      <text x="26" y="27" font-size="7" font-family="sans-serif" font-weight="600" fill="#475569" text-anchor="middle">Delay</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'delay',
        x: 0,
        y: 0,
        width: 125,
        height: 65,
        strokeColor: '#64748b',
        backgroundColor: '#f1f5f9',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Delay / Wait',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'fc-connector',
    name: 'On-Page Connector',
    nameTr: 'Sayfa İçi Bağlantı (A)',
    category: 'flowchart',
    description: 'Connects flow across disconnected sections',
    descriptionTr: 'Karmaşık akışları birbirine bağlayan dairesel bağlantı',
    previewSvg: `
      <circle cx="30" cy="24" r="15" fill="#f0f9ff" stroke="#0284c7" stroke-width="1.8" />
      <text x="30" y="28.5" font-size="12" font-family="sans-serif" font-weight="700" fill="#0369a1" text-anchor="middle">A</text>
    `,
    elements: [
      {
        type: 'ellipse',
        x: 0,
        y: 0,
        width: 55,
        height: 55,
        strokeColor: '#0284c7',
        backgroundColor: '#f0f9ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'A',
        fontSize: 20,
        bold: true,
      },
    ],
  },
  {
    id: 'fc-sticky',
    name: 'Note / Annotation',
    nameTr: 'Yapışkan Not / Yorum',
    category: 'flowchart',
    description: 'Annotation note or comments for diagram explanation',
    descriptionTr: 'Diyagramı açıklayan yapışkan not veya yorum kartı',
    previewSvg: `
      <rect x="10" y="8" width="40" height="32" rx="2" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5" />
      <path d="M 40 8 L 50 18 L 40 18 Z" fill="#eab308" />
      <line x1="16" y1="20" x2="36" y2="20" stroke="#854d0e" stroke-width="1.5" stroke-linecap="round" />
      <line x1="16" y1="26" x2="32" y2="26" stroke="#854d0e" stroke-width="1.5" stroke-linecap="round" />
    `,
    elements: [
      {
        type: 'sticky',
        x: 0,
        y: 0,
        width: 140,
        height: 120,
        strokeColor: '#ca8a04',
        backgroundColor: '#fef08a',
        fillStyle: 'solid',
        strokeWidth: 1.5,
        roughness: 1,
        text: 'Note / Comment:\nAdd details here',
        fontSize: 16,
      },
    ],
  },

  // ==========================================
  // 2. ARROWS & FLOW CONNECTORS
  // ==========================================
  {
    id: 'arrow-straight',
    name: 'Flow Arrow (Right)',
    nameTr: 'Akış Oku (Sağa)',
    category: 'arrows',
    description: 'Direct step forward connection arrow',
    descriptionTr: 'Sonraki adıma yönlendiren düz akış oku',
    badge: 'Flow',
    previewSvg: `
      <line x1="8" y1="24" x2="48" y2="24" stroke="#4f46e5" stroke-width="2.2" stroke-linecap="round" />
      <polygon points="44,18 52,24 44,30" fill="#4f46e5" />
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 140,
        height: 0,
        strokeColor: '#4f46e5',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
    ],
  },
  {
    id: 'arrow-labeled-next',
    name: 'Labeled Flow Arrow',
    nameTr: 'Metinli Akış Oku',
    category: 'arrows',
    description: 'Arrow with integrated label text on line',
    descriptionTr: 'Üzerinde metin açıklaması bulunan akış oku',
    badge: 'Labeled',
    previewSvg: `
      <line x1="6" y1="24" x2="50" y2="24" stroke="#2563eb" stroke-width="2" />
      <polygon points="46,19 54,24 46,29" fill="#2563eb" />
      <rect x="18" y="14" width="24" height="12" rx="3" fill="#ffffff" stroke="#93c5fd" stroke-width="1" />
      <text x="30" y="23" font-size="6.5" font-family="sans-serif" font-weight="600" fill="#1d4ed8" text-anchor="middle">Next</text>
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 160,
        height: 0,
        strokeColor: '#2563eb',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'Next Step',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'arrow-elbow',
    name: 'Orthogonal / Elbow Connector',
    nameTr: 'L-Dirsek Bağlayıcı (Elbow)',
    category: 'arrows',
    description: 'Clean right-angle step connector for diagrams',
    descriptionTr: 'Dik açılı kırılmalı akış bağlayıcı ok',
    previewSvg: `
      <path d="M 10 36 L 36 36 L 36 14 L 50 14" fill="none" stroke="#6366f1" stroke-width="2.2" stroke-linejoin="round" />
      <polygon points="46,9 54,14 46,19" fill="#6366f1" />
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 50,
        width: 140,
        height: -50,
        strokeColor: '#6366f1',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'elbow',
        arrowheadEnd: 'arrow',
        elbowPoints: [
          { x: 0, y: 0 },
          { x: 70, y: 0 },
          { x: 70, y: -50 },
          { x: 140, y: -50 },
        ],
      },
    ],
  },
  {
    id: 'arrow-curved-return',
    name: 'Curved Loop / Return Arrow',
    nameTr: 'Kavisli Döngü Oku',
    category: 'arrows',
    description: 'Curved path for retry or return loop flows',
    descriptionTr: 'Yineleme veya geri dönüş akışları için kavisli ok',
    previewSvg: `
      <path d="M 48 34 C 48 10, 14 10, 14 30" fill="none" stroke="#f59e0b" stroke-width="2.2" />
      <polygon points="8,26 14,34 20,26" fill="#f59e0b" />
      <text x="30" y="16" font-size="6.5" font-family="sans-serif" font-weight="600" fill="#b45309" text-anchor="middle">Retry</text>
    `,
    elements: [
      {
        type: 'arrow',
        x: 160,
        y: 60,
        width: -160,
        height: 0,
        strokeColor: '#f59e0b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'round',
        arrowheadEnd: 'arrow',
        midPoint: { x: -80, y: -50 },
        text: 'Retry / Loop',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'arrow-bidirectional',
    name: 'Bidirectional Sync Arrow',
    nameTr: 'Çift Yönlü Senkronizasyon Oku',
    category: 'arrows',
    description: 'Two-way sync communication or relationship',
    descriptionTr: 'İki yönlü veri senkronizasyonu veya etkileşim',
    previewSvg: `
      <line x1="12" y1="24" x2="48" y2="24" stroke="#0ea5e9" stroke-width="2.2" />
      <polygon points="16,19 8,24 16,29" fill="#0ea5e9" />
      <polygon points="44,19 52,24 44,29" fill="#0ea5e9" />
      <text x="30" y="18" font-size="6.5" font-family="sans-serif" font-weight="600" fill="#0284c7" text-anchor="middle">Sync</text>
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 150,
        height: 0,
        strokeColor: '#0ea5e9',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadStart: 'arrow',
        arrowheadEnd: 'arrow',
        text: 'Sync / 2-Way',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'arrow-dashed',
    name: 'Dashed Async Message',
    nameTr: 'Kesikli Asenkron Bağlantı',
    category: 'arrows',
    description: 'Asynchronous event or decoupled dependency',
    descriptionTr: 'Asenkron olaylar veya gevşek bağlı bildirimler',
    previewSvg: `
      <line x1="8" y1="24" x2="48" y2="24" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="4 3" />
      <polygon points="44,19 52,24 44,29" fill="#8b5cf6" />
      <text x="28" y="18" font-size="6.5" font-family="sans-serif" font-weight="600" fill="#7c3aed" text-anchor="middle">Async</text>
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 140,
        height: 0,
        strokeColor: '#8b5cf6',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        strokeStyle: 'dashed',
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'Async Message',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'arrow-branch-pair',
    name: 'Decision Fork (Yes / No)',
    nameTr: 'Karar Çatalı (Evet / Hayır)',
    category: 'arrows',
    description: 'Pre-configured pair of diverging Yes & No flow arrows',
    descriptionTr: 'Karar sonrası ayrılan hazır Evet ve Hayır ok çifti',
    badge: 'Pair',
    previewSvg: `
      <path d="M 12 24 L 26 24 L 46 14" fill="none" stroke="#10b981" stroke-width="2" />
      <polygon points="42,10 50,13 44,18" fill="#10b981" />
      <text x="32" y="12" font-size="6.5" font-family="sans-serif" font-weight="700" fill="#059669">Yes</text>

      <path d="M 12 24 L 26 24 L 46 34" fill="none" stroke="#ef4444" stroke-width="2" />
      <polygon points="44,30 50,35 42,38" fill="#ef4444" />
      <text x="32" y="42" font-size="6.5" font-family="sans-serif" font-weight="700" fill="#dc2626">No</text>
    `,
    elements: [
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 120,
        height: -60,
        strokeColor: '#10b981',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'elbow',
        arrowheadEnd: 'arrow',
        text: 'Yes',
        fontSize: 14,
      },
      {
        type: 'arrow',
        x: 0,
        y: 0,
        width: 120,
        height: 60,
        strokeColor: '#ef4444',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'elbow',
        arrowheadEnd: 'arrow',
        text: 'No',
        fontSize: 14,
      },
    ],
  },

  // ==========================================
  // 3. COMPOSITE FLOW PATTERNS & TEMPLATES
  // ==========================================
  {
    id: 'template-3step',
    name: '3-Step Linear Process',
    nameTr: '3 Adımlı Doğrusal Akış',
    category: 'templates',
    description: 'Complete Start -> Step 1 -> Step 2 -> End flow with arrows',
    descriptionTr: 'Başlangıçtan bitişe tam hazır 3 adımlı iş akışı şablonu',
    badge: 'Complete Flow',
    previewSvg: `
      <rect x="4" y="18" width="12" height="12" rx="6" fill="#ecfdf5" stroke="#10b981" stroke-width="1.2" />
      <line x1="16" y1="24" x2="22" y2="24" stroke="#64748b" stroke-width="1.2" />
      <rect x="22" y="16" width="14" height="16" rx="2" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" />
      <line x1="36" y1="24" x2="42" y2="24" stroke="#64748b" stroke-width="1.2" />
      <rect x="42" y="18" width="14" height="12" rx="6" fill="#fef2f2" stroke="#ef4444" stroke-width="1.2" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 0,
        y: 20,
        width: 100,
        height: 50,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Start',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 100,
        y: 45,
        width: 60,
        height: 0,
        strokeColor: '#64748b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
      {
        type: 'rectangle',
        x: 160,
        y: 10,
        width: 130,
        height: 70,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Step 1: Process',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 290,
        y: 45,
        width: 60,
        height: 0,
        strokeColor: '#64748b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
      {
        type: 'rectangle',
        x: 350,
        y: 10,
        width: 130,
        height: 70,
        strokeColor: '#8b5cf6',
        backgroundColor: '#faf5ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Step 2: Review',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 480,
        y: 45,
        width: 60,
        height: 0,
        strokeColor: '#64748b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 540,
        y: 20,
        width: 100,
        height: 50,
        strokeColor: '#ef4444',
        backgroundColor: '#fef2f2',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Done',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'template-decision-branch',
    name: 'Decision Branch Flow',
    nameTr: 'Karar ve Dallanma Akışı',
    category: 'templates',
    description: 'Process -> Decision Diamond -> Yes / No outcomes with arrows',
    descriptionTr: 'İşlemden karara ve Evet/Hayır sonuçlarına ayrılan hazır şablon',
    badge: 'Popular',
    previewSvg: `
      <rect x="4" y="17" width="14" height="14" rx="2" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" />
      <line x1="18" y1="24" x2="25" y2="24" stroke="#64748b" stroke-width="1.2" />
      <polygon points="33,14 41,24 33,34 25,24" fill="#fefce8" stroke="#f59e0b" stroke-width="1.2" />
      <path d="M 41 24 L 47 24 L 47 14 L 52 14" stroke="#10b981" stroke-width="1.2" fill="none" />
      <path d="M 41 24 L 47 24 L 47 34 L 52 34" stroke="#ef4444" stroke-width="1.2" fill="none" />
    `,
    elements: [
      {
        type: 'rectangle',
        x: 0,
        y: 35,
        width: 120,
        height: 65,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Input Data',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 120,
        y: 67,
        width: 50,
        height: 0,
        strokeColor: '#64748b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
      {
        type: 'diamond',
        x: 170,
        y: 22,
        width: 120,
        height: 90,
        strokeColor: '#f59e0b',
        backgroundColor: '#fefce8',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Valid?',
        fontSize: 15,
      },
      // YES branch (Top right)
      {
        type: 'arrow',
        x: 290,
        y: 67,
        width: 60,
        height: -45,
        strokeColor: '#10b981',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'elbow',
        arrowheadEnd: 'arrow',
        text: 'Yes',
        fontSize: 13,
      },
      {
        type: 'rectangle',
        x: 350,
        y: -5,
        width: 130,
        height: 55,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Success Path',
        fontSize: 15,
      },
      // NO branch (Bottom right)
      {
        type: 'arrow',
        x: 290,
        y: 67,
        width: 60,
        height: 45,
        strokeColor: '#ef4444',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'elbow',
        arrowheadEnd: 'arrow',
        text: 'No',
        fontSize: 13,
      },
      {
        type: 'rectangle',
        x: 350,
        y: 85,
        width: 130,
        height: 55,
        strokeColor: '#ef4444',
        backgroundColor: '#fef2f2',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Handle Error',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'template-feedback-loop',
    name: 'Feedback & Review Loop',
    nameTr: 'Geri Bildirim Döngüsü',
    category: 'templates',
    description: 'Execute -> Review -> Approved? (Yes: Ship, No: Loop back)',
    descriptionTr: 'Uygula -> İncele -> Onay? (Evet: Yayınla, Hayır: Başa dön)',
    badge: 'Iterative',
    previewSvg: `
      <rect x="4" y="20" width="16" height="14" rx="2" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" />
      <line x1="20" y1="27" x2="28" y2="27" stroke="#64748b" stroke-width="1.2" />
      <polygon points="36,19 44,27 36,35 28,27" fill="#fefce8" stroke="#f59e0b" stroke-width="1.2" />
      <line x1="44" y1="27" x2="54" y2="27" stroke="#10b981" stroke-width="1.2" />
      <path d="M 36 19 C 36 6, 12 6, 12 18" fill="none" stroke="#f59e0b" stroke-width="1.2" />
    `,
    elements: [
      {
        type: 'rectangle',
        x: 0,
        y: 40,
        width: 130,
        height: 65,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Build & Test',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 130,
        y: 72,
        width: 50,
        height: 0,
        strokeColor: '#64748b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
      },
      {
        type: 'diamond',
        x: 180,
        y: 27,
        width: 120,
        height: 90,
        strokeColor: '#f59e0b',
        backgroundColor: '#fefce8',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Approved?',
        fontSize: 15,
      },
      {
        type: 'arrow',
        x: 300,
        y: 72,
        width: 60,
        height: 0,
        strokeColor: '#10b981',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'Yes',
        fontSize: 13,
      },
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 360,
        y: 45,
        width: 110,
        height: 55,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Ship / Deploy',
        fontSize: 15,
      },
      // Loop back arrow
      {
        type: 'arrow',
        x: 240,
        y: 27,
        width: -175,
        height: 10,
        strokeColor: '#f59e0b',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'round',
        arrowheadEnd: 'arrow',
        midPoint: { x: -85, y: -55 },
        text: 'Needs changes',
        fontSize: 13,
      },
    ],
  },
  {
    id: 'template-api-pipeline',
    name: 'Client - API - Database Flow',
    nameTr: 'İstemci - API - Veritabanı Mimarisi',
    category: 'templates',
    description: 'Frontend Client -> Server API -> Database Cylinder with request/response arrows',
    descriptionTr: 'İstemci, Sunucu API ve Veritabanı arasındaki veri iletişim akışı',
    badge: 'Architecture',
    previewSvg: `
      <rect x="4" y="16" width="14" height="18" rx="2" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.2" />
      <line x1="18" y1="22" x2="26" y2="22" stroke="#64748b" stroke-width="1" />
      <line x1="26" y1="28" x2="18" y2="28" stroke="#64748b" stroke-width="1" />
      <rect x="26" y="14" width="14" height="22" rx="2" fill="#f8fafc" stroke="#475569" stroke-width="1.2" />
      <line x1="40" y1="22" x2="46" y2="22" stroke="#64748b" stroke-width="1" />
      <ellipse cx="51" cy="18" rx="5" ry="2" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.2" />
      <path d="M 46 18 L 46 32 A 5 2 0 0 0 56 32 L 56 18" fill="#e0e7ff" stroke="#6366f1" stroke-width="1.2" />
    `,
    elements: [
      {
        type: 'rectangle',
        x: 0,
        y: 15,
        width: 120,
        height: 70,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Client / UI\n(Web & Mobile)',
        fontSize: 14,
      },
      {
        type: 'arrow',
        x: 120,
        y: 35,
        width: 70,
        height: 0,
        strokeColor: '#2563eb',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'Request',
        fontSize: 12,
      },
      {
        type: 'arrow',
        x: 190,
        y: 65,
        width: -70,
        height: 0,
        strokeColor: '#10b981',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        strokeStyle: 'dashed',
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'Response',
        fontSize: 12,
      },
      {
        type: 'rectangle',
        customShape: 'server',
        x: 190,
        y: 5,
        width: 130,
        height: 90,
        strokeColor: '#475569',
        backgroundColor: '#f8fafc',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'API Server\n(Backend)',
        fontSize: 14,
      },
      {
        type: 'arrow',
        x: 320,
        y: 50,
        width: 60,
        height: 0,
        strokeColor: '#6366f1',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadStart: 'arrow',
        arrowheadEnd: 'arrow',
        text: 'SQL Query',
        fontSize: 12,
      },
      {
        type: 'rectangle',
        customShape: 'cylinder',
        x: 380,
        y: 10,
        width: 110,
        height: 80,
        strokeColor: '#6366f1',
        backgroundColor: '#e0e7ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'PostgreSQL\nDatabase',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'template-swimlane',
    name: '2-Lane Swimlane Layout',
    nameTr: '2 Şeritli Havuz (Swimlane)',
    category: 'templates',
    description: 'Two parallel columns with lane headers to organize responsibilities',
    descriptionTr: 'Sorumlulukları ve akış adımlarını ayıran 2 sütunlu havuz şablonu',
    badge: 'Organize',
    previewSvg: `
      <rect x="4" y="8" width="24" height="34" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2" />
      <rect x="4" y="8" width="24" height="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2" />
      <rect x="32" y="8" width="24" height="34" rx="2" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2" />
      <rect x="32" y="8" width="24" height="8" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1.2" />
      <rect x="8" y="20" width="16" height="8" rx="1" fill="#eff6ff" stroke="#3b82f6" stroke-width="1" />
      <rect x="36" y="28" width="16" height="8" rx="1" fill="#ecfdf5" stroke="#10b981" stroke-width="1" />
    `,
    elements: [
      // Lane 1
      {
        type: 'frame',
        x: 0,
        y: 0,
        width: 260,
        height: 380,
        strokeColor: '#94a3b8',
        backgroundColor: '#f8fafc',
        strokeWidth: 2,
        roughness: 1,
        frameTitle: 'User / Frontend Lane',
      },
      {
        type: 'rectangle',
        customShape: 'capsule',
        x: 40,
        y: 40,
        width: 140,
        height: 50,
        strokeColor: '#10b981',
        backgroundColor: '#ecfdf5',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'User Action',
        fontSize: 14,
      },
      {
        type: 'rectangle',
        x: 35,
        y: 130,
        width: 150,
        height: 60,
        strokeColor: '#3b82f6',
        backgroundColor: '#eff6ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Submit Form',
        fontSize: 14,
      },
      // Lane 2
      {
        type: 'frame',
        x: 280,
        y: 0,
        width: 260,
        height: 380,
        strokeColor: '#94a3b8',
        backgroundColor: '#f8fafc',
        strokeWidth: 2,
        roughness: 1,
        frameTitle: 'System / Backend Lane',
      },
      {
        type: 'rectangle',
        x: 320,
        y: 130,
        width: 150,
        height: 60,
        strokeColor: '#6366f1',
        backgroundColor: '#e0e7ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        edgeType: 'round',
        text: 'Validate & Save',
        fontSize: 14,
      },
      {
        type: 'arrow',
        x: 185,
        y: 160,
        width: 135,
        height: 0,
        strokeColor: '#4f46e5',
        backgroundColor: 'transparent',
        strokeWidth: 2,
        roughness: 1,
        arrowType: 'sharp',
        arrowheadEnd: 'arrow',
        text: 'POST',
        fontSize: 12,
      },
    ],
  },

  // ==========================================
  // 4. ARCHITECTURE & SYSTEM ICONS
  // ==========================================
  {
    id: 'arch-server',
    name: 'Server / Compute Node',
    nameTr: 'Sunucu / Node',
    category: 'architecture',
    description: 'Backend application server or virtual instance',
    descriptionTr: 'Arka yüz uygulama sunucusu veya hesaplama düğümü',
    badge: 'System',
    previewSvg: `
      <rect x="10" y="10" width="40" height="28" rx="2" fill="#f8fafc" stroke="#475569" stroke-width="1.8" />
      <line x1="10" y1="20" x2="50" y2="20" stroke="#475569" stroke-width="1.2" />
      <line x1="10" y1="29" x2="50" y2="29" stroke="#475569" stroke-width="1.2" />
      <circle cx="44" cy="15" r="1.5" fill="#10b981" />
      <circle cx="40" cy="15" r="1.5" fill="#3b82f6" />
      <circle cx="44" cy="24.5" r="1.5" fill="#10b981" />
      <circle cx="40" cy="24.5" r="1.5" fill="#3b82f6" />
      <circle cx="44" cy="33.5" r="1.5" fill="#10b981" />
      <circle cx="40" cy="33.5" r="1.5" fill="#3b82f6" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'server',
        x: 0,
        y: 0,
        width: 130,
        height: 90,
        strokeColor: '#475569',
        backgroundColor: '#f8fafc',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'App Server',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'arch-cloud',
    name: 'Cloud / API Gateway',
    nameTr: 'Bulut Servis / Ağ',
    category: 'architecture',
    description: 'External cloud infrastructure or internet service',
    descriptionTr: 'Harici bulut altyapısı veya internet servisi',
    previewSvg: `
      <path d="M 18 32 C 10 32, 8 22, 16 20 C 14 12, 28 8, 34 14 C 40 8, 50 14, 48 22 C 54 24, 52 32, 44 32 Z" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.8" />
      <text x="31" y="25" font-size="6.8" font-family="sans-serif" font-weight="600" fill="#15803d" text-anchor="middle">Cloud</text>
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'cloud',
        x: 0,
        y: 0,
        width: 140,
        height: 80,
        strokeColor: '#16a34a',
        backgroundColor: '#f0fdf4',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Cloud / API',
        fontSize: 15,
      },
    ],
  },
  {
    id: 'arch-actor',
    name: 'User / Actor',
    nameTr: 'Kullanıcı / Aktör',
    category: 'architecture',
    description: 'End user, persona, or external system actor',
    descriptionTr: 'Sistemi kullanan son kullanıcı veya harici aktör',
    previewSvg: `
      <circle cx="30" cy="14" r="5" fill="#f8fafc" stroke="#4f46e5" stroke-width="1.8" />
      <line x1="30" y1="19" x2="30" y2="33" stroke="#4f46e5" stroke-width="1.8" />
      <line x1="18" y1="24" x2="42" y2="24" stroke="#4f46e5" stroke-width="1.8" />
      <line x1="30" y1="33" x2="20" y2="44" stroke="#4f46e5" stroke-width="1.8" />
      <line x1="30" y1="33" x2="40" y2="44" stroke="#4f46e5" stroke-width="1.8" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'actor',
        x: 0,
        y: 0,
        width: 70,
        height: 110,
        strokeColor: '#4f46e5',
        backgroundColor: '#f8fafc',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'User / Actor',
        fontSize: 14,
      },
    ],
  },
  {
    id: 'arch-queue',
    name: 'Event Queue / Buffer',
    nameTr: 'Kuyruk / Mesaj Kuyruğu',
    category: 'architecture',
    description: 'Message queue (Kafka, RabbitMQ, SQS) or buffer',
    descriptionTr: 'Mesajlaşma kuyruğu veya tampon veri kanalı',
    previewSvg: `
      <ellipse cx="14" cy="24" rx="4" ry="12" fill="#faf5ff" stroke="#9333ea" stroke-width="1.6" />
      <line x1="14" y1="12" x2="46" y2="12" stroke="#9333ea" stroke-width="1.6" />
      <line x1="14" y1="36" x2="46" y2="36" stroke="#9333ea" stroke-width="1.6" />
      <path d="M 46 12 A 4 12 0 0 1 46 36" fill="none" stroke="#9333ea" stroke-width="1.6" />
      <line x1="25" y1="12" x2="25" y2="36" stroke="#9333ea" stroke-width="1.4" />
      <line x1="36" y1="12" x2="36" y2="36" stroke="#9333ea" stroke-width="1.4" />
    `,
    elements: [
      {
        type: 'rectangle',
        customShape: 'queue',
        x: 0,
        y: 0,
        width: 140,
        height: 60,
        strokeColor: '#9333ea',
        backgroundColor: '#faf5ff',
        fillStyle: 'solid',
        strokeWidth: 2,
        roughness: 1,
        text: 'Message Queue',
        fontSize: 14,
      },
    ],
  },
];
