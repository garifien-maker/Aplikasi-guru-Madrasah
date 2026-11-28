import React from "react";
import { Menu, CloudCheck, RefreshCw, AlertTriangle, Moon, Sun, GraduationCap, ShieldCheck, LogOut } from "lucide-react";
import { Pengaturan } from "../types";
import type { SyncStatus } from "../lib/firebase";

interface HeaderProps {
  activeTab: string;
  onToggleSidebar: () => void;
  isDarkMode: boolean;
  onSetDarkMode: (isDark: boolean) => void;
  onToggleDarkMode?: () => void;
  isConnected: boolean;
  syncStatus?: SyncStatus;
  hasSyncError?: boolean;
  config: Pengaturan;
  onLogout?: () => void;
}

const TAB_TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  kelas: "Kelola Master Data Kelas",
  siswa: "Kelola Master Data Siswa",
  kartu: "Cetak Kartu Pelajar QR Code",
  mapel: "Kelola Mata Pelajaran",
  jadwal: "Jadwal Mengajar Guru",
  absensi: "Input Absensi Harian & QR Scanner",
  penilaian: "Input Nilai Akademik Siswa",
  agenda: "Jurnal Agenda Mengajar",
  bimbingan: "Catatan Bimbingan Guru Wali",
  downloadperangkat: "Download Perangkat Ajar (Deep Learning)",
  perangkat_kbc: "Perangkat Ajar KBC",
  perangkat_ai: "Generator Perangkat Ajar AI (Analisis CP, TP, ATP, Prota, Prosem, KKTP)",
  modulai: "Generator Modul Ajar AI (Deep Learning)",
  kokurikuler_ai: "Generator Modul Kokurikuler AI",
  asistenai: "Asisten AI Pendamping Guru",
  lkpdai: "Generator LKPD AI (Lembar Kerja Peserta Didik)",
  soalai: "Generator Soal AI",
  ailainnya: "Generator AI Lainnya",
  laporan: "Pusat Cetak Laporan PDF",
  pengaturan: "Pengaturan & Profil Sekolah",
  resetdb: "Kosongkan & Hapus Seluruh Isi Database"
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onToggleSidebar,
  isDarkMode,
  onSetDarkMode,
  onToggleDarkMode,
  isConnected,
  syncStatus,
  hasSyncError = false,
  config,
  onLogout
}) => {
  const isSynced = !hasSyncError && isConnected && (syncStatus ?? "synced") === "synced";
  const [currentUser, setCurrentUser] = React.useState<any>(() => {
    try {
      const raw = localStorage.getItem("edadmin_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  React.useEffect(() => {
    const handleStorageChange = () => {
      try {
        const raw = localStorage.getItem("edadmin_user");
        setCurrentUser(raw ? JSON.parse(raw) : null);
      } catch {
        setCurrentUser(null);
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const handleSelectDark = (dark: boolean) => {
    if (onSetDarkMode) {
      onSetDarkMode(dark);
    } else if (onToggleDarkMode) {
      onToggleDarkMode();
    }
  };

  return (
    <header className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shrink-0 z-30 transition-colors shadow-xs">
      {/* Garis aksen kuning keemasan & hijau toska khas Kemenag */}
      <div className="h-[3px] w-full kemenag-gold-trim" />

      <div className="h-15 flex items-center justify-between px-3 sm:px-4 lg:px-6">
        <div className="flex items-center space-x-1.5 sm:space-x-2.5 min-w-0 shrink-0">
          <button
            onClick={onToggleSidebar}
            className="p-1.5 sm:p-2.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 hover:text-teal-700 dark:hover:text-amber-300 active:scale-95 transition-all min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Buka Laci Samping"
            title="Buka Laci Samping (Drawer Menu)"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0 shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 rounded-xl flex items-center justify-center text-emerald-950 font-bold shrink-0 shadow-sm ring-1 ring-amber-500/40">
              <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-950" />
            </div>
            <div className="flex flex-col min-w-0 leading-tight justify-center shrink-0">
              <span className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base lg:text-lg tracking-tight block whitespace-nowrap">
                Aplikasi Guru AI
              </span>
              {activeTab !== "dashboard" && TAB_TITLES[activeTab] && (
                <span className="text-[10px] sm:text-xs text-teal-700 dark:text-amber-300 font-semibold truncate max-w-[130px] sm:max-w-xs block">
                  {TAB_TITLES[activeTab]}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1 sm:space-x-2 shrink-0 ml-1">
          {/* Firestore Real-time Sync Status Indicator */}
          <div
            role="status"
            aria-live="polite"
            title={
              hasSyncError
                ? "Sinkronisasi Firebase terhambat. Periksa pesan galat di bawah header."
                : isSynced
                ? "Data lokal tersinkronisasi dengan Firestore"
                : "Sedang menyinkronkan perubahan ke Firestore..."
            }
            className={`flex items-center space-x-1 sm:space-x-1.5 px-2 sm:px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all duration-200 shrink-0 whitespace-nowrap ${
              hasSyncError
                ? "bg-red-50 text-red-800 dark:bg-red-950/70 dark:text-red-300 border border-red-300 dark:border-red-800/80"
                : isSynced
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80"
                : "bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80"
            }`}
          >
            {hasSyncError ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                <span>Sync Error</span>
              </>
            ) : isSynced ? (
              <>
                <CloudCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Synced</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 animate-spin" />
                <span>Syncing...</span>
              </>
            )}
          </div>

          {/* Teacher / User profile badge */}
          <div className="hidden min-[380px]:flex items-center space-x-1.5 bg-teal-50/70 dark:bg-slate-800 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl border border-teal-200/80 dark:border-slate-700 shrink-0">
            {currentUser?.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt="Avatar"
                referrerPolicy="no-referrer"
                className="w-5 h-5 rounded-full object-cover border border-amber-400/70 shrink-0"
              />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-amber-400 shrink-0" />
            )}
            <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 max-w-[80px] sm:max-w-[140px] truncate">
              {currentUser?.name || config.Nama_Guru || "Guru"}
            </span>
          </div>

          {/* Theme Toggle Switch (Sun = Light Mode, Moon = Dark Mode) */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 sm:p-1 rounded-xl border border-slate-200 dark:border-slate-700 space-x-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectDark(false)}
              className={`p-1.5 sm:p-2 rounded-lg transition-all duration-150 flex items-center justify-center min-w-[30px] min-h-[30px] sm:min-w-[36px] sm:min-h-[36px] cursor-pointer ${
                !isDarkMode
                  ? "bg-gradient-to-br from-amber-300 to-amber-400 text-emerald-950 shadow-xs font-bold"
                  : "text-slate-400 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-300 active:scale-95"
              }`}
              title="Aktifkan Tema Terang (Light Mode)"
              aria-label="Tema Terang"
              aria-pressed={!isDarkMode}
            >
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectDark(true)}
              className={`p-1.5 sm:p-2 rounded-lg transition-all duration-150 flex items-center justify-center min-w-[30px] min-h-[30px] sm:min-w-[36px] sm:min-h-[36px] cursor-pointer ${
                isDarkMode
                  ? "bg-teal-700 text-amber-300 shadow-xs font-bold ring-1 ring-amber-400/40"
                  : "text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300 active:scale-95"
              }`}
              title="Aktifkan Tema Gelap (Dark Mode)"
              aria-label="Tema Gelap"
              aria-pressed={isDarkMode}
            >
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {/* Logout Button */}
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 sm:p-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 active:scale-95 transition-all min-w-[32px] min-h-[32px] sm:min-w-[38px] sm:min-h-[38px] flex items-center justify-center shrink-0 text-xs font-semibold cursor-pointer"
              title="Keluar dari Aplikasi (Logout)"
              aria-label="Logout"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
