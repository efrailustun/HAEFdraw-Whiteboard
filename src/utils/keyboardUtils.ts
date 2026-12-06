export interface ShortcutDef {
  id: string;
  category: 'edit' | 'tools' | 'navigation' | 'transform';
  labelEn: string;
  labelTr: string;
  descEn: string;
  descTr: string;
  defaultKeys: string[];
  rebindable?: boolean;
}

export const DEFAULT_SHORTCUTS: ShortcutDef[] = [
  // 1. Edit & Clipboard
  {
    id: 'copy',
    category: 'edit',
    labelEn: 'Copy',
    labelTr: 'Kopyala',
    descEn: 'Copy selected text or shapes with all styles & properties',
    descTr: 'Seçili metin veya şekilleri tüm stilleri ve özellikleriyle kopyalar',
    defaultKeys: ['Ctrl', 'C'],
    rebindable: true,
  },
  {
    id: 'paste',
    category: 'edit',
    labelEn: 'Paste',
    labelTr: 'Yapıştır',
    descEn: 'Paste copied items or external plain text onto canvas at cursor',
    descTr: 'Kopyalanan öğeleri veya dışarıdan metni imleç konumuna yapıştırır',
    defaultKeys: ['Ctrl', 'V'],
    rebindable: true,
  },
  {
    id: 'cut',
    category: 'edit',
    labelEn: 'Cut',
    labelTr: 'Kes',
    descEn: 'Cut selected items to clipboard and remove from canvas',
    descTr: 'Seçili öğeleri panoya kopyalar ve tuvalden kaldırır',
    defaultKeys: ['Ctrl', 'X'],
    rebindable: true,
  },
  {
    id: 'duplicate',
    category: 'edit',
    labelEn: 'Duplicate',
    labelTr: 'Çoğalt',
    descEn: 'Instantly duplicate selected elements with +24px offset',
    descTr: 'Seçili öğeleri anında +24px kaydırarak kopyalar',
    defaultKeys: ['Ctrl', 'D'],
    rebindable: true,
  },
  {
    id: 'morph-shape',
    category: 'edit',
    labelEn: 'Change Shape',
    labelTr: 'Şekli Değiştir',
    descEn: 'Open shape switcher to morph selected shape into another type',
    descTr: 'Seçili şekli başka bir şekle dönüştürmek için şekil seçiciyi açar',
    defaultKeys: ['Alt', 'S'],
    rebindable: true,
  },
  {
    id: 'undo',
    category: 'edit',
    labelEn: 'Undo',
    labelTr: 'Geri Al',
    descEn: 'Undo previous drawing or edit action',
    descTr: 'Son yapılan çizim veya düzenleme işlemini geri alır',
    defaultKeys: ['Ctrl', 'Z'],
    rebindable: true,
  },
  {
    id: 'redo',
    category: 'edit',
    labelEn: 'Redo',
    labelTr: 'Yinele',
    descEn: 'Redo previously undone action',
    descTr: 'Geri alınan işlemi yeniden uygular',
    defaultKeys: ['Ctrl', 'Y'],
    rebindable: true,
  },
  {
    id: 'select-all',
    category: 'edit',
    labelEn: 'Select All',
    labelTr: 'Tümünü Seç',
    descEn: 'Select all elements currently on the canvas',
    descTr: 'Tuvaldeki tüm çizim ve metin öğelerini seçer',
    defaultKeys: ['Ctrl', 'A'],
    rebindable: true,
  },
  {
    id: 'delete',
    category: 'edit',
    labelEn: 'Delete',
    labelTr: 'Sil',
    descEn: 'Delete selected elements from canvas',
    descTr: 'Seçili elemanları tuvalden siler',
    defaultKeys: ['Delete'],
    rebindable: true,
  },
  {
    id: 'save-scene',
    category: 'edit',
    labelEn: 'Save Scene',
    labelTr: 'Sahneyi Kaydet',
    descEn: 'Save scene to JSON file (location remembered in memory)',
    descTr: 'Sahneyi JSON dosyasına kaydeder (dosya konumu hafızada saklanır)',
    defaultKeys: ['Ctrl', 'S'],
    rebindable: true,
  },
  {
    id: 'open-scene',
    category: 'edit',
    labelEn: 'Open Scene',
    labelTr: 'Sahneyi Aç',
    descEn: 'Open scene from JSON file (location remembered in memory)',
    descTr: 'JSON dosyasından sahneyi açar (dosya konumu hafızada saklanır)',
    defaultKeys: ['Ctrl', 'O'],
    rebindable: true,
  },

  // 2. Tools
  {
    id: 'tool-selection',
    category: 'tools',
    labelEn: 'Selection Tool',
    labelTr: 'Seçim Aracı',
    descEn: 'Select, move, resize, and group canvas elements',
    descTr: 'Elemanları seçme, taşıma, boyutlandırma ve gruplama',
    defaultKeys: ['1'],
    rebindable: true,
  },
  {
    id: 'switch-selection-right-click',
    category: 'tools',
    labelEn: 'Switch to Selection',
    labelTr: 'Seçim Aracına Geçiş',
    descEn: 'Right-click with mouse to exit active tool and switch to selection',
    descTr: 'Mouse ile sağ tuşa basarak seçim aracına geçiş yapar',
    defaultKeys: ['Sağ Tık'],
    rebindable: false,
  },
  {
    id: 'tool-rect',
    category: 'tools',
    labelEn: 'Rectangle',
    labelTr: 'Dikdörtgen',
    descEn: 'Draw rectangles (Hold Shift for perfect 1:1 square)',
    descTr: 'Dikdörtgen çizimi (Kare için Shift tuşuna basılı tutun)',
    defaultKeys: ['2'],
    rebindable: true,
  },
  {
    id: 'tool-diamond',
    category: 'tools',
    labelEn: 'Diamond',
    labelTr: 'Eşkenar Dörtgen',
    descEn: 'Draw diamond shapes (Hold Shift for equal proportions)',
    descTr: 'Eşkenar dörtgen çizimi (Eşit oran için Shift basılı tutun)',
    defaultKeys: ['3'],
    rebindable: true,
  },
  {
    id: 'tool-ellipse',
    category: 'tools',
    labelEn: 'Ellipse / Circle',
    labelTr: 'Elips / Çember',
    descEn: 'Draw ellipses (Hold Shift for perfect circle)',
    descTr: 'Elips çizimi (Kusursuz daire için Shift basılı tutun)',
    defaultKeys: ['4'],
    rebindable: true,
  },
  {
    id: 'tool-arrow',
    category: 'tools',
    labelEn: 'Arrow',
    labelTr: 'Ok',
    descEn: 'Draw connecting arrows with intelligent snap points',
    descTr: 'Şekillere akıllıca kenetlenen bağlantı okları çizer',
    defaultKeys: ['5'],
    rebindable: true,
  },
  {
    id: 'tool-line',
    category: 'tools',
    labelEn: 'Line',
    labelTr: 'Çizgi',
    descEn: 'Draw straight or angled connecting lines',
    descTr: 'Düz veya açılı bağlantı çizgileri çizer',
    defaultKeys: ['6'],
    rebindable: true,
  },
  {
    id: 'tool-draw',
    category: 'tools',
    labelEn: 'Freehand Draw',
    labelTr: 'Serbest Çizim',
    descEn: 'Smooth organic hand-drawn lines & sketches',
    descTr: 'Pürüzsüz organik serbest el çizimi ve karalamalar',
    defaultKeys: ['7'],
    rebindable: true,
  },
  {
    id: 'tool-text',
    category: 'tools',
    labelEn: 'Text',
    labelTr: 'Metin',
    descEn: 'Add rich text with custom fonts, colors & alignment',
    descTr: 'Özel fontlar, renkler ve hizalama ile metin ekler',
    defaultKeys: ['8'],
    rebindable: true,
  },
  {
    id: 'tool-image',
    category: 'tools',
    labelEn: 'Insert Image',
    labelTr: 'Görsel Ekle',
    descEn: 'Insert image from file or clipboard screenshot',
    descTr: 'Dosyadan veya panodaki ekran görüntüsünden resim ekler',
    defaultKeys: ['9'],
    rebindable: true,
  },
  {
    id: 'tool-eraser',
    category: 'tools',
    labelEn: 'Eraser',
    labelTr: 'Silgi',
    descEn: 'Interactive trail eraser to delete drawings on touch (Delete)',
    descTr: 'Dokunarak elemanları silen dinamik izli silgi (Delete tuşu)',
    defaultKeys: ['Delete'],
    rebindable: true,
  },
  {
    id: 'tool-frame',
    category: 'tools',
    labelEn: 'Frame Cage',
    labelTr: 'Çerçeve Kafesi',
    descEn: 'Enclose selection inside an organizational frame cage',
    descTr: 'Seçili elemanları başlığı olan bir çerçeve içine toplar',
    defaultKeys: ['F'],
    rebindable: true,
  },
  {
    id: 'tool-checklist',
    category: 'tools',
    labelEn: 'Milanote List (Checklist)',
    labelTr: 'Milanote Liste (Yapılacaklar)',
    descEn: 'Insert or activate Milanote checklist task card on canvas',
    descTr: 'Tuvale Milanote yapılacaklar kontrol listesi kartı ekler',
    defaultKeys: ['L'],
    rebindable: true,
  },

  // 3. Navigation & Canvas
  {
    id: 'pan-canvas',
    category: 'navigation',
    labelEn: 'Pan Canvas',
    labelTr: 'Tuvali Kaydır',
    descEn: 'Hold Space and drag mouse to pan across infinite canvas',
    descTr: 'Boşluk (Space) tuşunu basılı tutup fareyi sürükleyerek kaydırın',
    defaultKeys: ['Space', 'Drag'],
    rebindable: false,
  },
  {
    id: 'zoom-wheel',
    category: 'navigation',
    labelEn: 'Zoom In / Out',
    labelTr: 'Yakınlaştır / Uzaklaştır',
    descEn: 'Scroll mouse wheel or pinch trackpad to zoom at pointer',
    descTr: 'Fare tekerleğini kaydırarak imleç konumuna yakınlaşın',
    defaultKeys: ['Wheel'],
    rebindable: false,
  },
  {
    id: 'zoom-in',
    category: 'navigation',
    labelEn: 'Zoom In',
    labelTr: 'Yakınlaştır',
    descEn: 'Step zoom in closer into the canvas',
    descTr: 'Tuvali kademeli olarak yakınlaştırır',
    defaultKeys: ['Ctrl', '+'],
    rebindable: true,
  },
  {
    id: 'zoom-out',
    category: 'navigation',
    labelEn: 'Zoom Out',
    labelTr: 'Uzaklaştır',
    descEn: 'Step zoom out to see a wider area',
    descTr: 'Tuvali kademeli olarak uzaklaştırır',
    defaultKeys: ['Ctrl', '-'],
    rebindable: true,
  },
  {
    id: 'zoom-reset',
    category: 'navigation',
    labelEn: 'Reset Zoom (100%)',
    labelTr: 'Varsayılan Yakınlaştırma (%100)',
    descEn: 'Reset zoom level to standard 100% scale and center',
    descTr: 'Yakınlaştırma oranını standart %100 ölçeğe sıfırlar',
    defaultKeys: ['Ctrl', '0'],
    rebindable: true,
  },
  {
    id: 'toggle-grid',
    category: 'navigation',
    labelEn: 'Toggle Grid',
    labelTr: 'Izgarayı Aç / Kapat',
    descEn: 'Toggle background grid visibility on or off',
    descTr: 'Arka plan ızgara görünümünü açar veya kapatır',
    defaultKeys: ['Ctrl', "'"],
    rebindable: true,
  },
  {
    id: 'toggle-snap-grid',
    category: 'transform',
    labelEn: 'Snap to Grid',
    labelTr: 'Izgaraya Hizala',
    descEn: 'Toggle automatic snapping of elements to grid intersections',
    descTr: 'Öğelerin ızgara kesişimlerine otomatik hizalanmasını açar/kapatır',
    defaultKeys: ['Ctrl', 'Shift', "'"],
    rebindable: true,
  },

  // 4. Transform & Precision
  {
    id: 'nudge-1px',
    category: 'transform',
    labelEn: 'Nudge (1px)',
    labelTr: 'Hassas Kaydırma (1px)',
    descEn: 'Fine-tune position of selected elements by 1 pixel',
    descTr: 'Seçili öğeleri 1 piksel hassasiyetle ok yönünde kaydırır',
    defaultKeys: ['↑', '↓', '←', '→'],
    rebindable: false,
  },
  {
    id: 'nudge-10px',
    category: 'transform',
    labelEn: 'Nudge (10px)',
    labelTr: 'Hızlı Kaydırma (10px)',
    descEn: 'Fast-nudge selected elements by 10 pixels',
    descTr: 'Seçili öğeleri 10 piksel adımlarla ok yönünde kaydırır',
    defaultKeys: ['Shift', 'Arrows'],
    rebindable: false,
  },
  {
    id: 'constrain',
    category: 'transform',
    labelEn: 'Constrain 1:1 Scale',
    labelTr: 'Kusursuz Oran (1:1)',
    descEn: 'Hold Shift while resizing or drawing to keep 1:1 aspect ratio',
    descTr: 'Çizerken veya boyutlandırırken 1:1 en-boy oranını korur',
    defaultKeys: ['Shift', 'Drag'],
    rebindable: false,
  },
  {
    id: 'edit-text',
    category: 'transform',
    labelEn: 'Edit Text / Frame',
    labelTr: 'Metin / Çerçeve Düzenle',
    descEn: 'Double-click or press Enter to edit text or rename frame',
    descTr: 'Metni veya çerçeve başlığını düzenlemek için çift tıklayın veya Enter yapın',
    defaultKeys: ['Enter'],
    rebindable: false,
  },
  {
    id: 'group',
    category: 'transform',
    labelEn: 'Group Selection',
    labelTr: 'Seçimi Grupla',
    descEn: 'Group selected elements together as a single unit',
    descTr: 'Seçili elemanları tek bir birim olarak gruplar',
    defaultKeys: ['Ctrl', 'G'],
    rebindable: true,
  },
  {
    id: 'ungroup',
    category: 'transform',
    labelEn: 'Ungroup Selection',
    labelTr: 'Grubu Dağıt',
    descEn: 'Ungroup selected grouped elements',
    descTr: 'Seçili gruptaki elemanların grubunu çözer',
    defaultKeys: ['Ctrl', 'Shift', 'G'],
    rebindable: true,
  },
  {
    id: 'cancel',
    category: 'transform',
    labelEn: 'Deselect / Cancel',
    labelTr: 'Seçimi Bırak / Çıkış',
    descEn: 'Deselect active elements, exit inline editor or close modals',
    descTr: 'Seçimi iptal eder, metin düzenleyiciden çıkar veya pencereyi kapatır',
    defaultKeys: ['Escape'],
    rebindable: false,
  },
  {
    id: 'help-toggle',
    category: 'transform',
    labelEn: 'Open Shortcuts Help',
    labelTr: 'Kısayol Penceresini Aç',
    descEn: 'Open this keyboard shortcuts quick reference guide',
    descTr: 'Bu klavye kısayolları kılavuzunu açar',
    defaultKeys: ['?'],
    rebindable: true,
  },
];

