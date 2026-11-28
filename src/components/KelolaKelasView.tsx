import React, { useState, useMemo } from "react";
import {
  School,
  Plus,
  Trash2,
  Pencil,
  X,
  Save,
  Users,
  Clock,
  Search,
  RefreshCw,
  CheckCircle2,
  Link2
} from "lucide-react";
import {
  Kelas,
  Siswa,
  Jadwal,
  LogAbsensi,
  DataNilai,
  JurnalAgenda,
  SiswaBimbingan,
  BimbinganWali,
  Pengaturan
} from "../types";
import {
  saveDocument,
  deleteDocument,
  batchSaveDocuments,
  COLLECTIONS
} from "../lib/firebase";
import { MI_STANDARD_KELAS_PRESET } from "../lib/kurikulumSync";
import {
  notifySimpanSuccess,
  notifySimpanError,
  notifyEditSuccess,
  notifyEditError,
  notifyHapusSuccess,
  notifyHapusError,
  confirmDeleteAlert
} from "../lib/swal";

interface KelolaKelasViewProps {
  kelasList: Kelas[];
  siswaList: Siswa[];
  jadwalList: Jadwal[];
  absensiList: LogAbsensi[];
  nilaiList: DataNilai[];
  agendaList: JurnalAgenda[];
  siswaBimbinganList: SiswaBimbingan[];
  bimbinganList: BimbinganWali[];
  config: Pengaturan;
}

