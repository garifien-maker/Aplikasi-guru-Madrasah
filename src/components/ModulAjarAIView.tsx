import React, { useState, useEffect, useMemo } from "react";
import { Wand2, Printer, Download, Sparkles, FileText, Loader2, AlertTriangle, BookOpen } from "lucide-react";
import { ModulFormState, Pengaturan, Kelas, Mapel, Siswa, Jadwal } from "../types";
import { notifySimpanSuccess, notifySimpanError, notifyCetakSuccess, notifyUnduhSuccess, notifyUnduhError } from "../lib/swal";
import { extractSyncedProfile, composeDocumentWithOfficialKop } from "../lib/docProfileSync";
import { parseApiJsonResponse } from "../lib/apiClient";
import {
  buildKelasFaseOptions,
  detectGradeNumber,
  detectFaseLongLabelFromGrade,
  resolveAlokasiWaktu,
  MI_STANDARD_MAPEL_PRESET
} from "../lib/kurikulumSync";
import { ProfileSyncBanner } from "./ProfileSyncBanner";

interface ModulAjarAIViewProps {
  config: Pengaturan;
  kelasList?: Kelas[];
  mapelList?: Mapel[];
  siswaList?: Siswa[];
  jadwalList?: Jadwal[];
}

export const ModulAjarAIView: React.FC<ModulAjarAIViewProps> = ({
  config,
  kelasList = [],
  mapelList = [],
  siswaList = [],
  jadwalList = []
}) => {
  const initialProfile = extractSyncedProfile(config);

  const [form, setForm] = useState<ModulFormState>({
    namaGuru: initialProfile.namaGuru,
    nipGuru: initialProfile.nipGuru,
    pemerintah: initialProfile.pemerintah,
    instansiKemenag: initialProfile.instansiKemenag,
    namaSekolah: initialProfile.namaSekolah,
    alamatSekolah: initialProfile.alamatSekolah,
    namaKepsek: initialProfile.namaKepsek,
    nipKepsek: initialProfile.nipKepsek,
    kotaTanggal: initialProfile.kotaTanggal,
    tahunAjaran: "2026/2027",
    jenjang: "MI",
    fase: "Fase B (Kelas 3-4)",
    kelas: "IV",
    waktu: "2 x 35 Menit (2 JP)",
    mataPelajaran: "IPAS",
    topik: "Tumbuhan, Sumber Kehidupan di Bumi",
    subTopik: "Bagian Tubuh Tumbuhan dan Proses Fotosintesis",
    jumlahPertemuan: "2",
    model: "Problem Based Learning (PBL)",
    tujuan: "",
    karakteristik: "Siswa MI aktif, antusias belajar melalui pengamatan benda konkret, permainan edukatif, dan diskusi kelompok."
  });

  const kelasFaseOptions = useMemo(
    () => buildKelasFaseOptions(kelasList, siswaList, jadwalList),
    [kelasList, siswaList, jadwalList]
  );

  const mapelOptions = useMemo(() => {
    const names = new Set<string>();
    mapelList.forEach((m) => {
      if (m.namaMapel?.trim()) names.add(m.namaMapel.trim());
    });
    if (names.size === 0) {
      MI_STANDARD_MAPEL_PRESET.forEach((p) => names.add(p.namaMapel));
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, "id", { sensitivity: "base" }));
  }, [mapelList]);

  const [loading, setLoading] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  useEffect(() => {
    const p = extractSyncedProfile(config);
    setForm((prev) => ({
      ...prev,
      namaGuru: p.namaGuru,
      nipGuru: p.nipGuru,
      pemerintah: p.pemerintah,
      instansiKemenag: p.instansiKemenag,
      namaSekolah: p.namaSekolah,
      alamatSekolah: p.alamatSekolah,
      namaKepsek: p.namaKepsek,
      nipKepsek: p.nipKepsek,
      kotaTanggal: p.kotaTanggal
    }));
  }, [
    config.Pemerintah,
    config.Instansi_Kemenag,
    config.Nama_Sekolah,
    config.Alamat_Sekolah,
    config.Nama_Guru,
    config.NIP_Guru,
    config.Nama_Kepsek,
    config.NIP_Kepsek,
    config.Tempat_Tanda_Tangan
  ]);

  const handleManualSyncProfile = () => {
    const p = extractSyncedProfile(config);
    setForm((prev) => ({
      ...prev,
      namaGuru: p.namaGuru,
      nipGuru: p.nipGuru,
      pemerintah: p.pemerintah,
      instansiKemenag: p.instansiKemenag,
      namaSekolah: p.namaSekolah,
      alamatSekolah: p.alamatSekolah,
      namaKepsek: p.namaKepsek,
      nipKepsek: p.nipKepsek,
      kotaTanggal: p.kotaTanggal
    }));
    notifySimpanSuccess("Data profil guru & kop sekolah berhasil disinkronkan ke Modul Ajar!");
  };

  const getComposedModulHtml = (rawHtml: string) => {
    return composeDocumentWithOfficialKop(rawHtml, config, {
      pemerintah: form.pemerintah,
      instansiKemenag: form.instansiKemenag,
      namaSekolah: form.namaSekolah,
      alamatSekolah: form.alamatSekolah
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const cleanHtmlContent = (rawHtml: string): string => {
    if (!rawHtml) return "";
    return rawHtml
      .replace(/```[a-zA-Z]*\n?/g, "")
      .replace(/```/g, "")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/^#+\s*(.*?)$/gm, "<h3>$1</h3>")
      .replace(/`/g, "")
      .trim();
  };

  const handleGenerate = async () => {
    if (
      !form.namaGuru ||
      !form.namaSekolah ||
      !form.tahunAjaran ||
      !form.jenjang ||
      !form.fase ||
      !form.kelas ||
      !form.mataPelajaran ||
      !form.topik ||
      !form.waktu ||
      !form.model
    ) {
      notifySimpanError("Mohon lengkapi seluruh kolom bertanda bintang (*)");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/generate-modul", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await parseApiJsonResponse(res);
      if (data.status === "success" && data.html) {
        const cleaned = cleanHtmlContent(data.html);
        setGeneratedHtml(cleaned);
        notifySimpanSuccess("Modul Ajar AI berhasil dibuat dan siap dicetak!");
      } else {
        throw new Error(data.message || "Gagal membuat modul AI.");
      }
    } catch (err: any) {
      notifySimpanError(err.message || "Terjadi kesalahan saat memproses generator AI.");
    } finally {
      setLoading(false);
    }
  };

  // Export Word .doc
  const handleExportWord = () => {
    if (!generatedHtml) return;

    try {
      const header = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset='utf-8'>
          <title>Modul Ajar Deep Learning</title>
          <style>
            @page { size: A4 portrait; margin: 2cm 1.5cm 2cm 1.5cm; }
            body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; line-height: 1.25; color: #000000; }
            h1 { font-size: 16pt; text-align: center; font-weight: bold; margin-bottom: 14pt; text-transform: uppercase; color: #000000; }
            h2 { font-size: 12pt; font-weight: bold; border-bottom: 1.5pt solid #000000; padding-bottom: 3pt; margin-top: 16pt; margin-bottom: 8pt; color: #000000; text-transform: uppercase; }
            h3 { font-size: 11pt; font-weight: bold; margin-top: 12pt; margin-bottom: 6pt; color: #000000; }
            p { margin-bottom: 6pt; text-align: justify; color: #000000; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 12pt; page-break-inside: auto; }
            thead { display: table-header-group; }
            tr { page-break-inside: avoid !important; break-inside: avoid !important; }
            th { border: 1pt solid #000000; padding: 6pt 8pt; vertical-align: middle; text-align: center; font-size: 10pt; font-weight: bold; background-color: #1e3a8a !important; color: #ffffff !important; }
            td { border: 1pt solid #000000; padding: 6pt 8pt; vertical-align: top; text-align: left; font-size: 10pt; color: #000000 !important; background-color: #ffffff !important; }
            table.ttd-table, table.signature-table, table.kop-table { border: none !important; mso-border-alt: none !important; }
            table.ttd-table td, table.signature-table td, table.kop-table td { border: none !important; mso-border-alt: none !important; background-color: transparent !important; }
            ul, ol { margin-bottom: 6pt; padding-left: 18pt; }
            li { margin-bottom: 3pt; color: #000000; }
          </style>
        </head>
        <body>
      `;
      const footer = "</body></html>";
      const composedHtml = getComposedModulHtml(generatedHtml);
      const fullSource = header + composedHtml + footer;

      const blob = new Blob(["\ufeff", fullSource], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const cleanTopic = form.topik ? form.topik.replace(/\s+/g, "_") : "Modul";
      link.href = url;
      link.download = `Modul_Ajar_DeepLearning_${cleanTopic}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      notifyUnduhSuccess("Modul Ajar (.DOC) berhasil diunduh!");
    } catch (err: any) {
      notifyUnduhError("Gagal mengunduh file Word.");
    }
  };

  // Print PDF
  const handlePrint = () => {
    if (!generatedHtml) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      notifyCetakSuccess("Gagal membuka jendela cetak.");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Cetak Modul Ajar - ${form.topik}</title>
          <style>
            @page { size: A4 portrait; margin: 1.5cm; }
            body { font-family: 'Times New Roman', Times, serif; font-size: 11pt; line-height: 1.25; color: #000000; margin: 0; padding: 0; }
            h1 { font-size: 16pt; text-align: center; font-weight: bold; text-transform: uppercase; margin-bottom: 15px; color: #000000; }
            h2 { font-size: 12pt; font-weight: bold; border-bottom: 1.5px solid #000000; padding-bottom: 4px; margin-top: 18px; margin-bottom: 8px; color: #000000; text-transform: uppercase; }
            h3 { font-size: 11pt; font-weight: bold; margin-top: 12px; margin-bottom: 6px; color: #000000; }
            p { margin-bottom: 8px; text-align: justify; color: #000000; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 14px; page-break-inside: auto; }
            thead { display: table-header-group !important; }
            tr { page-break-inside: avoid !important; break-inside: avoid !important; }
            th { border: 1px solid #000000 !important; padding: 6px 8px; vertical-align: middle; text-align: center; font-size: 10pt; font-weight: bold; background-color: #1e3a8a !important; color: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            td { border: 1px solid #000000 !important; padding: 6px 8px; vertical-align: top; text-align: left; font-size: 10pt; color: #000000 !important; background-color: #ffffff !important; }
            table.ttd-table, table.signature-table, table.kop-table { border: none !important; }
            table.ttd-table td, table.signature-table td, table.kop-table td { border: none !important; background: transparent !important; }
            ul, ol { margin-bottom: 8px; padding-left: 18px; }
            li { margin-bottom: 3px; color: #000000; }
            img, .logo-sekolah, .kop-logo { max-height: 70px; width: auto; object-fit: contain; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            @media print {
              body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              img, .logo-sekolah, .kop-logo { display: inline-block !important; visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              table { page-break-inside: auto; }
              tr { page-break-inside: avoid !important; break-inside: avoid !important; }
              thead { display: table-header-group !important; }
            }
          </style>
        </head>
        <body>
          ${getComposedModulHtml(generatedHtml)}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
      notifyCetakSuccess("Dokumen dikirim ke printer!");
    }, 500);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[80vh]">
      {/* Left Form Panel */}
      <div className="w-full lg:w-[420px] bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col shrink-0 overflow-hidden">
        {/* Header */}
        <div className="p-5 bg-gradient-to-br from-blue-800 via-indigo-800 to-slate-900 text-white space-y-1 relative">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
            <h2 className="font-extrabold text-base tracking-tight">AI Modul Ajar Generator</h2>
          </div>
          <p className="text-xs text-blue-200 font-medium">Deep Learning Pro - Kurikulum Merdeka</p>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300 border border-red-200 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 text-xs font-semibold rounded-xl flex items-center space-x-2">
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Section Data Pengajar */}
          <div className="space-y-3">
            <ProfileSyncBanner config={config} onSync={handleManualSyncProfile} compact />

            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b pb-1">
              Data Pengajar, Madrasah & Pengesahan
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Guru / Penyusun *</label>
                <input
                  type="text"
                  id="namaGuru"
                  value={form.namaGuru}
                  onChange={handleChange}
                  placeholder="Gelar dan Nama Lengkap"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">NIP Guru</label>
                <input
                  type="text"
                  id="nipGuru"
                  value={form.nipGuru || ""}
                  onChange={handleChange}
                  placeholder="NIP / NUPTK"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Madrasah / Sekolah *</label>
                <input
                  type="text"
                  id="namaSekolah"
                  value={form.namaSekolah}
                  onChange={handleChange}
                  placeholder="Misal: MTsN 1 Ciamis"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tahun Ajaran *</label>
                <input
                  type="text"
                  id="tahunAjaran"
                  value={form.tahunAjaran}
                  onChange={handleChange}
                  placeholder="2026/2027"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Instansi Kemenag / Dinas</label>
              <input
                type="text"
                id="instansiKemenag"
                value={form.instansiKemenag || ""}
                onChange={handleChange}
                placeholder="Kantor Kementerian Agama Kabupaten"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Alamat Sekolah / Madrasah</label>
              <input
                type="text"
                id="alamatSekolah"
                value={form.alamatSekolah || ""}
                onChange={handleChange}
                placeholder="Alamat lengkap satuan pendidikan"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kepala Madrasah / Sekolah</label>
                <input
                  type="text"
                  id="namaKepsek"
                  value={form.namaKepsek || ""}
                  onChange={handleChange}
                  placeholder="Nama Kepala"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">NIP Kepala</label>
                <input
                  type="text"
                  id="nipKepsek"
                  value={form.nipKepsek || ""}
                  onChange={handleChange}
                  placeholder="NIP Kepala"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kota & Tanggal Pengesahan</label>
              <input
                type="text"
                id="kotaTanggal"
                value={form.kotaTanggal || ""}
                onChange={handleChange}
                placeholder="Ciamis, 24 November 2026"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>
          </div>

          {/* Section Informasi Modul */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b pb-1">
              Informasi Modul
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Jenjang *</label>
                <select
                  id="jenjang"
                  value={form.jenjang}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                >
                  <option value="MI">Madrasah Ibtidaiyah (MI)</option>
                  <option value="MI / SD">MI / SD</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fase (MI) *</label>
                <select
                  id="fase"
                  value={form.fase}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                >
                  <option value="Fase A (Kelas 1-2)">Fase A (Kelas I–II)</option>
                  <option value="Fase B (Kelas 3-4)">Fase B (Kelas III–IV)</option>
                  <option value="Fase C (Kelas 5-6)">Fase C (Kelas V–VI)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kelas (Sinkron) *</label>
                <select
                  id="kelas"
                  value={form.kelas}
                  onChange={(e) => {
                    const selectedKelas = e.target.value;
                    const grade = detectGradeNumber(selectedKelas);
                    const nextFase = detectFaseLongLabelFromGrade(grade);
                    setForm((prev) => ({ ...prev, kelas: selectedKelas, fase: nextFase }));
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none cursor-pointer"
                >
                  {!kelasFaseOptions.some((o) => o.kelasName === form.kelas) && (
                    <option value={form.kelas}>Kelas {form.kelas}</option>
                  )}
                  {kelasFaseOptions.map((opt) => (
                    <option key={opt.value} value={opt.kelasName}>
                      {opt.value}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Waktu (35 mnt/JP) *</label>
                <input
                  type="text"
                  id="waktu"
                  value={form.waktu}
                  onChange={handleChange}
                  placeholder="2 x 35 Menit (2 JP)"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mata Pelajaran (Sinkron) *</label>
              <select
                id="mataPelajaran"
                value={form.mataPelajaran}
                onChange={(e) => {
                  const selectedMapel = e.target.value;
                  const alokasi = resolveAlokasiWaktu(selectedMapel, form.kelas, mapelList, jadwalList, form.kelas);
                  const jpPerPertemuan = Math.min(alokasi.jpPerMinggu, 3);
                  setForm((prev) => ({
                    ...prev,
                    mataPelajaran: selectedMapel,
                    waktu: `${jpPerPertemuan} x 35 Menit (${jpPerPertemuan} JP)`
                  }));
                }}
                className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none cursor-pointer"
              >
                {!mapelOptions.some((m) => m.toLowerCase() === form.mataPelajaran.toLowerCase()) && (
                  <option value={form.mataPelajaran}>{form.mataPelajaran}</option>
                )}
                {mapelOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section Materi & Model */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider border-b pb-1">
              Materi & Model Pembelajaran
            </p>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bab / Topik Utama *</label>
              <input
                type="text"
                id="topik"
                value={form.topik}
                onChange={handleChange}
                placeholder="Topik Pembelajaran"
                className="w-full px-3 py-2 text-xs font-bold text-blue-900 dark:text-blue-200 border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Sub-Topik</label>
              <input
                type="text"
                id="subTopik"
                value={form.subTopik}
                onChange={handleChange}
                placeholder="Opsional / Sub-Materi"
                className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 outline-none"
              />
            </div>

            <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl border border-blue-100 dark:border-blue-900 space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Jumlah Pertemuan *</label>
                <select
                  id="jumlahPertemuan"
                  value={form.jumlahPertemuan}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 outline-none"
                >
                  <option value="1">1 Pertemuan</option>
                  <option value="2">2 Pertemuan</option>
                  <option value="3">3 Pertemuan</option>
                  <option value="4">4 Pertemuan</option>
                  <option value="5">5 Pertemuan</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Model Pembelajaran *</label>
                <select
                  id="model"
                  value={form.model}
                  onChange={handleChange}
                  className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
                >
                  <option value="Problem Based Learning (PBL)">Problem Based Learning (PBL)</option>
                  <option value="Project Based Learning (PjBL)">Project Based Learning (PjBL)</option>
                  <option value="Discovery Learning">Discovery Learning</option>
                  <option value="Inquiry Learning">Inquiry Learning</option>
                  <option value="Cooperative Learning">Cooperative Learning</option>
                  <option value="Teaching at the Right Level (TaRL)">Teaching at the Right Level (TaRL)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-blue-900 dark:text-blue-200 uppercase mb-1">Metode Pembelajaran (Opsional)</label>
                <input
                  type="text"
                  id="metode"
                  value={form.metode || ""}
                  onChange={handleChange}
                  placeholder="Misal: Diskusi, Eksperimen, Unjuk Kerja (Kosongkan jika AI yang menentukan)"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none placeholder:text-slate-400"
                />
                <p className="text-[10px] text-slate-500 mt-1">Jika dikosongkan, AI akan menentukan metode terbaik secara otomatis.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-extrabold py-3 px-4 rounded-xl shadow-lg transition-transform hover:scale-101 flex items-center justify-center space-x-2 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Meracik Modul AI...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-5 h-5 text-amber-300" />
                <span>GENERATE MODUL PREMIUM</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Right Preview Workspace */}
      <div className="flex-1 bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        {/* Workspace Toolbar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Workspace Pratinjau Dokumen</h3>
              <p className="text-[11px] text-slate-500">Hasil racikan AI siap ekspor ke Word (.doc) atau cetak langsung</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={handlePrint}
              disabled={!generatedHtml}
              className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak PDF</span>
            </button>

            <button
              onClick={handleExportWord}
              disabled={!generatedHtml}
              className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Word (.DOC)</span>
            </button>
          </div>
        </div>

        {/* Content Display */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-950/80 custom-scrollbar">
          {!generatedHtml && !loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl bg-white/50 dark:bg-slate-900/50">
              <BookOpen className="w-16 h-16 text-slate-300 dark:text-slate-600 mb-4" />
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-base">Kertas Modul Masih Kosong</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Lengkapi formulir di sebelah kiri dan klik <b>GENERATE MODUL PREMIUM</b> untuk meminta AI menyusun RPP Deep Learning otomatis.
              </p>
            </div>
          )}

          {loading && (
            <div className="h-[500px] flex flex-col items-center justify-center text-center p-8 space-y-4">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
              <h4 className="font-bold text-slate-800 dark:text-white text-base">Meracik Modul Pembelajaran...</h4>
              <p className="text-xs text-slate-500 max-w-md">
                Gemini AI sedang menyusun kerangka Deep Learning, skenario kegiatan guru & siswa per sintak model, tabel diagnostik, serta LKPD interaktif.
              </p>
            </div>
          )}

          {generatedHtml && !loading && (
            <div className="max-w-3xl mx-auto bg-white text-slate-900 p-8 sm:p-12 shadow-xl rounded-xl border border-slate-200 text-xs leading-relaxed space-y-4 font-serif">
              <div
                dangerouslySetInnerHTML={{ __html: getComposedModulHtml(generatedHtml) }}
                className="prose max-w-none prose-headings:font-sans prose-h1:text-xl prose-h1:font-black prose-h1:text-center prose-h1:text-blue-900 prose-h2:text-sm prose-h2:font-bold prose-h2:border-b-2 prose-h2:border-blue-900 prose-h2:pb-1 prose-h2:mt-6 prose-table:w-full prose-table:border-collapse prose-th:border prose-th:border-slate-700 prose-th:p-2.5 prose-th:bg-blue-900 prose-th:text-white prose-th:font-bold prose-th:text-center prose-td:border prose-td:border-slate-300 prose-td:p-2 prose-td:text-slate-800 [&_.kop-table_td]:border-0 [&_.ttd-table_td]:border-0"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
