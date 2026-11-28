import React, { useState } from "react";
import type { User } from "firebase/auth";
import { GraduationCap, ShieldCheck, AlertCircle, Sun, Moon, Sparkles, CheckCircle2, Database, Lock, ArrowRight, UserCheck } from "lucide-react";
import { signInWithGoogle } from "../lib/firebase";

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (googleLoading) return;
    setGoogleLoading(true);
    setErrorMsg(null);
    try {
      const user = await signInWithGoogle();
      if (user) {
        onLoginSuccess(user);
      } else {
        setErrorMsg("Jendela login Google ditutup sebelum selesai. Silakan klik tombol login kembali untuk melanjutkan.");
      }
    } catch (err: any) {
      const code = err?.code as string | undefined;
      if (code === "auth/popup-closed-by-user") {
        setErrorMsg("Jendela login Google ditutup sebelum selesai. Silakan coba klik tombol login kembali.");
      } else if (code === "auth/cancelled-popup-request") {
        setErrorMsg("Proses autentikasi Google dibatalkan. Silakan coba kembali.");
      } else if (code === "auth/popup-blocked") {
        setErrorMsg("Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba kembali.");
      } else if (code === "auth/network-request-failed") {
        setErrorMsg("Koneksi jaringan terputus. Pastikan perangkat Anda terhubung ke internet.");
      } else if (code === "auth/unauthorized-domain") {
        console.warn("Google Sign-In unauthorized domain:", err?.message);
        setErrorMsg("Domain ini belum terdaftar pada Firebase Auth. Silakan buka aplikasi dari domain resmi atau tambahkan domain di Firebase Console.");
      } else {
        console.error("Google Sign-In failed:", err);
        setErrorMsg(err?.message || "Gagal masuk dengan Akun Google. Pastikan popup tidak diblokir browser.");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-gradient-to-br from-emerald-50 via-slate-50 to-amber-50/70 dark:from-[#041815] dark:via-[#07221d] dark:to-[#0c2921] p-4 sm:p-6 transition-colors font-sans relative overflow-hidden">
      {/* Subtle Kemenag Toska & Golden Aura */}
      <div className="absolute top-[-12%] left-[-10%] w-[460px] h-[460px] bg-teal-400/15 dark:bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-12%] right-[-10%] w-[520px] h-[520px] bg-amber-400/15 dark:bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar Header */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between z-20 py-2">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-emerald-950 font-black flex items-center justify-center shadow-sm ring-1 ring-amber-500/40">
            <GraduationCap className="w-5 h-5 text-emerald-950" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
              Aplikasi Guru AI
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-xs font-semibold text-teal-700 dark:text-amber-300 whitespace-nowrap">
              Administrasi Guru Digital
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-teal-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-100 hover:border-amber-400/80 dark:hover:border-amber-400/60 transition-all shadow-xs flex items-center space-x-2 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Toggle Theme"
        >
          {isDarkMode ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Tema Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-teal-700" />
              <span className="hidden sm:inline">Tema Gelap</span>
            </>
          )}
        </button>
      </header>

      {/* Main Login Card Container */}
      <main className="w-full max-w-md mx-auto z-10 my-auto py-6 space-y-6">
        {/* Brand Title */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-amber-300 font-black shadow-lg ring-2 ring-amber-400/70">
            <GraduationCap className="w-9 h-9 text-amber-300" />
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
              Portal Masuk Guru
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
              Sistem Administrasi Guru, Perangkat Ajar &amp; Asisten AI
            </p>
          </div>
        </div>

        {/* Dedicated Google Auth Card */}
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl overflow-hidden border border-teal-200/80 dark:border-teal-800/70 shadow-xl">
          <div className="h-1.5 w-full kemenag-gold-trim" />

          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-amber-300">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Autentikasi Khusus Akun Google</span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Masuk dengan Akun Google
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Database Cloud Firestore &amp; layanan perangkat ajar terhubung otomatis langsung ke Akun Google Anda.
              </p>
            </div>

            {/* Error Alert */}
            {errorMsg && (
              <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 rounded-xl flex items-start space-x-3 text-red-700 dark:text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <span className="font-medium leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* GOOGLE SIGN-IN PRIMARY BUTTON */}
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full py-3.5 px-4 bg-white dark:bg-slate-800 hover:bg-teal-50/70 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm rounded-2xl border-2 border-teal-200 dark:border-teal-700/80 hover:border-amber-400 dark:hover:border-amber-400/80 shadow-sm hover:shadow-md active:scale-[0.98] transition-all flex items-center justify-center space-x-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer group"
              >
                {googleLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-teal-600 dark:border-amber-400 border-t-transparent rounded-full animate-spin" />
                    <span>Menghubungkan Akun Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                      />
                    </svg>
                    <span className="font-extrabold text-sm text-slate-800 dark:text-white">Lanjutkan dengan Google</span>
                    <ArrowRight className="w-4 h-4 text-teal-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform ml-auto" />
                  </>
                )}
              </button>

              {/* Feature & Security Highlights */}
              <div className="p-4 bg-gradient-to-br from-teal-50/90 via-emerald-50/60 to-amber-50/50 dark:from-teal-950/50 dark:via-emerald-950/30 dark:to-amber-950/20 border border-teal-200/80 dark:border-teal-800/70 rounded-2xl space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                <div className="flex items-center space-x-2 font-bold text-teal-900 dark:text-amber-300 text-xs">
                  <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                  <span>Integrasi Database &amp; Akun Google</span>
                </div>
                <ul className="space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2">
                    <Database className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span><strong>Database Cloud Firestore:</strong> Tersinkron otomatis ke cloud Firebase dengan penyimpanan aman.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Akses Terproteksi:</strong> Data terenkripsi dan terikat penuh pada akun Google Anda.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span><strong>Multi-Perangkat:</strong> Data siswa, nilai, &amp; modul tersimpan aman dan dapat dibuka kapan saja.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Security Footer */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Terproteksi Firebase Auth &amp; Google Identity Services</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Credit Section */}
      <footer className="w-full max-w-md mx-auto text-center z-10 py-3 space-y-1">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Aplikasi Guru AI &bull; Created by <span className="text-teal-700 dark:text-amber-300 font-bold">Agus Arifien</span>
        </p>
        <a
          href="https://agusarifien.madrasahebat.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-[11px] text-slate-500 hover:text-teal-700 dark:text-slate-400 dark:hover:text-amber-300 font-mono hover:underline transition-colors font-medium"
        >
          agusarifien.madrasahebat.com
        </a>
      </footer>
    </div>
  );
};