export const KelolaKelasView: React.FC<KelolaKelasViewProps> = ({
  kelasList,
  siswaList,
  jadwalList,
  absensiList,
  nilaiList,
  agendaList,
  siswaBimbinganList,
  bimbinganList,
  config
}) => {
  const [namaKelas, setNamaKelas] = useState("");
  const [tingkat, setTingkat] = useState("");
  const [waliKelas, setWaliKelas] = useState("");
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [keterangan, setKeterangan] = useState("");
  const [search, setSearch] = useState("");
  const [isSyncingLegacy, setIsSyncingLegacy] = useState(false);
  const [isLoadingMiPreset, setIsLoadingMiPreset] = useState(false);

  // Edit Kelas Modal State
  const [editingKelas, setEditingKelas] = useState<Kelas | null>(null);
  const [editNamaKelas, setEditNamaKelas] = useState("");
  const [editTingkat, setEditTingkat] = useState("");
  const [editWaliKelas, setEditWaliKelas] = useState("");
  const [editTahunAjaran, setEditTahunAjaran] = useState("2026/2027");
  const [editKeterangan, setEditKeterangan] = useState("");
  const [cascadeRename, setCascadeRename] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Detect any legacy classes in connected data that are not yet registered in Master Kelas
  const unregisteredLegacyClasses = useMemo(() => {
    const registeredLower = new Set(
      kelasList.map((k) => (k.namaKelas || "").trim().toLowerCase())
    );
    const missingMap = new Map<string, string>();

    const collect = (items: Array<{ kelas?: string }>) => {
      items.forEach((item) => {
        const trimmed = (item.kelas || "").trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (!registeredLower.has(lower) && !missingMap.has(lower)) {
          missingMap.set(lower, trimmed);
        }
      });
    };

    collect(siswaList);
    collect(jadwalList);
    collect(absensiList);
    collect(nilaiList);
    collect(agendaList);
    collect(siswaBimbinganList);
    collect(bimbinganList);

    return Array.from(missingMap.values()).sort((a, b) =>
      a.localeCompare(b, "id", { numeric: true, sensitivity: "base" })
    );
  }, [
    kelasList,
    siswaList,
    jadwalList,
    absensiList,
    nilaiList,
    agendaList,
    siswaBimbinganList,
    bimbinganList
  ]);

  // Sorted and filtered master classes
  const sortedKelasList = useMemo(() => {
    return [...kelasList]
      .filter((k) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          (k.namaKelas || "").toLowerCase().includes(q) ||
          (k.tingkat || "").toLowerCase().includes(q) ||
          (k.waliKelas || "").toLowerCase().includes(q) ||
          (k.keterangan || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        (a.namaKelas || "").localeCompare(b.namaKelas || "", "id", {
          numeric: true,
          sensitivity: "base"
        })
      );
  }, [kelasList, search]);

  const countSiswaInKelas = (name: string) =>
    siswaList.filter((s) => s.kelas === name).length;

  const countJadwalInKelas = (name: string) =>
    jadwalList.filter((j) => j.kelas === name).length;

  const totalSiswaTerhubung = useMemo(() => {
    const names = new Set(kelasList.map((k) => k.namaKelas));
    return siswaList.filter((s) => names.has(s.kelas)).length;
  }, [kelasList, siswaList]);

  const totalKelasAktifJadwal = useMemo(() => {
    const names = new Set(kelasList.map((k) => k.namaKelas));
    const withJadwal = new Set(
      jadwalList.filter((j) => names.has(j.kelas)).map((j) => j.kelas)
    );
    return withJadwal.size;
  }, [kelasList, jadwalList]);

  const handleSyncLegacyClasses = async () => {
    if (unregisteredLegacyClasses.length === 0 || isSyncingLegacy) return;
    setIsSyncingLegacy(true);
    try {
      const now = Date.now();
      const newClasses: Kelas[] = unregisteredLegacyClasses.map((nama, idx) => ({
        id: `k_${now}_${idx}`,
        namaKelas: nama,
        tingkat: "",
        waliKelas: config.Nama_Guru || "",
        tahunAjaran: "2026/2027",
        keterangan: "Disinkronkan otomatis dari data eksisting"
      }));
      await batchSaveDocuments(COLLECTIONS.KELAS, newClasses);
      notifySimpanSuccess(
        `${newClasses.length} kelas eksisting berhasil disinkronkan ke Master Kelas!`
      );
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyinkronkan kelas eksisting.");
    } finally {
      setIsSyncingLegacy(false);
    }
  };

  const handleLoadMiKelasPreset = async () => {
    if (isLoadingMiPreset) return;
    const existingLower = new Set(
      kelasList.map((k) => (k.namaKelas || "").trim().toLowerCase())
    );
    const missingPreset = MI_STANDARD_KELAS_PRESET.filter(
      (p) => !existingLower.has(p.namaKelas.toLowerCase())
    );

    if (missingPreset.length === 0) {
      notifySimpanSuccess("Semua kelas standar MI (I A s.d. VI A / Fase A, B, C) sudah terdaftar!");
      return;
    }

    setIsLoadingMiPreset(true);
    try {
      const now = Date.now();
      const newClasses: Kelas[] = missingPreset.map((p, idx) => ({
        id: `k_mi_${now}_${idx}`,
        namaKelas: p.namaKelas,
        tingkat: p.tingkat,
        waliKelas: config.Nama_Guru || "",
        tahunAjaran: tahunAjaran.trim() || "2026/2027",
        keterangan: p.keterangan
      }));
      await batchSaveDocuments(COLLECTIONS.KELAS, newClasses);
      notifySimpanSuccess(
        `${newClasses.length} kelas standar MI (Fase A, B, C) berhasil ditambahkan dan langsung tersinkron!`
      );
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal memuat kelas standar MI.");
    } finally {
      setIsLoadingMiPreset(false);
    }
  };

  const handleAddKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = namaKelas.trim();
    if (!cleanedName) {
      notifySimpanError("Mohon isi Nama Kelas.");
      return;
    }

    const duplicate = kelasList.find(
      (k) => k.namaKelas.trim().toLowerCase() === cleanedName.toLowerCase()
    );
    if (duplicate) {
      notifySimpanError(`Kelas "${cleanedName}" sudah terdaftar.`);
      return;
    }

    const id = `k_${Date.now()}`;
    const newKelas: Kelas = {
      id,
      namaKelas: cleanedName,
      tingkat: tingkat.trim(),
      waliKelas: waliKelas.trim(),
      tahunAjaran: tahunAjaran.trim() || "2026/2027",
      keterangan: keterangan.trim()
    };

    try {
      await saveDocument(COLLECTIONS.KELAS, id, newKelas);
      setNamaKelas("");
      setTingkat("");
      setWaliKelas("");
      setKeterangan("");
      notifySimpanSuccess(
        `Kelas ${newKelas.namaKelas} berhasil ditambahkan dan langsung tersedia di semua menu terkait!`
      );
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan data kelas.");
    }
  };

  const handleStartEdit = (k: Kelas) => {
    setEditingKelas(k);
    setEditNamaKelas(k.namaKelas);
    setEditTingkat(k.tingkat || "");
    setEditWaliKelas(k.waliKelas || "");
    setEditTahunAjaran(k.tahunAjaran || "2026/2027");
    setEditKeterangan(k.keterangan || "");
    setCascadeRename(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKelas || isSavingEdit) return;

    const cleanedName = editNamaKelas.trim();
    if (!cleanedName) {
      notifyEditError("Nama Kelas tidak boleh kosong.");
      return;
    }

    const duplicate = kelasList.find(
      (k) =>
        k.id !== editingKelas.id &&
        k.namaKelas.trim().toLowerCase() === cleanedName.toLowerCase()
    );
    if (duplicate) {
      notifyEditError(`Kelas "${cleanedName}" sudah digunakan.`);
      return;
    }

    const oldName = editingKelas.namaKelas;
    const isRenamed = oldName !== cleanedName;

    const updatedKelas: Kelas = {
      ...editingKelas,
      namaKelas: cleanedName,
      tingkat: editTingkat.trim(),
      waliKelas: editWaliKelas.trim(),
      tahunAjaran: editTahunAjaran.trim() || "2026/2027",
      keterangan: editKeterangan.trim()
    };

    setIsSavingEdit(true);
    try {
      await saveDocument(COLLECTIONS.KELAS, editingKelas.id, updatedKelas);

      let syncedCount = 0;
      if (isRenamed && cascadeRename) {
        const siswaToUpdate = siswaList
          .filter((s) => s.kelas === oldName)
          .map((s) => ({ ...s, kelas: cleanedName }));
        const jadwalToUpdate = jadwalList
          .filter((j) => j.kelas === oldName)
          .map((j) => ({ ...j, kelas: cleanedName }));
        const absensiToUpdate = absensiList
          .filter((a) => a.kelas === oldName)
          .map((a) => ({ ...a, kelas: cleanedName }));
        const nilaiToUpdate = nilaiList
          .filter((n) => n.kelas === oldName)
          .map((n) => ({ ...n, kelas: cleanedName }));
        const agendaToUpdate = agendaList
          .filter((ag) => ag.kelas === oldName)
          .map((ag) => ({ ...ag, kelas: cleanedName }));
        const siswaBimbinganToUpdate = siswaBimbinganList
          .filter((sb) => sb.kelas === oldName)
          .map((sb) => ({ ...sb, kelas: cleanedName }));
        const bimbinganToUpdate = bimbinganList
          .filter((b) => b.kelas === oldName)
          .map((b) => ({ ...b, kelas: cleanedName }));

        syncedCount =
          siswaToUpdate.length +
          jadwalToUpdate.length +
          absensiToUpdate.length +
          nilaiToUpdate.length +
          agendaToUpdate.length +
          siswaBimbinganToUpdate.length +
          bimbinganToUpdate.length;

        const cascadeTasks: Array<Promise<void>> = [];
        if (siswaToUpdate.length > 0) {
          cascadeTasks.push(batchSaveDocuments(COLLECTIONS.SISWA, siswaToUpdate));
        }
        if (jadwalToUpdate.length > 0) {
          cascadeTasks.push(batchSaveDocuments(COLLECTIONS.JADWAL, jadwalToUpdate));
        }
        if (absensiToUpdate.length > 0) {
          cascadeTasks.push(batchSaveDocuments(COLLECTIONS.LOG_ABSENSI, absensiToUpdate));
        }
        if (nilaiToUpdate.length > 0) {
          cascadeTasks.push(batchSaveDocuments(COLLECTIONS.DATA_NILAI, nilaiToUpdate));
        }
        if (agendaToUpdate.length > 0) {
          cascadeTasks.push(batchSaveDocuments(COLLECTIONS.JURNAL_AGENDA, agendaToUpdate));
        }
        if (siswaBimbinganToUpdate.length > 0) {
          cascadeTasks.push(
            batchSaveDocuments(COLLECTIONS.SISWA_BIMBINGAN, siswaBimbinganToUpdate)
          );
        }
        if (bimbinganToUpdate.length > 0) {
          cascadeTasks.push(
            batchSaveDocuments(COLLECTIONS.BIMBINGAN_WALI, bimbinganToUpdate)
          );
        }

        if (cascadeTasks.length > 0) {
          await Promise.all(cascadeTasks);
        }
      }

      setEditingKelas(null);
      if (isRenamed && cascadeRename && syncedCount > 0) {
        notifyEditSuccess(
          `Kelas diperbarui menjadi ${cleanedName} dan ${syncedCount} data terkait ikut tersinkronisasi!`
        );
      } else {
        notifyEditSuccess(`Data kelas ${cleanedName} berhasil diperbarui!`);
      }
    } catch (err: any) {
      notifyEditError(err.message || "Gagal memperbarui data kelas.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteKelas = async (k: Kelas) => {
    const siswaCount = countSiswaInKelas(k.namaKelas);
    const jadwalCount = countJadwalInKelas(k.namaKelas);
    const usageNote =
      siswaCount > 0 || jadwalCount > 0
        ? ` Saat ini masih ada ${siswaCount} siswa dan ${jadwalCount} jadwal pada kelas ini (data siswa/jadwal tidak ikut terhapus).`
        : "";

    const isConfirmed = await confirmDeleteAlert(
      "Hapus Data Kelas?",
      `Apakah Anda yakin ingin menghapus kelas ${k.namaKelas} dari daftar Master Kelas?${usageNote}`
    );

    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.KELAS, k.id);
        notifyHapusSuccess(`Kelas ${k.namaKelas} berhasil dihapus.`);
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus kelas.");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Overview Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-3.5 shadow-xs">
          <div className="w-11 h-11 bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 rounded-xl flex items-center justify-center shrink-0 border border-teal-200/70 dark:border-teal-800/70">
            <School className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Total Kelas Terdaftar
            </p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {kelasList.length}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-3.5 shadow-xs">
          <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 rounded-xl flex items-center justify-center shrink-0 border border-emerald-200/70 dark:border-emerald-800/70">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Siswa Terhubung
            </p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {totalSiswaTerhubung}
            </h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-3.5 shadow-xs">
          <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 rounded-xl flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-amber-800/70">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Kelas Memiliki Jadwal
            </p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {totalKelasAktifJadwal}
            </h3>
          </div>
        </div>
      </div>

      {/* Auto-sync notice if legacy classes exist in Siswa/Jadwal/etc. */}
      {unregisteredLegacyClasses.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-700/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                Ditemukan {unregisteredLegacyClasses.length} kelas dari data eksisting yang belum terdaftar di Master Kelas
              </span>
            </p>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
              Kelas: <strong>{unregisteredLegacyClasses.join(", ")}</strong>. Klik tombol di samping agar langsung masuk ke Master Kelas.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncLegacyClasses}
            disabled={isSyncingLegacy}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-emerald-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLegacy ? "animate-spin" : ""}`} />
            <span>{isSyncingLegacy ? "Menyinkronkan..." : "Sinkronkan Kelas Otomatis"}</span>
          </button>
        </div>
      )}

      {/* Form Tambah Kelas */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <School className="w-5 h-5 text-teal-600 dark:text-amber-400" />
              Kelola Master Kelas / Rombel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daftar kelas di sini tersinkron otomatis ke Kelola Siswa, Cetak Kartu QR, Jadwal, Absensi, Penilaian, Agenda, Bimbingan Wali, Dashboard &amp; Pusat Laporan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={handleLoadMiKelasPreset}
              disabled={isLoadingMiPreset}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 px-3 py-1.5 rounded-xl shrink-0 cursor-pointer transition-colors shadow-xs disabled:opacity-60"
            >
              <School className="w-3.5 h-3.5" />
              <span>{isLoadingMiPreset ? "Memuat..." : "Muat Kelas MI (I–VI / Fase A–C)"}</span>
            </button>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-emerald-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/70 px-3 py-1.5 rounded-xl shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Tersinkron Otomatis</span>
            </span>
          </div>
        </div>

        <form
          onSubmit={handleAddKelas}
          className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Nama Kelas *
            </label>
            <input
              type="text"
              placeholder="Contoh: I A / IV A / VI B"
              value={namaKelas}
              onChange={(e) => setNamaKelas(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Tingkat / Fase
            </label>
            <input
              type="text"
              placeholder="Contoh: Kelas IV / Fase B"
              value={tingkat}
              onChange={(e) => setTingkat(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Wali Kelas
            </label>
            <input
              type="text"
              placeholder={config.Nama_Guru || "Nama Wali Kelas"}
              value={waliKelas}
              onChange={(e) => setWaliKelas(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Tahun Ajaran
            </label>
            <input
              type="text"
              placeholder="2026/2027"
              value={tahunAjaran}
              onChange={(e) => setTahunAjaran(e.target.value)}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Keterangan / Ruang
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Contoh: Ruang 01 / Unggulan"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none"
              />
              <button
                type="submit"
                className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold shrink-0 flex items-center space-x-1 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
          </div>
        </form>

        {/* Search bar */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kelas, tingkat, atau wali kelas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            Menampilkan {sortedKelasList.length} kelas
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3 text-center w-12">No</th>
                <th className="p-3">Nama Kelas</th>
                <th className="p-3">Tingkat / Fase</th>
                <th className="p-3">Wali Kelas</th>
                <th className="p-3 text-center">Tahun Ajaran</th>
                <th className="p-3 text-center">Siswa</th>
                <th className="p-3 text-center">Jadwal</th>
                <th className="p-3 text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {sortedKelasList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    {search.trim()
                      ? `Tidak ada kelas yang cocok dengan "${search}".`
                      : "Belum ada kelas terdaftar. Tambahkan kelas baru di formulir di atas."}
                  </td>
                </tr>
              ) : (
                sortedKelasList.map((k, idx) => {
                  const siswaCount = countSiswaInKelas(k.namaKelas);
                  const jadwalCount = countJadwalInKelas(k.namaKelas);
                  return (
                    <tr
                      key={k.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                    >
                      <td className="p-3 text-center font-semibold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="p-3">
                        <div className="font-extrabold text-teal-800 dark:text-amber-300">
                          {k.namaKelas}
                        </div>
                        {k.keterangan && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {k.keterangan}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">
                        {k.tingkat || "-"}
                      </td>
                      <td className="p-3 font-medium text-slate-700 dark:text-slate-200">
                        {k.waliKelas || "-"}
                      </td>
                      <td className="p-3 text-center font-mono font-semibold text-slate-600 dark:text-slate-300">
                        {k.tahunAjaran || "-"}
                      </td>
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums">
                          <Users className="w-3 h-3" />
                          <span>{siswaCount}</span>
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>{jadwalCount}</span>
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(k)}
                            className="p-1.5 text-teal-600 dark:text-amber-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Kelas"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteKelas(k)}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                            title="Hapus Kelas"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Kelas */}
      {editingKelas && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                <Pencil className="w-4 h-4 text-teal-600 dark:text-amber-400" />
                <span>Edit Master Kelas</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingKelas(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Nama Kelas *
                </label>
                <input
                  type="text"
                  value={editNamaKelas}
                  onChange={(e) => setEditNamaKelas(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 font-bold outline-none focus:ring-2 focus:ring-teal-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tingkat / Fase
                  </label>
                  <input
                    type="text"
                    value={editTingkat}
                    onChange={(e) => setEditTingkat(e.target.value)}
                    placeholder="Contoh: Kelas IV / Fase B"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    value={editTahunAjaran}
                    onChange={(e) => setEditTahunAjaran(e.target.value)}
                    placeholder="2026/2027"
                    className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Wali Kelas
                </label>
                <input
                  type="text"
                  value={editWaliKelas}
                  onChange={(e) => setEditWaliKelas(e.target.value)}
                  placeholder="Nama Wali Kelas"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                  Keterangan / Ruang
                </label>
                <input
                  type="text"
                  value={editKeterangan}
                  onChange={(e) => setEditKeterangan(e.target.value)}
                  placeholder="Contoh: Ruang 01"
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {editNamaKelas.trim() && editNamaKelas.trim() !== editingKelas.namaKelas && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-teal-50/80 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/70 text-[11px] text-teal-900 dark:text-teal-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cascadeRename}
                    onChange={(e) => setCascadeRename(e.target.checked)}
                    className="mt-0.5 accent-teal-600 rounded"
                  />
                  <span>
                    Sinkronkan otomatis perubahan nama kelas dari{" "}
                    <strong>{editingKelas.namaKelas}</strong> ke{" "}
                    <strong>{editNamaKelas.trim()}</strong> pada seluruh Data Siswa, Jadwal, Absensi, Penilaian, Agenda, dan Bimbingan Wali.
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingKelas(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingEdit ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
