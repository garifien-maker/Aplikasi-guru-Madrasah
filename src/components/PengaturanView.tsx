import React, { useState, useEffect, useRef } from "react";
import { Settings, Save, ShieldCheck, School, UserCheck, Trash2, ShieldAlert, Globe, Download, FileJson, Users, Star, Calendar, Database, CheckCircle2, Upload, Image as ImageIcon, X } from "lucide-react";
import {
  Pengaturan,
  Kelas,
  Siswa,
  Mapel,
  Jadwal,
  LogAbsensi,
  DataNilai,
  JurnalAgenda,
  SiswaBimbingan,
  BimbinganWali
} from "../types";
import { savePengaturan } from "../lib/firebase";
import { notifySimpanSuccess, notifySimpanError, notifyUnduhSuccess, notifyUnduhError } from "../lib/swal";

interface PengaturanViewProps {
  config: Pengaturan;
  kelasList?: Kelas[];
  siswaList?: Siswa[];
  mapelList?: Mapel[];
  jadwalList?: Jadwal[];
  absensiList?: LogAbsensi[];
  nilaiList?: DataNilai[];
  agendaList?: JurnalAgenda[];
  siswaBimbinganList?: SiswaBimbingan[];
  bimbinganList?: BimbinganWali[];
  onNavigateToReset?: () => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  config,
  kelasList = [],
  siswaList = [],
  mapelList = [],
  jadwalList = [],
  absensiList = [],
  nilaiList = [],
  agendaList = [],
  siswaBimbinganList = [],
  bimbinganList = [],
  onNavigateToReset
}) => {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const logoKiriInputRef = useRef<HTMLInputElement | null>(null);
  const logoKananInputRef = useRef<HTMLInputElement | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem("edadmin_last_backup_at");
    } catch {
      return null;
    }
  });
  const [form, setForm] = useState<Pengaturan>({
    Nama_Guru: "",
    NIP_Guru: "",
    Pemerintah: "KEMENTERIAN AGAMA REPUBLIK INDONESIA",
    Instansi_Kemenag: "KANTOR KEMENTERIAN AGAMA KABUPATEN",
    Nama_Sekolah: "",
    Alamat_Sekolah: "",
    Nama_Kepsek: "",
    NIP_Kepsek: "",
    Tempat_Tanda_Tangan: "",
    Logo_Kiri: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
    Logo_Kanan: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
    username: "agusarifien.madrasahebat.com",
    password: "123456"
  });

  useEffect(() => {
    if (config) {
      setForm({
        Nama_Guru: config.Nama_Guru || "",
        NIP_Guru: config.NIP_Guru || "",
        Pemerintah: config.Pemerintah ?? "KEMENTERIAN AGAMA REPUBLIK INDONESIA",
        Instansi_Kemenag: config.Instansi_Kemenag ?? "KANTOR KEMENTERIAN AGAMA KABUPATEN",
        Nama_Sekolah: config.Nama_Sekolah || "",
        Alamat_Sekolah: config.Alamat_Sekolah || "",
        Nama_Kepsek: config.Nama_Kepsek || "",
        NIP_Kepsek: config.NIP_Kepsek || "",
        Tempat_Tanda_Tangan: config.Tempat_Tanda_Tangan || "",
        Logo_Kiri: config.Logo_Kiri ?? "",
        Logo_Kanan: config.Logo_Kanan ?? "",
        username: config.username || "agusarifien.madrasahebat.com",
        password: config.password || "123456"
      });
    }
  }, [config]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  // Compress uploaded logo image to crisp PNG Data URL (max 240px) so Firestore document stays compact
  const handleLogoFileUpload = (field: "Logo_Kiri" | "Logo_Kanan", file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notifySimpanError("File harus berupa gambar (PNG, JPG, WebP, atau SVG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === "string" ? reader.result : "";
      if (!src) return;

      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 240;
          const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
          const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
          const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));

          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const pngDataUrl = canvas.toDataURL("image/png");
            setForm((prev) => ({ ...prev, [field]: pngDataUrl }));
          } else {
            setForm((prev) => ({ ...prev, [field]: src }));
          }
        } catch {
          setForm((prev) => ({ ...prev, [field]: src }));
        }
      };
      img.onerror = () => {
        setForm((prev) => ({ ...prev, [field]: src }));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await savePengaturan(form);
      notifySimpanSuccess("Pengaturan profil & kop madrasah/sekolah tersimpan ke Firebase!");
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan pengaturan.");
    }
  };

  const handleBackupData = () => {
    setIsBackingUp(true);
    try {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const dateStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;

      const { password: _omittedPassword, ...safeConfig } = config || ({} as Pengaturan);

      const backupPayload = {
        metadata: {
          aplikasi: "Aplikasi Guru AI (EdAdmin Pro)",
          versiBackup: "1.0",
          tanggalBackup: now.toISOString(),
          namaGuru: config?.Nama_Guru || "-",
          namaSekolah: config?.Nama_Sekolah || "-",
          ringkasan: {
            kelas: kelasList.length,
            siswa: siswaList.length,
            nilai: nilaiList.length,
            agenda: agendaList.length,
            absensi: absensiList.length,
            mapel: mapelList.length,
            jadwal: jadwalList.length,
            siswaBimbingan: siswaBimbinganList.length,
            bimbinganWali: bimbinganList.length,
          },
        },
        data: {
          kelas: kelasList,
          siswa: siswaList,
          nilai: nilaiList,
          agenda: agendaList,
          absensi: absensiList,
          mapel: mapelList,
          jadwal: jadwalList,
          siswaBimbingan: siswaBimbinganList,
          bimbinganWali: bimbinganList,
          pengaturan: safeConfig,
        },
      };

      const jsonContent = JSON.stringify(backupPayload, null, 2);
      const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      const safeSchoolSlug = (config?.Nama_Sekolah || "guru-ai")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 32) || "guru-ai";

      const link = document.createElement("a");
      link.href = url;
      link.download = `backup-data-${safeSchoolSlug}-${dateStamp}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      const formattedTime = now.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      setLastBackupAt(formattedTime);
      try {
        localStorage.setItem("edadmin_last_backup_at", formattedTime);
      } catch {}

      notifyUnduhSuccess("File backup data (.JSON) berhasil diunduh!");
    } catch (err: any) {
      console.error("Gagal membuat backup JSON:", err);
      notifyUnduhError(err?.message || "Gagal mengunduh file cadangan JSON.");
    } finally {
      setIsBackingUp(false);
    }
  };

  const otherRecordsCount = absensiList.length + mapelList.length + jadwalList.length + bimbinganList.length;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            Pengaturan Profil Guru & Kop Sekolah
          </h2>
          <p className="text-xs text-slate-500">
            Data ini digunakan secara otomatis pada Kop Surat Laporan PDF, Kartu Pelajar, dan Nama Penandatangan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Box 1: Identitas Guru */}
            <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b pb-2">
                <ShieldCheck className="w-4 h-4" />
                Identitas Guru Pengampu
              </h3>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Guru Lengkap & Gelar</label>
                <input
                  type="text"
                  id="Nama_Guru"
                  value={form.Nama_Guru}
                  onChange={handleChange}
                  placeholder="Contoh: Budi Santoso, S.Pd., M.Pd."
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NIP Guru</label>
                <input
                  type="text"
                  id="NIP_Guru"
                  value={form.NIP_Guru}
                  onChange={handleChange}
                  placeholder="19900101 201501 1 002"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            {/* Box 2: Identitas Kepsek / Kepala Madrasah */}
            <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                <UserCheck className="w-4 h-4" />
                Identitas Kepala Madrasah / Sekolah
              </h3>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Kepala Madrasah / Sekolah</label>
                <input
                  type="text"
                  id="Nama_Kepsek"
                  value={form.Nama_Kepsek}
                  onChange={handleChange}
                  placeholder="Nama & Gelar Kepala Madrasah / Sekolah"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">NIP Kepala Madrasah / Sekolah</label>
                <input
                  type="text"
                  id="NIP_Kepsek"
                  value={form.NIP_Kepsek}
                  onChange={handleChange}
                  placeholder="NIP Kepala Madrasah / Sekolah"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Box 3: Identitas Madrasah / Sekolah & Kop Surat */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <h3 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <School className="w-4 h-4" />
              Identitas Madrasah / Sekolah &amp; Kop Surat Laporan
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="Pemerintah" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Kementerian / Instansi Induk (Baris 1 Kop)
                </label>
                <input
                  type="text"
                  id="Pemerintah"
                  value={form.Pemerintah}
                  onChange={handleChange}
                  placeholder="KEMENTERIAN AGAMA REPUBLIK INDONESIA"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label htmlFor="Instansi_Kemenag" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Instansi Kemenag Kabupaten / Kota (Baris 2 Kop)
                </label>
                <input
                  type="text"
                  id="Instansi_Kemenag"
                  value={form.Instansi_Kemenag ?? ""}
                  onChange={handleChange}
                  placeholder="KANTOR KEMENTERIAN AGAMA KABUPATEN CIAMIS"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label htmlFor="Nama_Sekolah" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Nama Resmi Madrasah / Sekolah (Baris 3 Kop)
                </label>
                <input
                  type="text"
                  id="Nama_Sekolah"
                  value={form.Nama_Sekolah}
                  onChange={handleChange}
                  placeholder="MADRASAH IBTIDAIYAH NEGERI 1 CIAMIS"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label htmlFor="Tempat_Tanda_Tangan" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Kota / Tempat Tanda Tangan Laporan
                </label>
                <input
                  type="text"
                  id="Tempat_Tanda_Tangan"
                  value={form.Tempat_Tanda_Tangan}
                  onChange={handleChange}
                  placeholder="Contoh: Ciamis"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="Alamat_Sekolah" className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Alamat Lengkap &amp; Telepon Madrasah / Sekolah
                </label>
                <input
                  type="text"
                  id="Alamat_Sekolah"
                  value={form.Alamat_Sekolah}
                  onChange={handleChange}
                  placeholder="Jl. Maparah No. 65 Kec. Panjalu Kab. Ciamis"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              {/* Input Logo Kiri: Logo Kementerian Agama (Pengganti Tut Wuri) */}
              <div className="p-3.5 bg-white dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="Logo_Kiri" className="block text-[11px] font-bold text-teal-700 dark:text-amber-300 uppercase">
                    Logo Kemenag (Kiri / Pengganti Tut Wuri)
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={logoKiriInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleLogoFileUpload("Logo_Kiri", e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => logoKiriInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/70 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload Logo</span>
                    </button>
                    {form.Logo_Kiri && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, Logo_Kiri: "" }))}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                        title="Kosongkan Logo Kiri"
                        aria-label="Kosongkan Logo Kiri"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden p-1">
                    {form.Logo_Kiri ? (
                      <img
                        src={form.Logo_Kiri}
                        alt="Pratinjau Logo Kemenag"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    id="Logo_Kiri"
                    value={form.Logo_Kiri}
                    onChange={handleChange}
                    placeholder="Tempel URL gambar logo Kemenag atau klik Upload Logo"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* Input Logo Kanan: Logo Madrasah / Sekolah */}
              <div className="p-3.5 bg-white dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="Logo_Kanan" className="block text-[11px] font-bold text-teal-700 dark:text-amber-300 uppercase">
                    Logo Madrasah / Sekolah (Kanan)
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={logoKananInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleLogoFileUpload("Logo_Kanan", e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => logoKananInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/80 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload Logo</span>
                    </button>
                    {form.Logo_Kanan && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, Logo_Kanan: "" }))}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer transition-colors"
                        title="Kosongkan Logo Kanan"
                        aria-label="Kosongkan Logo Kanan"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden p-1">
                    {form.Logo_Kanan ? (
                      <img
                        src={form.Logo_Kanan}
                        alt="Pratinjau Logo Madrasah"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <input
                    type="text"
                    id="Logo_Kanan"
                    value={form.Logo_Kanan}
                    onChange={handleChange}
                    placeholder="Tempel URL gambar logo madrasah/sekolah atau klik Upload Logo"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* Pratinjau Langsung Kop Surat Kemenag / Madrasah */}
            <div className="pt-2 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Pratinjau Langsung Kop Surat Laporan
              </p>
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b-[3px] border-double border-slate-800 dark:border-slate-300">
                  {form.Logo_Kiri ? (
                    <img
                      src={form.Logo_Kiri}
                      alt="Logo Kemenag Kiri"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
                  )}

                  <div className="text-center flex-1 min-w-0 leading-snug">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200 truncate">
                      {form.Pemerintah || "KEMENTERIAN AGAMA REPUBLIK INDONESIA"}
                    </p>
                    {(form.Instansi_Kemenag ?? "").trim() !== "" && (
                      <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-700 dark:text-slate-300 truncate">
                        {form.Instansi_Kemenag}
                      </p>
                    )}
                    <p className="text-xs sm:text-base font-black uppercase text-teal-900 dark:text-amber-300 truncate">
                      {form.Nama_Sekolah || "NAMA MADRASAH / SEKOLAH"}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {form.Alamat_Sekolah || "Alamat Lengkap Madrasah / Sekolah"}
                    </p>
                  </div>

                  {form.Logo_Kanan ? (
                    <img
                      src={form.Logo_Kanan}
                      alt="Logo Madrasah Kanan"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Box 4: Akses Keamanan & Akun Google */}
          <div className="p-5 bg-blue-50/60 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-800/60 space-y-4">
            <h3 className="font-bold text-xs uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-2 border-b border-blue-200 dark:border-blue-800 pb-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Status Autentikasi Akun Google & Database Cloud API
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Autentikasi aplikasi terhubung khusus via <strong>Akun Google & Firebase Auth</strong>. Seluruh kunci API database, kuota Firebase Spark Plan, dan sinkronisasi real-time secara otomatis diikat ke identitas akun Google aktif Anda.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Metode Login Aktif</span>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Google Identity & Firebase Auth (OAuth 2.0)</span>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Koneksi Database Cloud</span>
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span>Firestore Spark Plan (Auto-Sync)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Box 5: Informasi & Kredit Pengembang */}
          <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100/80 dark:from-slate-800/60 dark:to-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Informasi Aplikasi & Kredit Pengembang
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">Aplikasi Guru AI (EdAdmin Pro)</p>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                  Platform Administrasi Guru, Perangkat Ajar KBC, Modul Kokurikuler, & Asisten AI Terpadu
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 rounded-full font-bold text-[11px]">
                  Created by Agus Arifien
                </span>
                <div className="mt-1">
                  <a
                    href="https://agusarifien.madrasahebat.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 font-mono text-xs hover:underline font-bold"
                  >
                    agusarifien.madrasahebat.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs flex items-center space-x-2 shadow-md cursor-pointer transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan ke Firebase</span>
            </button>
          </div>
        </form>

        {/* Backup Data (Cadangan Lokal JSON) */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="p-5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-sm font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Backup Data (Cadangan Lokal JSON)
                </h4>
                <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 leading-relaxed">
                  Unduh seluruh data <strong>Siswa</strong>, <strong>Nilai</strong>, dan <strong>Agenda Mengajar</strong> (beserta absensi, mapel, jadwal, bimbingan, dan profil sekolah) dalam satu file <code>.json</code> sebagai cadangan aman di perangkat Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={handleBackupData}
                disabled={isBackingUp}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-md shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>{isBackingUp ? "Menyiapkan File..." : "Unduh Backup JSON"}</span>
              </button>
            </div>

            {/* Ringkasan Data yang Akan Di-backup */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Data Siswa</div>
                  <div className="text-sm font-black text-slate-800 dark:text-white">{siswaList.length}</div>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Data Nilai</div>
                  <div className="text-sm font-black text-slate-800 dark:text-white">{nilaiList.length}</div>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Agenda</div>
                  <div className="text-sm font-black text-slate-800 dark:text-white">{agendaList.length}</div>
                </div>
              </div>

              <div className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">Lainnya</div>
                  <div className="text-sm font-black text-slate-800 dark:text-white">{otherRecordsCount}</div>
                </div>
              </div>
            </div>

            {lastBackupAt && (
              <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Backup terakhir diunduh pada: {lastBackupAt}</span>
              </div>
            )}
          </div>
        </div>

        {/* Zona Bahaya / Reset Total */}
        {onNavigateToReset && (
          <div className="pt-6 border-t border-red-200 dark:border-red-900/50 space-y-3">
            <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-950/40 rounded-2xl border border-red-200 dark:border-red-900/40">
              <div className="space-y-1">
                <h4 className="text-xs font-black text-red-900 dark:text-red-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  ZONA BAHAYA: Hapus / Kosongkan Semua Isi Database
                </h4>
                <p className="text-[11px] text-red-700 dark:text-red-300 font-medium">
                  Hapus secara permanen seluruh siswa, absensi, nilai, agenda, bimbingan, dan data sekolah untuk digunakan dari nol.
                </p>
              </div>

              <button
                type="button"
                onClick={onNavigateToReset}
                className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-1.5 shadow-md shrink-0 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Buka Menu Hapus Database</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
