/**
 * Utility for managing custom downloaded and uploaded fonts in Tecton Canvas.
 * Supports:
 * - Loading Google Fonts dynamically by font name or Google Fonts URL
 * - Uploading local font files (.ttf, .otf, .woff, .woff2) with FontFace API
 * - LocalStorage persistence and automatic re-registration on startup
 */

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
  fileData?: string; // Base64 data URL for persistence
  createdAt: number;
}

const STORAGE_KEY = 'tecton_custom_fonts_registry';
const registeredFontIds = new Set<string>();

/**
 * Curated list of popular, high-quality Google Fonts ready for 1-click download
 */
export const POPULAR_GOOGLE_FONTS: Array<{
  name: string;
  styleCategory: CustomFont['styleCategory'];
  categoryLabelTr: string;
  categoryLabelEn: string;
  descriptionTr: string;
  sample: string;
}> = [
  // Sans-Serif
  {
    name: 'Poppins',
    styleCategory: 'sans',
    categoryLabelTr: 'Geometrik Sans',
    categoryLabelEn: 'Geometric Sans',
    descriptionTr: 'Modern, dengeli ve popüler arayüz fontu',
    sample: 'Modern ve net tipografi tasarımı 123',
  },
  {
    name: 'Inter',
    styleCategory: 'sans',
    categoryLabelTr: 'Arayüz Sans',
    categoryLabelEn: 'UI Sans',
    descriptionTr: 'Dünyanın en çok tercih edilen ekran fontu',
    sample: 'The quick brown fox jumps over the lazy dog',
  },
  {
    name: 'Montserrat',
    styleCategory: 'sans',
    categoryLabelTr: 'Geniş Sans',
    categoryLabelEn: 'Wide Sans',
    descriptionTr: 'Karakterli, kentsel ve şık mimari başlıklar',
    sample: 'MİMARİ VE TEKNİK ÇİZİM BAŞLIKLARI',
  },
  {
    name: 'Oswald',
    styleCategory: 'sans',
    categoryLabelTr: 'Yoğun Sans',
    categoryLabelEn: 'Condensed Sans',
    descriptionTr: 'Dikey, güçlü ve afiş stili başlıklar',
    sample: 'POWERFUL CONDENSED HEADLINE 2026',
  },
  {
    name: 'Comfortaa',
    styleCategory: 'sans',
    categoryLabelTr: 'Yuvarlak Sans',
    categoryLabelEn: 'Rounded Sans',
    descriptionTr: 'Dost canlısı, yumuşak hatlı geometrik tasarım',
    sample: 'Yumuşak ve sıcak dairesel hatlar',
  },

  // Handwriting & Script
  {
    name: 'Dancing Script',
    styleCategory: 'handwriting',
    categoryLabelTr: 'Canlı Kaligrafi',
    categoryLabelEn: 'Lively Script',
    descriptionTr: 'Zarif, eğlenceli ve akıcı el yazısı',
    sample: 'Fikirlerinizi özgürce çizin ve yazın...',
  },
  {
    name: 'Pacifico',
    styleCategory: 'handwriting',
    categoryLabelTr: 'Retro Fırça',
    categoryLabelEn: 'Retro Brush',
    descriptionTr: 'Sıcak 1950ler Amerikan sörf fırça yazısı',
    sample: 'Yaratıcı Notlar ve Başlıklar',
  },
  {
    name: 'Kalam',
    styleCategory: 'handwriting',
    categoryLabelTr: 'Tükenmez Kalem',
    categoryLabelEn: 'Ballpoint Script',
    descriptionTr: 'Gerçekçi defter ve beyaz tahta kalemi',
    sample: 'Önemli notlar ve çizim detayları',
  },
  {
    name: 'Great Vibes',
    styleCategory: 'handwriting',
    categoryLabelTr: 'Klasik Kaligrafi',
    categoryLabelEn: 'Formal Script',
    descriptionTr: 'Son derece zarif davetiye ve imza fontu',
    sample: 'Zarif sanatsal el yazısı taslakları',
  },

  // Monospace & Code
  {
    name: 'Fira Code',
    styleCategory: 'mono',
    categoryLabelTr: 'Kod & Ligatür',
    categoryLabelEn: 'Code & Ligatures',
    descriptionTr: 'Programcıların vazgeçilmez monospace fontu',
    sample: 'const calculate = (x, y) => x !== y;',
  },
  {
    name: 'Source Code Pro',
    styleCategory: 'mono',
    categoryLabelTr: 'Temiz Kod',
    categoryLabelEn: 'Clean Monospace',
    descriptionTr: 'Adobe tarafından tasarlanmış okunabilir kod fontu',
    sample: 'export default function App() {}',
  },

  // Serif & Display
  {
    name: 'Bebas Neue',
    styleCategory: 'display',
    categoryLabelTr: 'Vurucu Başlık',
    categoryLabelEn: 'Punchy Display',
    descriptionTr: 'Dünyanın en ikonik kalın başlık fontu',
    sample: 'TEKTONİK PROJE DETAYLARI VE ANALİZ',
  },
  {
    name: 'Merriweather',
    styleCategory: 'serif',
    categoryLabelTr: 'Okuma Serifi',
    categoryLabelEn: 'Reading Serif',
    descriptionTr: 'Ekranlar için optimize edilmiş rahat okuma serifi',
    sample: 'Rahat ve yormayan editoryal paragraflar.',
  },
  {
    name: 'Cinzel',
    styleCategory: 'serif',
    categoryLabelTr: 'Roma Klasik',
    categoryLabelEn: 'Roman Classical',
    descriptionTr: 'Klasik Roma heykeltıraş yazıt stili',
    sample: 'ARCHITECTURAL ELEVATIONS & MASTER PLAN',
  },
  {
    name: 'Abril Fatface',
    styleCategory: 'display',
    categoryLabelTr: 'Görkemli Serif',
    categoryLabelEn: 'Didone Display',
    descriptionTr: '19. yüzyıl dergi kapağı dramatik kontrastı',
    sample: 'Tasarım ve Tipografi Sanatı',
  },
];

