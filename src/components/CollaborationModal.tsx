import React, { useState } from 'react';
import {
  Users,
  Copy,
  Check,
  LogOut,
  Sparkles,
  Link as LinkIcon,
  Radio,
  ArrowRight,
  ShieldCheck,
  User,
  Palette,
  X,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  collaborationManager,
  saveMyCollaboratorProfile,
} from '../services/collaborationService';

const PRESET_COLORS = [
  { value: '#ef4444', label: 'Kırmızı' },
  { value: '#f97316', label: 'Turuncu' },
  { value: '#f59e0b', label: 'Kehribar' },
  { value: '#10b981', label: 'Zümrüt Yeşili' },
  { value: '#06b6d4', label: 'Camgöbeği' },
  { value: '#3b82f6', label: 'Mavi' },
  { value: '#6366f1', label: 'İndigo' },
  { value: '#8b5cf6', label: 'Mor' },
  { value: '#ec4899', label: 'Pembe' },
];

export const CollaborationModal: React.FC = () => {
  const isCollaborationModalOpen = useStore((s) => s.isCollaborationModalOpen);
  const setIsCollaborationModalOpen = useStore((s) => s.setIsCollaborationModalOpen);
  const activeRoomId = useStore((s) => s.activeRoomId);
  const setActiveRoomId = useStore((s) => s.setActiveRoomId);
  const collaborators = useStore((s) => s.collaborators);
  const setCollaborators = useStore((s) => s.setCollaborators);
  const elements = useStore((s) => s.elements);
  const applyRemoteElements = useStore((s) => s.applyRemoteElements);
  const collaboratorName = useStore((s) => s.collaboratorName);
  const setCollaboratorName = useStore((s) => s.setCollaboratorName);
  const collaboratorColor = useStore((s) => s.collaboratorColor);
  const setCollaboratorColor = useStore((s) => s.setCollaboratorColor);
  const theme = useStore((s) => s.theme);

  const [inputRoomId, setInputRoomId] = useState('');
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isCollaborationModalOpen) return null;

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const getShareUrl = () => {
    if (typeof window === 'undefined' || !activeRoomId) return '';
    const url = new URL(window.location.href);
    url.searchParams.set('room', activeRoomId);
    return url.toString();
  };

  const handleCopyLink = () => {
    const url = getShareUrl();
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  };

  const handleCreateRoom = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const roomId = await collaborationManager.createRoom('Beyaz Tahta Odası', elements);
      setActiveRoomId(roomId);

      // Join room listener
      collaborationManager.joinRoom(
        roomId,
        (syncedElements) => {
          applyRemoteElements(syncedElements);
        },
        (syncedPresence) => {
          setCollaborators(syncedPresence);
        }
      );

      // Update URL query param without reload
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('room', roomId);
        window.history.replaceState({}, '', url.toString());
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Oda oluşturulurken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    let cleanCode = inputRoomId.trim();
    if (!cleanCode) return;

    // If user pasted a full URL
    try {
      if (cleanCode.includes('room=')) {
        const parsed = new URL(cleanCode);
        const code = parsed.searchParams.get('room');
        if (code) cleanCode = code;
      }
    } catch {}

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const exists = await collaborationManager.doesRoomExist(cleanCode);
      if (!exists) {
        setErrorMsg('Bu kodla aktif bir çalışma odası bulunamadı. Lütfen kodu kontrol edin.');
        setIsLoading(false);
        return;
      }

      setActiveRoomId(cleanCode);
      collaborationManager.joinRoom(
        cleanCode,
        (syncedElements) => {
          applyRemoteElements(syncedElements);
        },
        (syncedPresence) => {
          setCollaborators(syncedPresence);
        }
      );

      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('room', cleanCode);
        window.history.replaceState({}, '', url.toString());
      }
      setInputRoomId('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Odaya bağlanırken hata meydana geldi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveRoom = () => {
    collaborationManager.leaveRoom();
    setActiveRoomId(null);
    setCollaborators([]);

    // Clear URL param
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      window.history.replaceState({}, '', url.toString());
    }
  };

  return (
    <div
      id="collaboration-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={() => setIsCollaborationModalOpen(false)}
    >
      <div
        id="collaboration-modal-container"
        className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border transition-all ${
          isDark
            ? 'bg-[#1e1e24] border-[#31313c] text-slate-100 shadow-black/70'
            : 'bg-white border-slate-200 text-slate-900 shadow-slate-300/50'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
                Canlı Birlikte Çalışma
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  Canlı Eşzamanlı
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aynı beyaz tahta üzerinde 2 veya daha fazla kişiyle anında eşzamanlı çizim yapın.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCollaborationModalOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="py-4 space-y-5">
          {/* Active Room View */}
          {activeRoomId ? (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <span className="text-xs font-bold text-emerald-500">Canlı Bağlantı Aktif</span>
                  </div>
                  <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Oda: {activeRoomId}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
                  Aşağıdaki bağlantıyı arkadaşlarınızla paylaşarak doğrudan bu tuvale katılmalarını sağlayabilirsiniz:
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={getShareUrl()}
                    className={`flex-1 px-3 py-2 text-xs font-mono rounded-xl border select-all ${
                      isDark
                        ? 'bg-[#18181c] border-slate-700 text-indigo-300'
                        : 'bg-white border-slate-300 text-indigo-700'
                    }`}
                  />
                  <button
                    onClick={handleCopyLink}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Kopyalandı!' : 'Kopyala'}</span>
                  </button>
                </div>
              </div>

              {/* Active Collaborators List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Odada Bulunan Katılımcılar ({collaborators.length + 1})
                  </h3>
                  <span className="text-[11px] text-slate-400">İmleçler canlı görünür</span>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {/* Current User */}
                  <div
                    className={`flex items-center justify-between p-2.5 rounded-xl border ${
                      isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3.5 h-3.5 rounded-full ring-2 ring-white/20 shadow-sm"
                        style={{ backgroundColor: collaboratorColor }}
                      />
                      <span className="text-xs font-bold">{collaboratorName}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 font-semibold">
                        Siz (Bu Cihaz)
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Çevrimiçi
                    </span>
                  </div>

                  {/* Remote Collaborators */}
                  {collaborators.map((c) => (
                    <div
                      key={c.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border ${
                        isDark ? 'bg-[#1e1e24] border-[#2e2e38]' : 'bg-white border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-3.5 h-3.5 rounded-full ring-2 ring-white/20 shadow-sm"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="text-xs font-semibold">{c.name}</span>
                        {c.activeTool && (
                          <span className="text-[10px] text-slate-400">
                            Araç: {c.activeTool}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Aktif
                      </span>
                    </div>
                  ))}

                  {collaborators.length === 0 && (
                    <div className="text-center py-3 text-xs text-slate-400 italic">
                      Henüz başka bir katılımcı bağlanmadı. Bağlantıyı arkadaşınıza gönderin!
                    </div>
                  )}
                </div>
              </div>

              {/* Leave Room Button */}
              <div className="pt-2">
                <button
                  onClick={handleLeaveRoom}
                  className="w-full py-2.5 px-4 rounded-2xl border border-red-500/20 text-red-500 hover:bg-red-500/10 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Oturumdan Ayrıl / Tek Başına Çalış</span>
                </button>
              </div>
            </div>
          ) : (
            /* Not in a Room: Options to Create or Join */
            <div className="space-y-4">
              {/* Option 1: Create Room */}
              <div
                className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-500" />
                      Yeni Paylaşımlı Oda Oluştur
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Mevcut tuvalinizdeki tüm şekillerle birlikte yeni bir canlı oda başlatın ve bağlantıyı paylaşın.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCreateRoom}
                  disabled={isLoading}
                  className="mt-3.5 w-full py-2.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-98 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  <Radio className="w-4 h-4" />
                  <span>{isLoading ? 'Oda Hazırlanıyor...' : 'Canlı Çalışma Odasını Başlat'}</span>
                </button>
              </div>

              {/* Option 2: Join Room with Code or Link */}
              <div
                className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <h3 className="text-sm font-bold flex items-center gap-2 mb-1">
                  <LinkIcon className="w-4 h-4 text-indigo-500" />
                  Var Olan Odaya Katıl
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Arkadaşınızın paylaştığı oda kodunu veya tam bağlantıyı buraya yapıştırın:
                </p>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={inputRoomId}
                    onChange={(e) => setInputRoomId(e.target.value)}
                    placeholder="Örn: room_a1b2c3 veya tam link"
                    className={`flex-1 px-3 py-2 text-xs rounded-xl border ${
                      isDark
                        ? 'bg-[#18181c] border-slate-700 text-white placeholder-slate-500'
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                    }`}
                  />
                  <button
                    onClick={handleJoinRoom}
                    disabled={isLoading || !inputRoomId.trim()}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 hover:opacity-90 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
                  >
                    <span>Katıl</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* User Profile Customization (Name & Cursor Color) */}
          <div
            className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#25252e] border-[#3a3a48]' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <User className="w-3.5 h-3.5" />
              Tuvaldeki Görünümünüz (İsim ve İmleç Rengi)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1">
                  Görünen Adınız
                </label>
                <input
                  type="text"
                  value={collaboratorName}
                  onChange={(e) => setCollaboratorName(e.target.value)}
                  placeholder="İsminiz..."
                  className={`w-full px-3 py-2 text-xs rounded-xl border ${
                    isDark
                      ? 'bg-[#18181c] border-slate-700 text-white'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block mb-1 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  İmleç Rengi
                </label>
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {PRESET_COLORS.map((col) => {
                    const isSelected = collaboratorColor === col.value;
                    return (
                      <button
                        key={col.value}
                        title={col.label}
                        onClick={() => setCollaboratorColor(col.value)}
                        className={`w-6 h-6 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${
                          isSelected ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: col.value }}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Firebase Firestore ile güvenli ve bulut tabanlı eşzamanlama
          </span>
          <button
            onClick={() => setIsCollaborationModalOpen(false)}
            className="px-3 py-1.5 rounded-xl font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
};