export function getDefaultKeybindingsMap(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const s of DEFAULT_SHORTCUTS) {
    map[s.id] = [...s.defaultKeys];
  }
  return map;
}

/**
 * Checks whether a KeyboardEvent matches a configured key sequence
 */
export function matchesKeybinding(e: KeyboardEvent, keys: string[] | undefined): boolean {
  if (!keys || keys.length === 0) return false;

  const requiresCtrl = keys.includes('Ctrl') || keys.includes('Cmd');
  const requiresShift = keys.includes('Shift');
  const requiresAlt = keys.includes('Alt');

  // Find non-modifier main key(s)
  const mainKeys = keys.filter(
    (k) => k !== 'Ctrl' && k !== 'Cmd' && k !== 'Shift' && k !== 'Alt'
  );
  if (mainKeys.length === 0) return false;

  const mainKey = mainKeys[0].toLowerCase();
  const pressedKey = e.key.toLowerCase();

  // 1. Modifiers check
  const isCtrlOrMeta = Boolean(e.ctrlKey || e.metaKey);
  if (requiresCtrl !== isCtrlOrMeta) return false;
  if (requiresAlt !== Boolean(e.altKey)) return false;

  // For Shift: If the main key produces shifted character (e.g. '?', '+'),
  // don't reject if shift is active
  const isShiftSymbol = mainKey === '?' || mainKey === '+' || mainKey === ':';
  if (!isShiftSymbol && requiresShift !== Boolean(e.shiftKey)) {
    return false;
  }

  // 2. Main key match
  if (mainKey === 'delete') {
    return pressedKey === 'delete' || pressedKey === 'backspace';
  }

  if (mainKey === '+') {
    return pressedKey === '+' || pressedKey === '=' || e.code === 'NumpadAdd';
  }

  if (mainKey === '-') {
    return pressedKey === '-' || pressedKey === '_' || e.code === 'NumpadSubtract';
  }

  if (mainKey === '?') {
    return (
      pressedKey === '?' ||
      (pressedKey === '/' && e.shiftKey) ||
      pressedKey === 'f1'
    );
  }

  return pressedKey === mainKey;
}

/**
 * Parses and serializes a KeyboardEvent into displayable key list: ['Ctrl', 'Shift', 'K']
 */
export function recordKeybindingFromEvent(e: KeyboardEvent): string[] | null {
  // Ignore bare modifier keydown events
  if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
    return null;
  }

  const keys: string[] = [];
  if (e.ctrlKey || e.metaKey) keys.push('Ctrl');
  if (e.altKey) keys.push('Alt');
  if (e.shiftKey) keys.push('Shift');

  let keyName = e.key;

  // Normalize key name
  if (keyName === ' ') keyName = 'Space';
  else if (keyName === 'Escape') keyName = 'Esc';
  else if (keyName === 'Backspace') keyName = 'Delete';
  else if (keyName === 'ArrowUp') keyName = '↑';
  else if (keyName === 'ArrowDown') keyName = '↓';
  else if (keyName === 'ArrowLeft') keyName = '←';
  else if (keyName === 'ArrowRight') keyName = '→';
  else if (keyName.length === 1) keyName = keyName.toUpperCase();

  keys.push(keyName);
  return keys;
}
