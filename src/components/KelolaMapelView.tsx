import React, { useState } from "react";
import { BookOpen, Plus, Trash2, Pencil, X, Save, CheckCircle2 } from "lucide-react";
import { Mapel } from "../types";
import { saveDocument, deleteDocument, batchSaveDocuments, COLLECTIONS } from "../lib/firebase";
import { estimateStandardJpPerMinggu, MI_STANDARD_MAPEL_PRESET } from "../lib/kurikulumSync";
import { 
  notifySimpanSuccess, 
  notifySimpanError, 
  notifyEditSuccess, 
  notifyEditError, 
  notifyHapusSuccess, 
  notifyHapusError, 
  confirmDeleteAlert 
} from "../lib/swal";

interface KelolaMapelViewProps {
  mapelList: Mapel[];
}

export const KelolaMapelView: React.FC<KelolaMapelViewProps> = ({ mapelList }) => {
  const [namaMapel, setNamaMapel] = useState("");
  const [jpPerMinggu, setJpPerMinggu] = useState<string>("2");
  const [semester, setSemester] = useState("Ganjil");
  const [tahunAjaran, setTahunAjaran] = useState("2026/2027");
  const [isLoadingMiMapel, setIsLoadingMiMapel] = useState(false);

  // Edit Mapel State
  const [editingMapel, setEditingMapel] = useState<Mapel | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editJpPerMinggu, setEditJpPerMinggu] = useState<string>("2");
  const [editSemester, setEditSemester] = useState("Ganjil");
  const [editTahunAjaran, setEditTahunAjaran] = useState("2026/2027");

  const handleStartEdit = (m: Mapel) => {
    setEditingMapel(m);
    setEditNama(m.namaMapel);
    setEditJpPerMinggu(
      String(m.jpPerMinggu && m.jpPerMinggu > 0 ? m.jpPerMinggu : estimateStandardJpPerMinggu(m.namaMapel))
    );
    setEditSemester(m.semester);
    setEditTahunAjaran(m.tahunAjaran);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMapel) return;

    if (!editNama.trim() || !editTahunAjaran.trim()) {
      notifyEditError("Lengkapi Nama Mata Pelajaran dan Tahun Ajaran.");
      return;
    }

    const parsedJp = Math.max(1, Math.min(20, parseInt(editJpPerMinggu, 10) || 2));

    const updated: Mapel = {
      ...editingMapel,
      namaMapel: editNama.trim(),
      jpPerMinggu: parsedJp,
      semester: editSemester,
      tahunAjaran: editTahunAjaran.trim()
    };

    try {
      await saveDocument(COLLECTIONS.MAPEL, editingMapel.id, updated);
      setEditingMapel(null);
      notifyEditSuccess(`Mata pelajaran ${updated.namaMapel} (${parsedJp} JP/Minggu) berhasil diperbarui!`);
    } catch (err: any) {
      notifyEditError(err.message || "Gagal memperbarui mapel.");
    }
  };

  const handleAddMapel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaMapel.trim()) {
      notifySimpanError("Mohon isi Nama Mata Pelajaran.");
      return;
    }

    const parsedJp = Math.max(1, Math.min(20, parseInt(jpPerMinggu, 10) || 2));
    const id = Date.now().toString();
    const newMapel: Mapel = {
      id,
      namaMapel: namaMapel.trim(),
      jpPerMinggu: parsedJp,
      semester,
      tahunAjaran: tahunAjaran.trim()
    };

    try {
      await saveDocument(COLLECTIONS.MAPEL, id, newMapel);
      setNamaMapel("");
      setJpPerMinggu("2");
      notifySimpanSuccess(`Mata pelajaran ${newMapel.namaMapel} (${parsedJp} JP/Minggu) berhasil ditambahkan!`);
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal menyimpan data mapel.");
    }
  };

  const handleDeleteMapel = async (id: string, name: string) => {
    const isConfirmed = await confirmDeleteAlert("Hapus Mata Pelajaran?", `Apakah Anda yakin ingin menghapus mata pelajaran ${name}?`);
    if (isConfirmed) {
      try {
        await deleteDocument(COLLECTIONS.MAPEL, id);
        notifyHapusSuccess(`Mapel ${name} berhasil dihapus.`);
      } catch (err: any) {
        notifyHapusError(err.message || "Gagal menghapus mapel.");
      }
    }
  };

  const handleLoadMiMapelPreset = async () => {
    if (isLoadingMiMapel) return;
    const existingLower = new Set(
      mapelList.map((m) => (m.namaMapel || "").trim().toLowerCase())
    );
    const missingMapel = MI_STANDARD_MAPEL_PRESET.filter(
      (p) => !existingLower.has(p.namaMapel.toLowerCase())
    );

    if (missingMapel.length === 0) {
      notifySimpanSuccess("Semua mata pelajaran standar MI (KMA 450/2024) sudah terdaftar!");
      return;
    }

    setIsLoadingMiMapel(true);
    try {
      const now = Date.now();
      const newMapels: Mapel[] = missingMapel.map((p, idx) => ({
        id: `m_mi_${now}_${idx}`,
        namaMapel: p.namaMapel,
        jpPerMinggu: p.jpPerMinggu,
        semester,
        tahunAjaran: tahunAjaran.trim() || "2026/2027"
      }));
      await batchSaveDocuments(COLLECTIONS.MAPEL, newMapels);
      notifySimpanSuccess(
        `${newMapels.length} mata pelajaran standar MI (KMA 450/2024) beserta alokasi JP/Minggu berhasil dimuat!`
      );
    } catch (err: any) {
      notifySimpanError(err.message || "Gagal memuat mapel standar MI.");
    } finally {
      setIsLoadingMiMapel(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Kelola Mata Pelajaran (Madrasah Ibtidaiyah)
            </h2>
            <p className="text-xs text-slate-500">Tambah dan kelola mata pelajaran MI beserta alokasi JP/Minggu (standar KMA 450/2024, 35 menit/JP).</p>
          </div>
          <button
            type="button"
            onClick={handleLoadMiMapelPreset}
            disabled={isLoadingMiMapel}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-950 bg-amber-400 hover:bg-amber-300 px-3 py-1.5 rounded-xl shrink-0 self-start cursor-pointer transition-colors shadow-xs disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isLoadingMiMapel ? "Memuat..." : "Muat Mapel Standar MI (KMA 450)"}</span>
          </button>
        </div>

        <form
          onSubmit={handleAddMapel}
          className="bg-slate-50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-6 gap-3"
        >
          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Mata Pelajaran *</label>
            <input
              type="text"
              placeholder="Contoh: Akidah Akhlak / IPAS / Matematika"
              value={namaMapel}
              onChange={(e) => {
                const val = e.target.value;
                setNamaMapel(val);
                if (val.trim().length >= 3) {
                  setJpPerMinggu(String(estimateStandardJpPerMinggu(val)));
                }
              }}
              className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">JP / Minggu *</label>
            <select
              value={jpPerMinggu}
              onChange={(e) => setJpPerMinggu(e.target.value)}
              className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((jp) => (
                <option key={jp} value={String(jp)}>
                  {jp} JP/Minggu ({jp * 36} JP/Thn)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tahun Ajaran</label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="2026/2027"
                value={tahunAjaran}
                onChange={(e) => setTahunAjaran(e.target.value)}
                className="w-full px-3 py-2 text-xs border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                required
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold shrink-0 flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </div>
          </div>
        </form>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-left text-xs text-slate-700 dark:text-slate-200">
            <thead className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 uppercase font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3 text-center w-12">No</th>
                <th className="p-3">Mata Pelajaran</th>
                <th className="p-3 text-center">Alokasi JP</th>
                <th className="p-3 text-center">Semester</th>
                <th className="p-3 text-center">Tahun Ajaran</th>
                <th className="p-3 text-center w-20">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {mapelList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    Belum ada mata pelajaran terdaftar.
                  </td>
                </tr>
              ) : (
                mapelList.map((m, idx) => {
                  const jpVal = m.jpPerMinggu && m.jpPerMinggu > 0
                    ? m.jpPerMinggu
                    : estimateStandardJpPerMinggu(m.namaMapel);
                  return (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                    <td className="p-3 text-center font-semibold text-slate-500">{idx + 1}</td>
                    <td className="p-3 font-bold text-slate-800 dark:text-slate-100">{m.namaMapel}</td>
                    <td className="p-3 text-center">
                      <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                        {jpVal} JP/Minggu • {jpVal * 36} JP/Thn
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className="bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 px-2.5 py-1 rounded-md text-[11px] font-extrabold">
                        {m.semester}
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono font-semibold">{m.tahunAjaran}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button
                          onClick={() => handleStartEdit(m)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Mapel"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMapel(m.id, m.namaMapel)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Mapel"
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

      {/* Modal Edit Mapel */}
      {editingMapel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                <Pencil className="w-4 h-4 text-blue-600" />
                <span>Edit Mata Pelajaran</span>
              </h3>
              <button
                onClick={() => setEditingMapel(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nama Mata Pelajaran *</label>
                <input
                  type="text"
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 font-bold outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Alokasi Jam (JP / Minggu) *</label>
                <select
                  value={editJpPerMinggu}
                  onChange={(e) => setEditJpPerMinggu(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none cursor-pointer"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((jp) => (
                    <option key={jp} value={String(jp)}>
                      {jp} JP/Minggu ({jp * 36} JP/Tahun)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Semester *</label>
                <select
                  value={editSemester}
                  onChange={(e) => setEditSemester(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Tahun Ajaran *</label>
                <input
                  type="text"
                  value={editTahunAjaran}
                  onChange={(e) => setEditTahunAjaran(e.target.value)}
                  className="w-full px-3 py-2 text-xs border rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setEditingMapel(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
