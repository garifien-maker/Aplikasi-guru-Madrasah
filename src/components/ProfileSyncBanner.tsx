import React from "react";
import { CheckCircle2, RefreshCw, Building2, UserCheck } from "lucide-react";
import { Pengaturan } from "../types";
import { extractSyncedProfile } from "../lib/docProfileSync";

interface ProfileSyncBannerProps {
  config: Pengaturan;
  onSync: () => void;
  compact?: boolean;
}

export const ProfileSyncBanner: React.FC<ProfileSyncBannerProps> = ({
  config,
  onSync,
  compact = false
}) => {
  const profile = extractSyncedProfile(config);

  return (
    <div
      className={`rounded-2xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/75 dark:bg-teal-950/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? "px-3.5 py-2.5" : "px-4 py-3"
      }`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-amber-300" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold text-teal-900 dark:text-teal-100">
            <span>Profil & Kop Surat Tersinkron Otomatis</span>
            <span className="text-teal-400 dark:text-teal-600">&bull;</span>
            <span className="inline-flex items-center gap-1 text-teal-700 dark:text-amber-300 truncate">
              <Building2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{profile.namaSekolah}</span>
            </span>
          </div>
          <p className="text-[11px] text-teal-800/80 dark:text-teal-300/80 truncate mt-0.5 flex flex-wrap items-center gap-x-2">
            <span className="inline-flex items-center gap-1">
              <UserCheck className="w-3 h-3 shrink-0" />
              <span>Guru: <strong>{profile.namaGuru}</strong></span>
            </span>
            <span>&bull;</span>
            <span>Kepala: <strong>{profile.namaKepsek}</strong></span>
            {profile.instansiKemenag && (
              <>
                <span>&bull;</span>
                <span className="truncate">{profile.instansiKemenag}</span>
              </>
            )}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onSync}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-teal-100 dark:hover:bg-slate-700 text-teal-800 dark:text-amber-300 border border-teal-200 dark:border-teal-700 text-[11px] font-bold transition cursor-pointer shrink-0 shadow-2xs active:scale-95"
        title="Muat ulang seluruh data identitas dari menu Pengaturan Profil & Kop"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Sinkronkan Profil</span>
      </button>
    </div>
  );
};