/**
 * Builds standard Google Fonts CSS stylesheet URL
 */
export function buildGoogleFontUrl(fontName: string): string {
  const formattedName = fontName.trim().replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?family=${formattedName}:ital,wght@0,400;0,600;0,700;1,400;1,700&display=swap`;
}

/**
 * Injects a Google Font link into document head and ensures it is loaded
 */
export async function loadGoogleFont(fontName: string): Promise<boolean> {
  if (typeof document === 'undefined') return false;

  const fontId = `gf-link-${fontName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  if (!document.getElementById(fontId)) {
    const link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    link.href = buildGoogleFontUrl(fontName);
    document.head.appendChild(link);
  }

  // Wait for font to load in document.fonts
  try {
    if (document.fonts?.load) {
      await Promise.race([
        document.fonts.load(`16px "${fontName}"`),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
    }
    return true;
  } catch (err) {
    console.warn(`Could not verify font load for ${fontName}:`, err);
    return true;
  }
}

/**
 * Loads a local font file (.ttf, .otf, .woff, .woff2) via FontFace API
 */
export async function loadLocalFontFile(
  fontName: string,
  arrayBuffer: ArrayBuffer
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof FontFace === 'undefined') {
    return false;
  }

  try {
    const fontFace = new FontFace(fontName, arrayBuffer);
    const loaded = await fontFace.load();
    document.fonts.add(loaded);
    return true;
  } catch (err) {
    console.error(`Failed to register FontFace for ${fontName}:`, err);
    return false;
  }
}

/**
 * Registers any CustomFont instance (Google or File-based) into browser
 */
export async function registerCustomFont(font: CustomFont): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    if (font.source === 'google') {
      const ok = await loadGoogleFont(font.name);
      registeredFontIds.add(font.id);
      return ok;
    }

    if (font.source === 'file' && font.fileData) {
      // Decode base64 data URL to ArrayBuffer
      const base64Index = font.fileData.indexOf(';base64,');
      if (base64Index !== -1) {
        const base64 = font.fileData.slice(base64Index + 8);
        const binaryString = window.atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const ok = await loadLocalFontFile(font.name, bytes.buffer);
        registeredFontIds.add(font.id);
        return ok;
      }
    }
  } catch (err) {
    console.error(`Error registering custom font ${font.name}:`, err);
  }
  return false;
}

/**
 * Loads persisted custom fonts from localStorage on startup and registers them
 */
export function getSavedCustomFonts(): CustomFont[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (err) {
    console.error('Failed to parse saved custom fonts:', err);
  }
  return [];
}

/**
 * Saves the current custom fonts array to localStorage
 */
export function saveCustomFonts(fonts: CustomFont[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fonts));
  } catch (err) {
    console.error('Failed to persist custom fonts to localStorage:', err);
  }
}

/**
 * Initialize all persisted custom fonts on app boot
 */
export async function initCustomFonts(): Promise<CustomFont[]> {
  const fonts = getSavedCustomFonts();
  for (const font of fonts) {
    await registerCustomFont(font);
  }
  return fonts;
}

/**
 * Returns custom font CSS string if available
 */
export function getCustomFontCss(fontId?: string): string | null {
  if (!fontId) return null;
  const fonts = getSavedCustomFonts();
  const found = fonts.find((f) => f.id === fontId || f.name.toLowerCase() === fontId.toLowerCase());
  if (found) {
    return found.fontFamilyCss;
  }
  return null;
}
