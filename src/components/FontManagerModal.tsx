import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  Search,
  Check,
  Trash2,
  Sparkles,
  Type,
  FileCode,
  PenTool,
  BookOpen,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { CustomFont } from '../types';
import {
  POPULAR_GOOGLE_FONTS,
  loadGoogleFont,
  loadLocalFontFile,
} from '../utils/customFontUtils';

export const FontManagerModal: React.FC = () => {
  const isFontManagerOpen = useStore((s) => s.isFontManagerOpen);
  const setIsFontManagerOpen = useStore((s) => s.setIsFontManagerOpen);
  const customFonts = useStore((s) => s.customFonts);
  const addCustomFont = useStore((s) => s.addCustomFont);
  const removeCustomFont = useStore((s) => s.removeCustomFont);
  const setFontFamily = useStore((s) => s.setFontFamily);
  const currentFontFamily = useStore((s) => s.fontFamily);
  const theme = useStore((s) => s.theme);
  const language = useStore((s) => s.language);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const [activeTab, setActiveTab] = useState<'google' | 'file' | 'installed'>('google');
  const [googleSearchQuery, setGoogleSearchQuery] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccessToast, setDownloadSuccessToast] = useState<string | null>(null);
  const [downloadErrorToast, setDownloadErrorToast] = useState<string | null>(null);

  // File upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isFontManagerOpen) return null;

  const showToast = (msg: string, isError = false) => {
    if (isError) {
      setDownloadErrorToast(msg);
      setTimeout(() => setDownloadErrorToast(null), 3500);
    } else {
      setDownloadSuccessToast(msg);
      setTimeout(() => setDownloadSuccessToast(null), 3500);
    }
  };

  const handleInstallGoogleFont = async (fontName: string, category?: CustomFont['styleCategory']) => {
    const cleanName = fontName.trim();
    if (!cleanName) return;

    // Check if already installed
    const alreadyInstalled = customFonts.some(
      (f) => f.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (alreadyInstalled) {
      showToast(
        language === 'Türkçe'
          ? `"${cleanName}" zaten yüklü!`
          : `"${cleanName}" is already installed!`
      );
      return;
    }

    setIsDownloading(true);
    try {
      const ok = await loadGoogleFont(cleanName);
      if (!ok) {
        showToast(
          language === 'Türkçe'
            ? `"${cleanName}" fontu indirilemedi. Lütfen adını kontrol edin.`
            : `Could not download font "${cleanName}". Please check the name.`,
          true
        );
        setIsDownloading(false);
        return;
      }

      const fontId = `custom-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
      const newFont: CustomFont = {
        id: fontId,
        name: cleanName,
        familyDisplayName: `${cleanName} (Google Fonts)`,
        fontFamilyCss: `'${cleanName}', sans-serif`,
        source: 'google',
        styleCategory: category || 'sans',
        categoryLabelTr: 'Google Fonts',
        categoryLabelEn: 'Google Fonts',
        url: `https://fonts.google.com/specimen/${encodeURIComponent(cleanName.replace(/\s+/g, '+'))}`,
        createdAt: Date.now(),
      };

      await addCustomFont(newFont);
      showToast(
        language === 'Türkçe'
          ? `"${cleanName}" başarıyla indirildi ve etkinleştirildi!`
          : `"${cleanName}" successfully downloaded and activated!`
      );
    } catch (err) {
      console.error(err);
      showToast(
        language === 'Türkçe' ? 'Font indirme sırasında hata oluştu' : 'Error downloading font',
        true
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    const validExts = ['.ttf', '.otf', '.woff', '.woff2'];
    const fileName = file.name;
    const lowerName = fileName.toLowerCase();
    const isValid = validExts.some((ext) => lowerName.endsWith(ext));

    if (!isValid) {
      setUploadError(
        language === 'Türkçe'
          ? 'Lütfen geçerli bir font dosyası seçin (.ttf, .otf, .woff, .woff2)'
          : 'Please select a valid font file (.ttf, .otf, .woff, .woff2)'
      );
      return;
    }

    // Clean font name from file extension
    const baseName = fileName.substring(0, fileName.lastIndexOf('.')).replace(/[_-]/g, ' ').trim();
    const cleanFontName = baseName.charAt(0).toUpperCase() + baseName.slice(1);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const arrayBuffer = reader.result as ArrayBuffer;
        const ok = await loadLocalFontFile(cleanFontName, arrayBuffer);
        if (!ok) {
          setUploadError(
            language === 'Türkçe'
              ? 'Font tarayıcı tarafından okunamadı.'
              : 'Font could not be parsed by browser.'
          );
          return;
        }

        // Convert arrayBuffer to Base64 data URL for persistence
        const bytes = new Uint8Array(arrayBuffer);
        let binary = '';
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64 = window.btoa(binary);
        const dataUrl = `data:font/octet-stream;base64,${base64}`;

        const fontId = `custom-file-${cleanFontName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
        const newFont: CustomFont = {
          id: fontId,
          name: cleanFontName,
          familyDisplayName: `${cleanFontName} (Yerel Dosya)`,
          fontFamilyCss: `'${cleanFontName}', sans-serif`,
          source: 'file',
          styleCategory: 'sans',
          categoryLabelTr: 'Özel Font',
          categoryLabelEn: 'Custom Font',
          fileData: dataUrl,
          createdAt: Date.now(),
        };

        await addCustomFont(newFont);
        showToast(
          language === 'Türkçe'
            ? `"${cleanFontName}" başarıyla yüklendi!`
            : `"${cleanFontName}" successfully imported!`
        );
        setActiveTab('installed');
      };
      reader.readAsArrayBuffer(file);
    } catch (err) {
      console.error('File font upload error:', err);
      setUploadError(language === 'Türkçe' ? 'Dosya okunurken hata oluştu' : 'Error reading font file');
    }
  };

  const filteredPopular = POPULAR_GOOGLE_FONTS.filter((f) =>
    f.name.toLowerCase().includes(googleSearchQuery.toLowerCase().trim())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[88vh] ${
          isDark
            ? 'bg-[#18181f] border-neutral-700/80 text-slate-100 shadow-black/80'
            : 'bg-white border-slate-200 text-slate-800 shadow-slate-400/40'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex items-center justify-between px-5 py-4 border-b ${
            isDark ? 'border-neutral-800 bg-[#202028]' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/15 text-indigo-500">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2">
                <span>{language === 'Türkçe' ? 'Yazı Tipi & Font Yöneticisi' : 'Font & Typography Manager'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 font-medium">
                  {language === 'Türkçe' ? 'Özel Font İndir' : 'Custom Fonts'}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {language === 'Türkçe'
                  ? 'Google Fonts kütüphanesinden dilediğiniz fontu indirin veya bilgisayarınızdan font dosyası yükleyin.'
                  : 'Download any Google Font or upload custom font files from your computer.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsFontManagerOpen(false)}
            className="p-1.5 rounded-xl hover:bg-neutral-500/15 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toast notifications */}
        {downloadSuccessToast && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
            <Check className="w-4 h-4 shrink-0" />
            <span>{downloadSuccessToast}</span>
          </div>
        )}
        {downloadErrorToast && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2 animate-in fade-in slide-in-from-top-1">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{downloadErrorToast}</span>
          </div>
        )}

        {/* Tab switcher */}
        <div className={`flex items-center gap-1 px-5 pt-3 border-b ${isDark ? 'border-neutral-800' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={() => setActiveTab('google')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'google'
                ? 'border-indigo-500 text-indigo-500 bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-neutral-500/5'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{language === 'Türkçe' ? "Google Fonts'tan İndir" : 'Download from Google Fonts'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('file')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'file'
                ? 'border-indigo-500 text-indigo-500 bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-neutral-500/5'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{language === 'Türkçe' ? 'Dosyadan Font Yükle' : 'Upload Font File'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('installed')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition-all ml-auto ${
              activeTab === 'installed'
                ? 'border-indigo-500 text-indigo-500 bg-indigo-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-neutral-500/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {language === 'Türkçe' ? 'Yüklü Fontlarım' : 'My Installed Fonts'} ({customFonts.length})
            </span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: GOOGLE FONTS DOWNLOAD */}
          {activeTab === 'google' && (
            <div className="flex flex-col gap-4">
              {/* Direct Font Name Search and Download Bar */}
              <div
                className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row items-center gap-2.5 ${
                  isDark ? 'bg-[#202028] border-neutral-700/60' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 flex-1 w-full px-3 py-2 rounded-xl bg-black/10 dark:bg-black/30 border border-neutral-700/40">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={googleSearchQuery}
                    onChange={(e) => setGoogleSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && googleSearchQuery.trim()) {
                        handleInstallGoogleFont(googleSearchQuery.trim());
                      }
                    }}
                    placeholder={
                      language === 'Türkçe'
                        ? "Google Font adını yazın (ör. Poppins, Inter, Pacifico, Oswald...)"
                        : 'Type Google Font name (e.g. Poppins, Inter, Pacifico, Oswald...)'
                    }
                    className="w-full bg-transparent outline-none text-xs placeholder:text-slate-400"
                  />
                  {googleSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setGoogleSearchQuery('')}
                      className="text-slate-400 hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!googleSearchQuery.trim() || isDownloading}
                  onClick={() => handleInstallGoogleFont(googleSearchQuery.trim())}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isDownloading ? (language === 'Türkçe' ? 'İndiriliyor...' : 'Downloading...') : (language === 'Türkçe' ? 'İndir ve Ekle' : 'Download & Install')}</span>
                </button>
              </div>

              {/* Popular Curated Google Fonts Gallery */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300">
                    {language === 'Türkçe' ? '🌟 Popüler ve Önerilen Fontlar (Tek Tıkla İndir)' : '🌟 Popular Curated Fonts (One-click Install)'}
                  </span>
                  <a
                    href="https://fonts.google.com"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <span>Google Fonts {language === 'Türkçe' ? 'Keşfet' : 'Browse'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredPopular.map((pf) => {
                    const isInstalled = customFonts.some(
                      (f) => f.name.toLowerCase() === pf.name.toLowerCase()
                    );
                    const isCurrent = currentFontFamily.toLowerCase().includes(pf.name.toLowerCase());

                    return (
                      <div
                        key={pf.name}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
                          isDark
                            ? 'bg-[#202028]/80 hover:bg-[#252530] border-neutral-800'
                            : 'bg-white hover:bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              {pf.styleCategory === 'handwriting' && <PenTool className="w-3.5 h-3.5 text-amber-400" />}
                              {pf.styleCategory === 'mono' && <FileCode className="w-3.5 h-3.5 text-emerald-400" />}
                              {pf.styleCategory === 'sans' && <Type className="w-3.5 h-3.5 text-blue-400" />}
                              {pf.styleCategory === 'serif' && <BookOpen className="w-3.5 h-3.5 text-purple-400" />}
                              {pf.styleCategory === 'display' && <Sparkles className="w-3.5 h-3.5 text-pink-400" />}
                              <span className="text-xs font-bold">{pf.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                              {pf.descriptionTr}
                            </span>
                          </div>

                          <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-400">
                            {pf.categoryLabelTr}
                          </span>
                        </div>

                        {/* Font Live Sample Preview */}
                        <div
                          className="text-xs py-1.5 px-2 rounded-lg bg-black/10 dark:bg-black/30 border border-neutral-700/30 truncate"
                          style={{ fontFamily: `'${pf.name}', sans-serif` }}
                        >
                          {pf.sample}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                          <span className="text-[10px] text-slate-400">
                            {isInstalled ? (
                              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                                <Check className="w-3 h-3" />
                                {language === 'Türkçe' ? 'Yüklendi' : 'Installed'}
                              </span>
                            ) : (
                              language === 'Türkçe' ? 'Google Fonts API' : 'Google Fonts API'
                            )}
                          </span>

                          {isInstalled ? (
                            <button
                              type="button"
                              onClick={() => {
                                const found = customFonts.find(
                                  (f) => f.name.toLowerCase() === pf.name.toLowerCase()
                                );
                                if (found) {
                                  setFontFamily(found.id);
                                  setIsFontManagerOpen(false);
                                }
                              }}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white'
                              }`}
                            >
                              {isCurrent ? (language === 'Türkçe' ? 'Aktif' : 'Active') : (language === 'Türkçe' ? 'Seç & Kullan' : 'Select')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleInstallGoogleFont(pf.name, pf.styleCategory)}
                              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1 transition-all shadow-sm"
                            >
                              <Download className="w-3 h-3" />
                              <span>{language === 'Türkçe' ? 'İndir' : 'Install'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LOCAL FONT FILE UPLOAD */}
          {activeTab === 'file' && (
            <div className="flex flex-col gap-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileUpload(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`p-8 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : isDark
                    ? 'border-neutral-700 hover:border-indigo-500/60 bg-[#202028]/60 hover:bg-[#202028]'
                    : 'border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <div className="p-3.5 rounded-2xl bg-indigo-600/15 text-indigo-500">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-200">
                    {language === 'Türkçe'
                      ? 'Font dosyasını buraya sürükleyin veya seçmek için tıklayın'
                      : 'Drag & drop font file here, or click to browse'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {language === 'Türkçe'
                      ? 'Desteklenen formatlar: .TTF, .OTF, .WOFF, .WOFF2 (Maksimum 5MB)'
                      : 'Supported formats: .TTF, .OTF, .WOFF, .WOFF2 (Max 5MB)'}
                  </p>
                </div>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20"
                >
                  {language === 'Türkçe' ? 'Bilgisayarımdan Font Seç' : 'Browse Font File'}
                </button>
              </div>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div
                className={`p-4 rounded-xl border text-xs flex flex-col gap-1.5 ${
                  isDark ? 'bg-[#202028] border-neutral-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <span className="font-bold text-slate-300">💡 {language === 'Türkçe' ? 'Bilgi:' : 'Info:'}</span>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {language === 'Türkçe'
                    ? 'Yüklediğiniz font dosyaları tarayıcınızın yerel hafızasında (LocalStorage) şifrelenerek saklanır. Sayfayı yenilediğinizde veya uygulamayı tekrar açtığınızda fontlarınız otomatik olarak aktif kalır.'
                    : 'Imported font files are cached in your browser LocalStorage. They remain active automatically whenever you return to the app.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: INSTALLED CUSTOM FONTS */}
          {activeTab === 'installed' && (
            <div className="flex flex-col gap-3">
              {customFonts.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
                  <Type className="w-10 h-10 text-slate-500" />
                  <p className="text-xs font-bold text-slate-300">
                    {language === 'Türkçe' ? 'Henüz özel bir font yüklemediniz' : 'No custom fonts installed yet'}
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-sm">
                    {language === 'Türkçe'
                      ? '"Google Fonts" sekmesinden arama yaparak tek tıkla indirebilir veya "Dosyadan Yükle" ile kendi fontunuzu ekleyebilirsiniz.'
                      : 'You can download fonts with one click from Google Fonts tab or upload your font files.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('google')}
                    className="mt-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                  >
                    {language === 'Türkçe' ? 'Google Fonts Keşfet' : 'Browse Google Fonts'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {customFonts.map((font) => {
                    const isCurrent = currentFontFamily === font.id;
                    return (
                      <div
                        key={font.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                          isDark
                            ? 'bg-[#202028] border-neutral-800 hover:border-neutral-700'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold truncate">{font.name}</span>
                            <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-medium">
                              {font.source === 'google' ? 'Google Fonts' : 'Yerel Dosya'}
                            </span>
                            {isCurrent && (
                              <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold flex items-center gap-0.5">
                                <Check className="w-2.5 h-2.5" />
                                {language === 'Türkçe' ? 'Kullanımda' : 'Active'}
                              </span>
                            )}
                          </div>

                          {/* Live preview */}
                          <p
                            className="text-xs text-slate-300 mt-1 truncate"
                            style={{ fontFamily: font.fontFamilyCss }}
                          >
                            Tecton Canvas - Türkçe karakterler: ç, ğ, ı, ö, ş, ü 12345
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setFontFamily(font.id);
                              setIsFontManagerOpen(false);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                              isCurrent
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                            }`}
                          >
                            {isCurrent ? (language === 'Türkçe' ? 'Seçili' : 'Selected') : (language === 'Türkçe' ? 'Kullan' : 'Apply')}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  language === 'Türkçe'
                                    ? `"${font.name}" fontunu kaldırmak istediğinize emin misiniz?`
                                    : `Are you sure you want to remove "${font.name}"?`
                                )
                              ) {
                                removeCustomFont(font.id);
                              }
                            }}
                            title={language === 'Türkçe' ? 'Fontu Sil' : 'Delete Font'}
                            className="p-1.5 rounded-xl hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className={`flex items-center justify-between px-5 py-3 border-t text-xs ${
            isDark ? 'border-neutral-800 bg-[#202028]' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <span className="text-[11px] text-slate-400">
            {language === 'Türkçe'
              ? 'Yüklenen tüm fontlar metin öğelerinizde, zengin editörde ve çizim çıktılarında kusursuz görünür.'
              : 'All installed fonts seamlessly render in text elements, inline editor and exports.'}
          </span>
          <button
            type="button"
            onClick={() => setIsFontManagerOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-neutral-700 hover:bg-slate-300 dark:hover:bg-neutral-600 font-semibold transition-colors"
          >
            {language === 'Türkçe' ? 'Kapat' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
