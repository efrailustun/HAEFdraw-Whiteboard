import React, { useState, useEffect } from 'react';
import {
  X,
  FileCode,
  Copy,
  Download,
  Upload,
  Check,
  CheckCircle2,
  RefreshCw,
  FolderOpen,
  Globe,
  ExternalLink,
  Play,
  FileText,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  pickTargetFile,
  writeToFileHandle,
  sendToWebhook,
  copyDrawingToClipboard,
  getActiveFileHandle,
  downloadDrawingAsJson,
  isInsideIframe,
  isFileSystemAccessSupported,
} from '../services/autoSyncService';
import { useStore } from '../store/useStore';

interface JsonDataModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JsonDataModal: React.FC<JsonDataModalProps> = ({
  isOpen,
  onClose,
}) => {
  const theme = useStore((s) => s.theme);
  const elements = useStore((s) => s.elements);
  const setElements = useStore((s) => s.setElements);
  const commitToHistory = useStore((s) => s.commitToHistory);
  const canvasBackgroundColor = useStore((s) => s.canvasBackgroundColor);
  const setCanvasBackgroundColor = useStore((s) => s.setCanvasBackgroundColor);

  // Auto-sync store states
  const autoSyncEnabled = useStore((s) => s.autoSyncEnabled);
  const autoSyncTargetType = useStore((s) => s.autoSyncTargetType);
  const autoSyncTargetName = useStore((s) => s.autoSyncTargetName);
  const autoSyncWebhookUrl = useStore((s) => s.autoSyncWebhookUrl);
  const autoSyncStatus = useStore((s) => s.autoSyncStatus);
  const autoSyncLastTime = useStore((s) => s.autoSyncLastTime);
  const autoSyncLastError = useStore((s) => s.autoSyncLastError);
  const setAutoSyncConfig = useStore((s) => s.setAutoSyncConfig);
  const setAutoSyncStatus = useStore((s) => s.setAutoSyncStatus);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  // Tabs: 'export' (Kopyala & Dışa Aktar), 'import' (İçe Aktar), 'preview' (JSON Gör)
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'preview'>('export');

  // Export & Copy states
  const [selectedTargetType, setSelectedTargetType] = useState<'clipboard' | 'file' | 'webhook'>(
    autoSyncTargetType === 'none' ? 'clipboard' : autoSyncTargetType
  );
  const [customFileName, setCustomFileName] = useState(
    autoSyncTargetName && autoSyncTargetType === 'file'
      ? autoSyncTargetName
      : `cizim-${new Date().toISOString().slice(0, 10)}.json`
  );
  const [webhookInput, setWebhookInput] = useState(autoSyncWebhookUrl || '');
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Import states
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  // Synchronize webhook input when store changes
  useEffect(() => {
    if (autoSyncWebhookUrl) {
      setWebhookInput(autoSyncWebhookUrl);
    }
  }, [autoSyncWebhookUrl]);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const createDrawingPayload = () => {
    return {
      type: 'excalidraw',
      version: 2,
      source: 'cizim-tahtasi',
      elements,
      appState: {
        canvasBackgroundColor,
      },
      updatedAt: new Date().toISOString(),
    };
  };

  const applyLoadedDrawing = (data: any) => {
    if (Array.isArray(data)) {
      setElements(data);
      commitToHistory(data);
      return true;
    } else if (data && Array.isArray(data.elements)) {
      setElements(data.elements);
      commitToHistory(data.elements);
      if (data.appState?.canvasBackgroundColor) {
        setCanvasBackgroundColor(data.appState.canvasBackgroundColor);
      }
      return true;
    }
    throw new Error('Geçersiz dosya formatı. Çizim verisi (elements dizisi) bulunamadı.');
  };

  // 1. Copy JSON to clipboard
  const handleCopyClipboard = async () => {
    const payload = createDrawingPayload();
    const ok = await copyDrawingToClipboard(payload);
    if (ok) {
      setCopiedJson(true);
      showFeedback('JSON çizim verisi başarıyla panoya kopyalandı! (İstediğiniz yere Ctrl+V ile yapıştırabilirsiniz)');
      setTimeout(() => setCopiedJson(false), 2500);
    } else {
      showFeedback('Panoya kopyalama başarısız oldu.', 'error');
    }
  };

  // 2. Download as JSON file
  const handleDownloadFile = () => {
    const payload = createDrawingPayload();
    const finalName = customFileName.trim() || 'cizim.json';
    downloadDrawingAsJson(payload, finalName);
    showFeedback(`"${finalName}" olarak bilgisayarınıza indirildi!`);
  };

  // 3. Pick local file handle (File System Access API)
  const handlePickLocalFile = async () => {
    try {
      const handle = await pickTargetFile(customFileName || 'cizim.json');
      setAutoSyncConfig({
        targetType: 'file',
        targetName: handle.name,
        enabled: true,
      });
      setSelectedTargetType('file');

      // Write immediately
      const payload = createDrawingPayload();
      await writeToFileHandle(handle, payload);
      const nowTime = new Date().toLocaleTimeString('tr-TR');
      setAutoSyncStatus('synced', nowTime);
      showFeedback(`Hedef dosya seçildi ve kaydedildi: ${handle.name}`);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        showFeedback(err.message || 'Dosya seçilemedi', 'error');
      }
    }
  };

  // 4. Manual instant sync to current target
  const handleExecuteSync = async () => {
    setIsManualSyncing(true);
    const payload = createDrawingPayload();
    const nowTime = new Date().toLocaleTimeString('tr-TR');
    setAutoSyncStatus('syncing');

    try {
      if (selectedTargetType === 'clipboard') {
        await copyDrawingToClipboard(payload);
        setAutoSyncStatus('synced', nowTime);
        showFeedback(`En güncel JSON verisi panoya kopyalandı! (${nowTime})`);
      } else if (selectedTargetType === 'file') {
        const handle = getActiveFileHandle();
        if (handle) {
          await writeToFileHandle(handle, payload);
          setAutoSyncStatus('synced', nowTime);
          showFeedback(`"${handle.name}" dosyasına yazıldı! (${nowTime})`);
        } else {
          // If no handle, trigger download
          const finalName = customFileName.trim() || 'cizim.json';
          downloadDrawingAsJson(payload, finalName);
          setAutoSyncStatus('synced', nowTime);
          showFeedback(`"${finalName}" dosyası bilgisayarınıza indirildi! (${nowTime})`);
        }
      } else if (selectedTargetType === 'webhook') {
        if (!webhookInput.trim().startsWith('http')) {
          showFeedback('Lütfen geçerli bir http:// veya https:// hedef adresi girin.', 'error');
          setAutoSyncStatus('error', null, 'Geçersiz URL');
          setIsManualSyncing(false);
          return;
        }
        await sendToWebhook(webhookInput.trim(), payload);
        setAutoSyncConfig({
          targetType: 'webhook',
          targetName: 'Webhook Hedefi',
          webhookUrl: webhookInput.trim(),
        });
        setAutoSyncStatus('synced', nowTime);
        showFeedback(`JSON verisi hedef URL'ye gönderildi! (${nowTime})`);
      }
    } catch (err: any) {
      setAutoSyncStatus('error', null, err.message);
      showFeedback(`Hata: ${err.message || 'Kopyalanamadı'}`, 'error');
    } finally {
      setIsManualSyncing(false);
    }
  };

  // Import from local file
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        applyLoadedDrawing(parsed);
        setImportSuccess(true);
        setTimeout(() => {
          setImportSuccess(false);
          onClose();
        }, 800);
      } catch (err: any) {
        setImportError('Geçersiz JSON formatı. Lütfen doğru bir .json dosyası seçin.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Import from pasted text
  const handleApplyPastedJson = () => {
    if (!pasteJsonText.trim()) return;
    setImportError(null);
    try {
      const parsed = JSON.parse(pasteJsonText.trim());
      applyLoadedDrawing(parsed);
      setImportSuccess(true);
      setTimeout(() => {
        setImportSuccess(false);
        onClose();
      }, 700);
    } catch (err: any) {
      setImportError('JSON kodu çözümlenemedi. Lütfen geçerli bir JSON metni yapıştırdığınızdan emin olun.');
    }
  };

  const inIframe = typeof window !== 'undefined' && isInsideIframe();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className={`w-full max-w-xl rounded-3xl border shadow-2xl flex flex-col max-h-[90vh] overflow-hidden transition-colors ${
          isDark
            ? 'bg-[#181822] border-[#2f2f40] text-white shadow-black/80'
            : 'bg-white border-slate-200 text-slate-800 shadow-xl'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'border-[#262636]' : 'border-slate-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/15 text-indigo-500 flex items-center justify-center border border-indigo-500/20 shadow-xs">
              <FileCode className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold leading-tight">
                  JSON Veri & Kopyalama Merkezi
                </h2>
                {autoSyncEnabled && (
                  <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Otomatik Aktif
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                Çizim JSON verinizi istediğiniz yere kopyalayın, indirin veya içe aktarın
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#252534] text-slate-400 hover:text-white'
                : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className={`flex items-center px-4 border-b gap-1 text-xs font-semibold ${
            isDark ? 'border-[#262636] bg-[#14141d]' : 'border-slate-100 bg-slate-50/80'
          }`}
        >
          <button
            onClick={() => setActiveTab('export')}
            className={`flex items-center gap-1.5 px-4 py-3 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'export'
                ? isDark
                  ? 'border-indigo-400 text-indigo-400'
                  : 'border-indigo-600 text-indigo-600'
                : isDark
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Hedefe Kopyala & Aktar</span>
            {autoSyncEnabled && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-1.5 px-4 py-3 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'import'
                ? isDark
                  ? 'border-indigo-400 text-indigo-400'
                  : 'border-indigo-600 text-indigo-600'
                : isDark
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>JSON İçe Aktar</span>
          </button>

          <button
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-1.5 px-4 py-3 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'preview'
                ? isDark
                  ? 'border-indigo-400 text-indigo-400'
                  : 'border-indigo-600 text-indigo-600'
                : isDark
                ? 'border-transparent text-slate-400 hover:text-slate-200'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>JSON Kodunu Gör</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          {/* TAB 1: EXPORT & TARGET COPYING */}
          {activeTab === 'export' && (
            <div className="flex flex-col gap-4">
              {/* Quick Action Cards: Clipboard vs File vs Webhook */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-400">
                  Hedef Konum Seçin:
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* Option 1: Clipboard */}
                  <button
                    type="button"
                    onClick={() => setSelectedTargetType('clipboard')}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      selectedTargetType === 'clipboard'
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-500/10'
                        : isDark
                        ? 'border-[#2e2e3e] bg-[#20202c] hover:border-slate-600'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Copy className="w-4 h-4 text-indigo-400" />
                      {selectedTargetType === 'clipboard' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                    </div>
                    <span className="text-xs font-bold leading-tight">
                      Panoya Kopyala
                    </span>
                    <span className="text-[10px] text-slate-400 leading-tight">
                      Hızlı ve en güvenilir kopyalama (Ctrl+V)
                    </span>
                  </button>

                  {/* Option 2: File Download / Direct Save */}
                  <button
                    type="button"
                    onClick={() => setSelectedTargetType('file')}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      selectedTargetType === 'file'
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-500/10'
                        : isDark
                        ? 'border-[#2e2e3e] bg-[#20202c] hover:border-slate-600'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Download className="w-4 h-4 text-indigo-400" />
                      {selectedTargetType === 'file' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                    </div>
                    <span className="text-xs font-bold leading-tight">
                      Dosya Olarak İndir
                    </span>
                    <span className="text-[10px] text-slate-400 leading-tight">
                      Belirttiğiniz isimle .json indirir
                    </span>
                  </button>

                  {/* Option 3: Webhook / URL */}
                  <button
                    type="button"
                    onClick={() => setSelectedTargetType('webhook')}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      selectedTargetType === 'webhook'
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-500/10'
                        : isDark
                        ? 'border-[#2e2e3e] bg-[#20202c] hover:border-slate-600'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Globe className="w-4 h-4 text-indigo-400" />
                      {selectedTargetType === 'webhook' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                    </div>
                    <span className="text-xs font-bold leading-tight">
                      Hedef URL / Webhook
                    </span>
                    <span className="text-[10px] text-slate-400 leading-tight">
                      Kendi servisinize / URL'ye POST edin
                    </span>
                  </button>
                </div>
              </div>

              {/* Target Details Box */}
              <div
                className={`p-4 rounded-2xl border flex flex-col gap-3 ${
                  isDark ? 'bg-[#20202c] border-[#2e2e3e]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                {/* CLIPBOARD TARGET */}
                {selectedTargetType === 'clipboard' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold">Panoya Kopyalama Yöntemi</span>
                        <span className="text-[11px] text-slate-400">
                          JSON verisini tek tıkla panonuza kopyalar; istediğiniz metin belgesine veya dosyaya yapıştırabilirsiniz.
                        </span>
                      </div>
                      <button
                        onClick={handleCopyClipboard}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedJson ? 'Kopyalandı!' : 'Şimdi Kopyala'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* FILE TARGET */}
                {selectedTargetType === 'file' && (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-bold text-slate-300">
                        Hedef Dosya Adı:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={customFileName}
                          onChange={(e) => setCustomFileName(e.target.value)}
                          placeholder="cizim.json"
                          className={`flex-1 px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                            isDark
                              ? 'bg-[#181822] border-[#313142] text-white focus:border-indigo-500'
                              : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                          }`}
                        />
                        <button
                          onClick={handleDownloadFile}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>İndir / Kaydet</span>
                        </button>
                      </div>
                    </div>

                    {/* Notice about browser iframe & file picking */}
                    {inIframe && (
                      <div
                        className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2.5 ${
                          isDark
                            ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-1">
                          <span>
                            <strong>Neden dosya seçilemiyor?</strong> Tarayıcı güvenlik kuralları gereği, web sayfaları gömülü önizleme (iframe) içerisindeyken doğrudan bilgisayarınızdan dosya seçilmesine izin vermez.
                          </span>
                          <span className="opacity-90">
                            Yukarıdaki <strong>"İndir / Kaydet"</strong> veya <strong>"Panoya Kopyala"</strong> butonunu kullanarak dosyanızı anında alabilir ya da aşağıdaki butona basarak uygulamayı doğrudan yeni sekmede açabilirsiniz:
                          </span>
                          <button
                            type="button"
                            onClick={() => window.open(window.location.href, '_blank')}
                            className="mt-1 self-start px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer hover:bg-amber-500"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Uygulamayı Bağımsız Yeni Sekmede Aç</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {!inIframe && isFileSystemAccessSupported() && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-400">
                          Doğrudan sabit bir dosyaya yazmak istiyorsanız:
                        </span>
                        <button
                          onClick={handlePickLocalFile}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Hedef Dosyayı Seç (.json)</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* WEBHOOK TARGET */}
                {selectedTargetType === 'webhook' && (
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-300">
                      Hedef Webhook / URL Adresi:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={webhookInput}
                        onChange={(e) => setWebhookInput(e.target.value)}
                        placeholder="https://sunucum.com/api/save veya http://localhost:8080/json"
                        className={`flex-1 px-3 py-2 rounded-xl border text-xs focus:outline-none ${
                          isDark
                            ? 'bg-[#181822] border-[#313142] text-white focus:border-indigo-500'
                            : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                        }`}
                      />
                      <button
                        onClick={() => {
                          if (!webhookInput.trim().startsWith('http')) {
                            showFeedback('Lütfen geçerli bir http:// veya https:// URL adresi girin.', 'error');
                            return;
                          }
                          setAutoSyncConfig({
                            targetType: 'webhook',
                            targetName: 'Webhook Hedefi',
                            webhookUrl: webhookInput.trim(),
                          });
                          showFeedback('Hedef URL adresi kaydedildi!');
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shrink-0"
                      >
                        Kaydet
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* AUTOMATED SYNC TOGGLE & ACTION BUTTON */}
              <div
                className={`p-4 rounded-2xl border flex flex-col gap-3 ${
                  isDark ? 'bg-[#20202c]/70 border-[#2e2e3e]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold flex items-center gap-2">
                      <span>Her Değişiklikte Otomatik Eşitle / Kopyala</span>
                      {autoSyncEnabled && (
                        <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/15 px-2 py-0.5 rounded-full">
                          Açık
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Çizim yaptığınızda 1.2 sn sonra veriyi otomatik olarak seçili hedefe aktarır.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextState = !autoSyncEnabled;
                      setAutoSyncConfig({
                        enabled: nextState,
                        targetType: selectedTargetType,
                        targetName:
                          selectedTargetType === 'clipboard'
                            ? 'Pano'
                            : selectedTargetType === 'file'
                            ? customFileName || 'cizim.json'
                            : 'Webhook URL',
                      });
                      if (nextState) {
                        showFeedback(`Otomatik eşitleme açıldı (Hedef: ${selectedTargetType === 'clipboard' ? 'Pano' : selectedTargetType === 'file' ? 'Dosya' : 'Webhook'})`);
                      }
                    }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer focus:outline-none ${
                      autoSyncEnabled ? 'bg-indigo-600' : isDark ? 'bg-[#313142]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        autoSyncEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Instant Trigger Button */}
                <div className="pt-2 border-t border-slate-500/10 flex items-center gap-2">
                  <button
                    onClick={handleExecuteSync}
                    disabled={isManualSyncing}
                    className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.99]"
                  >
                    {isManualSyncing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-white" />
                    )}
                    <span>
                      {selectedTargetType === 'clipboard'
                        ? 'Şimdi Panoya Kopyala'
                        : selectedTargetType === 'file'
                        ? 'Şimdi Dosya Olarak İndir / Kaydet'
                        : 'Şimdi Hedef URL’ye Gönder'}
                    </span>
                  </button>
                </div>

                {feedbackMsg && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 animate-in fade-in ${
                      feedbackMsg.type === 'error'
                        ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {feedbackMsg.type === 'error' ? (
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    <span>{feedbackMsg.text}</span>
                  </div>
                )}

                {/* Status Bar */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        autoSyncStatus === 'synced'
                          ? 'bg-emerald-400'
                          : autoSyncStatus === 'syncing'
                          ? 'bg-amber-400 animate-pulse'
                          : autoSyncStatus === 'error'
                          ? 'bg-rose-400'
                          : 'bg-slate-400'
                      }`}
                    />
                    <span>
                      Durum:{' '}
                      {autoSyncStatus === 'synced'
                        ? 'Aktarıldı'
                        : autoSyncStatus === 'syncing'
                        ? 'Aktarılıyor...'
                        : autoSyncStatus === 'error'
                        ? 'Hata'
                        : 'Hazır'}
                    </span>
                  </span>

                  {autoSyncLastTime && (
                    <span>Son Aktarım: {autoSyncLastTime}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT JSON */}
          {activeTab === 'import' && (
            <div className="flex flex-col gap-4">
              {/* Option A: Select Local File */}
              <div
                className={`p-4 rounded-2xl border flex flex-col gap-3 ${
                  isDark ? 'bg-[#20202c] border-[#2e2e3e]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold">1. Bilgisayardan .JSON Dosyası Seç</span>
                    <span className="text-[11px] text-slate-400">
                      Kaydettiğiniz çizim dosyasını seçerek anında tuvale yükleyin
                    </span>
                  </div>

                  <label className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Dosya Seç</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Option B: Paste JSON Text */}
              <div
                className={`p-4 rounded-2xl border flex flex-col gap-3 ${
                  isDark ? 'bg-[#20202c] border-[#2e2e3e]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">2. JSON Kodunu Metin Olarak Yapıştır</span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const text = await navigator.clipboard.readText();
                        if (text) setPasteJsonText(text);
                      } catch (e) {
                        // ignore
                      }
                    }}
                    className="text-[11px] text-indigo-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Panodan Yapıştır</span>
                  </button>
                </div>

                <textarea
                  rows={5}
                  value={pasteJsonText}
                  onChange={(e) => {
                    setPasteJsonText(e.target.value);
                    setImportError(null);
                  }}
                  placeholder='{"type": "excalidraw", "elements": [...]}'
                  className={`w-full p-3 rounded-xl border text-xs font-mono focus:outline-none resize-none ${
                    isDark
                      ? 'bg-[#181822] border-[#313142] text-white focus:border-indigo-500'
                      : 'bg-white border-slate-300 text-slate-900 focus:border-indigo-600'
                  }`}
                />

                <button
                  onClick={handleApplyPastedJson}
                  disabled={!pasteJsonText.trim()}
                  className="py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Tuvale Yükle</span>
                </button>
              </div>

              {importError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Çizim başarıyla tuvale aktarıldı!</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PREVIEW JSON */}
          {activeTab === 'preview' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400">
                  Mevcut Çizim JSON Verisi ({elements.length} öğe):
                </span>
                <button
                  onClick={handleCopyClipboard}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedJson ? 'Kopyalandı!' : 'Tümünü Kopyala'}</span>
                </button>
              </div>

              <div
                className={`p-3 rounded-2xl border overflow-auto max-h-[360px] font-mono text-[11px] leading-relaxed select-all ${
                  isDark
                    ? 'bg-[#12121a] border-[#29293a] text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-800'
                }`}
              >
                <pre>{JSON.stringify(createDrawingPayload(), null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
