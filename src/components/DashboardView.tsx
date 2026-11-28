import React, { useState, useMemo } from "react";
import {
  Users,
  School,
  BookOpen,
  ClipboardCheck,
  Wand2,
  Calendar,
  TrendingUp,
  QrCode,
  GraduationCap,
  BookMarked,
  HeartHandshake,
  Bot,
  FileText,
  Settings,
  ArrowRight,
  Sparkles,
  LayoutGrid,
  BarChart3,
  LineChart as LineChartIcon
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell
} from "recharts";
import { Siswa, Mapel, LogAbsensi, DataNilai, Jadwal, Kelas } from "../types";
import { mergeKelasOptions } from "../lib/kelasSync";

interface DashboardViewProps {
  siswaList: Siswa[];
  mapelList: Mapel[];
  absensiList: LogAbsensi[];
  nilaiList: DataNilai[];
  jadwalList: Jadwal[];
  kelasList?: Kelas[];
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  siswaList,
  mapelList,
  absensiList,
  nilaiList,
  jadwalList,
  kelasList = [],
  onNavigate
}) => {
  // Stat calculations
  const totalSiswa = siswaList.length;
  const totalKelas = mergeKelasOptions(kelasList, siswaList).length;
  const totalMapel = mapelList.length;

  // Today's attendance percentage
  const todayStr = new Date().toISOString().split("T")[0];
  const todayAbsensi = absensiList.filter((a) => a.waktu === todayStr || a.tanggal === todayStr);
  let attendancePercentage = 0;
  if (todayAbsensi.length > 0) {
    const hadirCount = todayAbsensi.filter((a) => a.status === "Hadir").length;
    attendancePercentage = Math.round((hadirCount / todayAbsensi.length) * 100);
  }

  // Calculate 7-day attendance trend
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  const attendanceTrend = last7Days.map((date) => {
    const dayRecords = absensiList.filter((a) => a.waktu === date || a.tanggal === date);
    if (dayRecords.length === 0) return { date: date.slice(5), pct: 0 };
    const hadir = dayRecords.filter((a) => a.status === "Hadir").length;
    return {
      date: date.slice(5),
      pct: Math.round((hadir / dayRecords.length) * 100)
    };
  });

  const [gradeChartType, setGradeChartType] = useState<"bar" | "line">("bar");
  const [selectedGradeKelas, setSelectedGradeKelas] = useState<string>("all");

  // Available classes for grade chart filtering
  const availableGradeClasses = useMemo(
    () => mergeKelasOptions(kelasList, siswaList, nilaiList),
    [kelasList, siswaList, nilaiList]
  );

  // Calculate Average Grade per Mapel (supports class filter & captures subjects from mapelList + nilaiList)
  const subjectAverages = useMemo(() => {
    const filteredNilai =
      selectedGradeKelas === "all"
        ? nilaiList
        : nilaiList.filter((n) => n.kelas === selectedGradeKelas);

    const subjectNames = Array.from(
      new Set([
        ...mapelList.map((m) => m.namaMapel).filter(Boolean),
        ...filteredNilai.map((n) => n.mapel).filter(Boolean)
      ])
    );

    return subjectNames.map((name) => {
      const grades = filteredNilai
        .filter((n) => n.mapel === name && n.nilai !== "" && !Number.isNaN(Number(n.nilai)))
        .map((n) => Number(n.nilai));

      const shortName = name.length > 13 ? `${name.slice(0, 12)}…` : name;

      if (grades.length === 0) {
        return { name, shortName, avg: 0, count: 0, min: 0, max: 0 };
      }

      const sum = grades.reduce((acc, val) => acc + val, 0);
      const avg = Math.round((sum / grades.length) * 10) / 10;
      return {
        name,
        shortName,
        avg,
        count: grades.length,
        min: Math.min(...grades),
        max: Math.max(...grades)
      };
    });
  }, [mapelList, nilaiList, selectedGradeKelas]);

  const gradedSubjects = useMemo(
    () => subjectAverages.filter((s) => s.count > 0),
    [subjectAverages]
  );

  const overallGradeAvg = useMemo(() => {
    if (gradedSubjects.length === 0) return 0;
    const total = gradedSubjects.reduce((acc, s) => acc + s.avg, 0);
    return Math.round((total / gradedSubjects.length) * 10) / 10;
  }, [gradedSubjects]);

  const highestSubject = useMemo(() => {
    if (gradedSubjects.length === 0) return null;
    return gradedSubjects.reduce((best, curr) => (curr.avg > best.avg ? curr : best), gradedSubjects[0]);
  }, [gradedSubjects]);

  const totalGradeEntries = useMemo(
    () => subjectAverages.reduce((acc, s) => acc + s.count, 0),
    [subjectAverages]
  );

  // Full Menu Cards List matching all sidebar destinations
  const menuCards = [
    {
      id: "kelas",
      title: "Kelola Master Kelas",
      desc: "Atur daftar kelas/rombel, wali kelas & sinkronisasi otomatis ke seluruh modul.",
      icon: School,
      badge: "Master Kelas",
      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
    },
    {
      id: "siswa",
      title: "Kelola Master Siswa",
      desc: "Olah data seluruh siswa, NISN, import Excel, edit & hapus data.",
      icon: Users,
      badge: "Master Data",
      color: "bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
    },
    {
      id: "kartu",
      title: "Cetak Kartu & QR Code",
      desc: "Cetak kartu pelajar resmi dengan QR Code presensi terintegrasi.",
      icon: QrCode,
      badge: "Kartu Pelajar",
      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
    },
    {
      id: "mapel",
      title: "Kelola Mata Pelajaran",
      desc: "Atur daftar mapel, semester, dan alokasi jam mengajar harian.",
      icon: BookOpen,
      badge: "Kurikulum",
      color: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
    },
    {
      id: "jadwal",
      title: "Jadwal Mengajar",
      desc: "Kelola jadwal tatap muka kelas, jam pelajaran, dan ruang kelas.",
      icon: Calendar,
      badge: "Jadwal",
      color: "bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
    },
    {
      id: "absensi",
      title: "Scan & Input Absensi",
      desc: "Pencatatan presensi harian manual & scan QR Code kamera otomatis.",
      icon: ClipboardCheck,
      badge: "Presensi",
      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
    },
    {
      id: "penilaian",
      title: "Input Penilaian & Leger",
      desc: "Rekap nilai harian, UTS, UAS, kalkulasi otomatis & leger siswa.",
      icon: GraduationCap,
      badge: "Nilai & Rapor",
      color: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
    },
    {
      id: "agenda",
      title: "Agenda Mengajar Guru",
      desc: "Jurnal harian KBM, keterlaksanaan materi & catatan kehadiran.",
      icon: BookMarked,
      badge: "Jurnal KBM",
      color: "bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
    },
    {
      id: "bimbingan",
      title: "Bimbingan Guru Wali",
      desc: "Pencatatan konseling, apresiasi siswa & tindak lanjut orang tua.",
      icon: HeartHandshake,
      badge: "Guru Wali",
      color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
    },
    {
      id: "modulai",
      title: "Modul Ajar Deep Learning AI",
      desc: "Generator RPP Deep Learning Kurikulum Merdeka (hingga 5 pertemuan).",
      icon: Wand2,
      badge: "Fitur Unggulan AI",
      color: "bg-gradient-to-br from-amber-100 to-yellow-100 text-amber-800 dark:from-amber-950/80 dark:to-amber-900/50 dark:text-amber-300"
    },
    {
      id: "asistenai",
      title: "Asisten Chatbot Guru AI",
      desc: "Konsultan pedagogi AI, pembuat soal HOTS, & draf narasi rapor.",
      icon: Bot,
      badge: "Asisten AI",
      color: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
    },
    {
      id: "laporan",
      title: "Pusat Laporan PDF",
      desc: "Cetak rekapitulasi presensi, leger nilai & jurnal resmi ke PDF.",
      icon: FileText,
      badge: "Cetak Dokumen",
      color: "bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300"
    },
    {
      id: "pengaturan",
      title: "Pengaturan & Profil",
      desc: "Kelola profil guru, NIP, instansi sekolah, & gambar tanda tangan.",
      icon: Settings,
      badge: "Profil & Sekolah",
      color: "bg-slate-100 text-slate-700 dark:bg-slate-700/80 dark:text-slate-200"
    }
  ];

  return (
    <div className="space-y-5 sm:space-y-6 max-w-6xl mx-auto w-full select-none">
      {/* Overview Stat Cards */}
      <div className="dashboard-stats-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-4">
          <div className="w-12 h-12 bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 rounded-xl flex items-center justify-center shrink-0 border border-teal-200/70 dark:border-teal-800/70">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Siswa</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">{totalSiswa}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-4">
          <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 rounded-xl flex items-center justify-center shrink-0 border border-emerald-200/70 dark:border-emerald-800/70">
            <School className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Kelas</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">{totalKelas}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 rounded-xl flex items-center justify-center shrink-0 border border-amber-200/80 dark:border-amber-800/70">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mata Pelajaran</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">{totalMapel}</h3>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center space-x-4">
          <div className="w-12 h-12 bg-gradient-to-br from-amber-100 to-teal-50 dark:from-amber-950/70 dark:to-teal-950/70 text-amber-700 dark:text-amber-300 rounded-xl flex items-center justify-center shrink-0 border border-amber-300/70 dark:border-amber-700/60">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hadir Hari Ini</p>
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">{attendancePercentage}%</h3>
          </div>
        </div>
      </div>

      {/* Quick Action Banner - Kemenag Toska & Kuning Keemasan */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0c6b5e] via-[#0f766e] to-[#065f46] rounded-3xl text-white shadow-lg border border-amber-400/55">
        <div className="h-1 w-full kemenag-gold-trim" />
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-amber-300/10 blur-2xl pointer-events-none" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-300">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Deep Learning AI Pro</span>
              <span aria-hidden="true" className="text-teal-300/60">·</span>
              <span className="text-teal-100/90 font-medium">Kurikulum Merdeka</span>
            </div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-extrabold leading-snug text-balance text-white">
              Buat Modul Ajar Deep Learning Otomatis
            </h2>
            <p className="text-xs sm:text-sm text-teal-50/90 leading-relaxed">
              Susun modul pembelajaran lengkap dengan skenario kegiatan per pertemuan (hingga 5 pertemuan), tabel diagnostik, rubrik asesmen, dan LKPD interaktif siap cetak.
            </p>
          </div>
          <button
            onClick={() => onNavigate("modulai")}
            className="w-full lg:w-auto bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:brightness-105 text-emerald-950 px-6 py-3 rounded-2xl text-xs sm:text-sm font-extrabold shadow-md ring-1 ring-amber-200/70 transition-all duration-150 active:scale-95 flex items-center justify-center space-x-2 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>Buka Modul Ajar AI</span>
          </button>
        </div>
      </div>

      {/* ALL SIDEBAR MENUS IN DASHBOARD GRID */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <LayoutGrid className="w-5 h-5 text-teal-700 dark:text-amber-400" />
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white tracking-tight">
              Akses Cepat Modul &amp; Menu Administrasi Guru
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">12 Menu</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {menuCards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className="group bg-white dark:bg-slate-800 hover:bg-teal-50/40 dark:hover:bg-slate-700/70 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 hover:border-amber-400/80 dark:hover:border-amber-400/50 transition-all duration-150 cursor-pointer flex flex-col justify-between space-y-3.5 active:scale-[0.99]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-amber-300 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center text-xs font-bold text-teal-700 dark:text-amber-300 group-hover:translate-x-1 transition-transform pt-1">
                  <span>Buka Fitur</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Visual Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Attendance Trend Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">Tren Kehadiran (7 Hari Terakhir)</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Persentase kehadiran siswa harian</p>
            </div>
            <TrendingUp className="w-5 h-5 text-teal-600 dark:text-teal-400" />
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-6 pb-2 px-1 border-b border-slate-200 dark:border-slate-700">
            {attendanceTrend.map((item, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 group-hover:text-amber-600 dark:group-hover:text-amber-300 tabular-nums">
                  {item.pct}%
                </span>
                <div className="w-full bg-slate-100 dark:bg-slate-700/60 rounded-t-lg h-28 flex items-end overflow-hidden p-1">
                  <div
                    className="w-full bg-gradient-to-t from-teal-600 to-emerald-400 rounded-t-md transition-all duration-300 group-hover:from-amber-500 group-hover:to-amber-300"
                    style={{ height: `${Math.max(item.pct, 5)}%` }}
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 truncate max-w-full tabular-nums">
                  {item.date}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Subject Average Chart (Recharts Bar / Line Chart) */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Rata-rata Nilai per Mata Pelajaran
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Visualisasi capaian nilai akademik siswa (garis acuan KKM 75)
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {availableGradeClasses.length > 0 && (
                <select
                  aria-label="Filter kelas grafik nilai"
                  value={selectedGradeKelas}
                  onChange={(e) => setSelectedGradeKelas(e.target.value)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
                >
                  <option value="all">Semua Kelas</option>
                  {availableGradeClasses.map((kls) => (
                    <option key={kls} value={kls}>
                      Kelas {kls}
                    </option>
                  ))}
                </select>
              )}

              {/* Segmented Toggle: Batang vs Garis */}
              <div
                className="flex items-center bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700"
                role="group"
                aria-label="Pilih tipe grafik nilai"
              >
                <button
                  type="button"
                  onClick={() => setGradeChartType("bar")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    gradeChartType === "bar"
                      ? "bg-white dark:bg-teal-700 text-teal-800 dark:text-amber-200 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                  aria-pressed={gradeChartType === "bar"}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Batang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGradeChartType("line")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    gradeChartType === "line"
                      ? "bg-white dark:bg-teal-700 text-teal-800 dark:text-amber-200 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                  aria-pressed={gradeChartType === "line"}
                >
                  <LineChartIcon className="w-3.5 h-3.5" />
                  <span>Garis</span>
                </button>
              </div>
            </div>
          </div>

          {subjectAverages.length === 0 ? (
            <div className="h-[230px] flex flex-col items-center justify-center text-center px-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-700 space-y-2.5">
              <BookOpen className="w-7 h-7 text-teal-600/70 dark:text-teal-400/70" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Belum ada data mata pelajaran atau nilai
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tambahkan nilai siswa untuk melihat grafik perbandingan rata-rata per mata pelajaran.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("penilaian")}
                className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Input Nilai Sekarang
              </button>
            </div>
          ) : (
            <div className="h-[235px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {gradeChartType === "bar" ? (
                  <BarChart
                    data={subjectAverages}
                    margin={{ top: 12, right: 12, left: -18, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="kemenagTealBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#0f766e" stopOpacity={0.95} />
                      </linearGradient>
                      <linearGradient id="kemenagGoldBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fcd34d" stopOpacity={1} />
                        <stop offset="100%" stopColor="#d99b06" stopOpacity={0.95} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(125, 169, 157, 0.28)"
                    />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#4c756b", fontWeight: 600 }}
                      axisLine={{ stroke: "rgba(125, 169, 157, 0.4)" }}
                      tickLine={false}
                      interval={0}
                      angle={subjectAverages.length > 5 ? -18 : 0}
                      textAnchor={subjectAverages.length > 5 ? "end" : "middle"}
                      height={subjectAverages.length > 5 ? 42 : 28}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tick={{ fontSize: 11, fill: "#4c756b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      y={75}
                      stroke="#d99b06"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(20, 184, 166, 0.08)" }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const d = payload[0].payload as (typeof subjectAverages)[number];
                        return (
                          <div className="bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-700 rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-1">
                            <p className="font-extrabold text-slate-900 dark:text-white">{d.name}</p>
                            <p className="font-bold text-teal-700 dark:text-amber-300 tabular-nums">
                              Rata-rata: {d.avg} / 100
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {d.count > 0
                                ? `${d.count} entri nilai · Rentang ${d.min}–${d.max}`
                                : "Belum ada nilai yang diinput"}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="avg"
                      name="Rata-rata Nilai"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={42}
                    >
                      {subjectAverages.map((entry, index) => {
                        const isTop =
                          highestSubject !== null &&
                          entry.name === highestSubject.name &&
                          entry.count > 0;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.count === 0
                                ? "rgba(125, 169, 157, 0.25)"
                                : isTop
                                ? "url(#kemenagGoldBar)"
                                : "url(#kemenagTealBar)"
                            }
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                ) : (
                  <LineChart
                    data={subjectAverages}
                    margin={{ top: 12, right: 16, left: -18, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="rgba(125, 169, 157, 0.28)"
                    />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: "#4c756b", fontWeight: 600 }}
                      axisLine={{ stroke: "rgba(125, 169, 157, 0.4)" }}
                      tickLine={false}
                      interval={0}
                      angle={subjectAverages.length > 5 ? -18 : 0}
                      textAnchor={subjectAverages.length > 5 ? "end" : "middle"}
                      height={subjectAverages.length > 5 ? 42 : 28}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tick={{ fontSize: 11, fill: "#4c756b" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      y={75}
                      stroke="#d99b06"
                      strokeDasharray="4 4"
                      strokeWidth={1.5}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const d = payload[0].payload as (typeof subjectAverages)[number];
                        return (
                          <div className="bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-700 rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-1">
                            <p className="font-extrabold text-slate-900 dark:text-white">{d.name}</p>
                            <p className="font-bold text-teal-700 dark:text-amber-300 tabular-nums">
                              Rata-rata: {d.avg} / 100
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {d.count > 0
                                ? `${d.count} entri nilai · Rentang ${d.min}–${d.max}`
                                : "Belum ada nilai yang diinput"}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avg"
                      name="Rata-rata Nilai"
                      stroke="#0d9488"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "#f5b82e", stroke: "#065f46", strokeWidth: 2 }}
                      activeDot={{ r: 7, fill: "#f5b82e", stroke: "#0f766e", strokeWidth: 2 }}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          )}

          {/* Ringkasan Statistik Ringkas */}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <span>
                Rata-rata Umum:{" "}
                <strong className="text-slate-800 dark:text-white">{overallGradeAvg}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Tertinggi:{" "}
                <strong className="text-teal-700 dark:text-amber-300">
                  {highestSubject ? `${highestSubject.name} (${highestSubject.avg})` : "-"}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>{totalGradeEntries} nilai tercatat</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("penilaian")}
              className="font-bold text-teal-700 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap"
            >
              Kelola Nilai &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Teaching Schedule Preview */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/80">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-teal-700 dark:text-amber-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-sm">Jadwal Mengajar Terdaftar</h3>
          </div>
          <button
            onClick={() => onNavigate("jadwal")}
            className="text-xs font-bold text-teal-700 dark:text-amber-300 hover:underline cursor-pointer whitespace-nowrap"
          >
            Lihat Semua &rarr;
          </button>
        </div>

        {jadwalList.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">Belum ada jadwal mengajar yang ditambahkan.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {jadwalList.slice(0, 3).map((j) => (
              <div
                key={j.id}
                className="p-3.5 bg-slate-50 dark:bg-slate-900/70 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-amber-400/60 transition-colors space-y-1"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-amber-300">
                  <span>{j.hari}</span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {j.jam}
                  </span>
                </div>
                <p className="font-extrabold text-sm text-slate-900 dark:text-white truncate">{j.mapel}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Kelas {j.kelas}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
