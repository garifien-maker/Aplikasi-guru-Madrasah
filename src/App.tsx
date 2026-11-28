import React, { useState, useEffect, useRef } from "react";
import { 
  PieChart, 
  GraduationCap, 
  Sparkles, 
  Printer,
  Clock, 
  ClipboardCheck, 
  Star, 
  Calendar, 
  HeartHandshake, 
  Download, 
  FileCheck, 
  Wand2, 
  Bot, 
  Globe, 
  Settings,
  ChevronRight,
  X,
  SlidersHorizontal,
  FileQuestion,
  Compass,
  AlertTriangle,
  RefreshCw,
  Activity
} from "lucide-react";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { DashboardView } from "./components/DashboardView";
import { KelolaKelasView } from "./components/KelolaKelasView";
import { KelolaSiswaView } from "./components/KelolaSiswaView";
import { CetakKartuQRView } from "./components/CetakKartuQRView";
import { KelolaMapelView } from "./components/KelolaMapelView";
import { JadwalMengajarView } from "./components/JadwalMengajarView";
import { InputAbsensiView } from "./components/InputAbsensiView";
import { InputPenilaianView } from "./components/InputPenilaianView";
import { AgendaMengajarView } from "./components/AgendaMengajarView";
import { BimbinganWaliView } from "./components/BimbinganWaliView";
import { DownloadPerangkatAjarView } from "./components/DownloadPerangkatAjarView";
import { PerangkatAjarKBCView } from "./components/PerangkatAjarKBCView";
import { GeneratorPerangkatAjarAIView } from "./components/GeneratorPerangkatAjarAIView";
import { ModulAjarAIView } from "./components/ModulAjarAIView";
import { ModulKokurikulerAIView } from "./components/ModulKokurikulerAIView";
import { AsistenGuruAIView } from "./components/AsistenGuruAIView";
import { GeneratorLkpdAIView } from "./components/GeneratorLkpdAIView";
import { GeneratorSoalAIView } from "./components/GeneratorSoalAIView";
import { GeneratorAILainnyaView } from "./components/GeneratorAILainnyaView";
import { PusatLaporanView } from "./components/PusatLaporanView";
import { PengaturanView } from "./components/PengaturanView";
import { ResetDatabaseView } from "./components/ResetDatabaseView";
import { LoginView } from "./components/LoginView";

import { 
  subscribeCollection, 
  subscribePengaturan, 
  subscribeSyncStatus,
  subscribeFirestoreError,
  clearFirestoreError,
  runFirestoreDiagnostic,
  getFirebaseDebugInfo,
  FirestoreDiagnosticResult,
  FirestoreSyncError,
  SyncStatus,
  batchSaveDocuments, 
  savePengaturan,
  logOut,
  onAuthUserChanged,
  COLLECTIONS 
} from "./lib/firebase";

import { 
  Kelas,
  Siswa, 
  Mapel, 
  Jadwal, 
  LogAbsensi, 
  DataNilai, 
  JurnalAgenda, 
  SiswaBimbingan, 
  BimbinganWali, 
  Pengaturan 
} from "./types";

const DEFAULT_CONFIG: Pengaturan = {
  Nama_Guru: "Agus Arifien",
  NIP_Guru: "19850312 201001 1 008",
  Pemerintah: "KEMENTERIAN AGAMA REPUBLIK INDONESIA",
  Instansi_Kemenag: "KANTOR KEMENTERIAN AGAMA KABUPATEN",
  Nama_Sekolah: "MADRASAH IBTIDAIYAH NEGERI",
  Alamat_Sekolah: "Jalan Pendidikan No. 1",
  Nama_Kepsek: "Hamdani, S.Pd., M.Si.",
  NIP_Kepsek: "19780514 200212 1 003",
  Tempat_Tanda_Tangan: "Ciamis",
  Logo_Kiri: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU",
  Logo_Kanan: "https://lh3.googleusercontent.com/d/19TVwFRIp_t7sHTMntziM9SgZVoJAkhQU"
};

// Sub-Menu Categories Definitions for Complete Android Navigation
const AKADEMIK_ITEMS = [
  { id: "jadwal", label: "Jadwal Mengajar", icon: Clock, desc: "Kelola & cetak jadwal pelajaran" },
  { id: "absensi", label: "Input Absensi", icon: ClipboardCheck, desc: "Pencatatan kehadiran harian siswa" },
  { id: "penilaian", label: "Input Penilaian", icon: Star, desc: "Rekap & input nilai formatif/sumatif" },
  { id: "agenda", label: "Agenda Mengajar", icon: Calendar, desc: "Jurnal kegiatan belajar harian guru" },
  { id: "bimbingan", label: "Bimbingan Guru Wali", icon: HeartHandshake, desc: "Catatan bimbingan & konseling wali kelas" },
  { id: "downloadperangkat", label: "Download Perangkat Ajar", icon: Download, desc: "Download RPP/Modul Ajar terlengkap" },
];

const AI_TOOLS_ITEMS = [
  { id: "perangkat_kbc", label: "Perangkat Ajar KBC", icon: HeartHandshake, desc: "ACP, TP, ATP, Prota, Prosem, KKTP, Modul, LKPD & Rubrik KBC", badge: "KBC" },
  { id: "perangkat_ai", label: "Generator Perangkat Ajar AI", icon: FileCheck, desc: "Buat RPP & ATP otomatis dengan AI", badge: "AI Pro" },
  { id: "modulai", label: "Modul Ajar AI", icon: Wand2, desc: "Susun Modul Ajar Deep Learning Kurikulum Merdeka", badge: "Deep Learning" },
  { id: "kokurikuler_ai", label: "Modul Kokurikuler AI", icon: Compass, desc: "Perencanaan kokurikuler lintas mapel & dimensi profil", badge: "Kokurikuler" },
  { id: "asistenai", label: "Asisten Guru AI", icon: Bot, desc: "Tanya jawab & konsultasi materi mengajar", badge: "Chatbot" },
  { id: "lkpdai", label: "Generator LKPD AI", icon: Sparkles, desc: "Buat Lembar Kerja Peserta Didik interaktif", badge: "LKPD" },
  { id: "soalai", label: "Generator Soal AI", icon: FileQuestion, desc: "Naskah Soal Ujian, LJS, dan Kunci Jawaban Siap Cetak", badge: "Ujian" },
  { id: "ailainnya", label: "Generator AI Lainnya", icon: Globe, desc: "Generator Soal, Silabus, Rubrik Asesmen & Media", badge: "Multi-Tool" },
];

const LAPORAN_ITEMS = [
  { id: "laporan", label: "Pusat Laporan", icon: Printer, desc: "Cetak Rekap Absensi, Leger & Jurnal PDF" },
  { id: "pengaturan", label: "Pengaturan Profil & Kop", icon: Settings, desc: "Atur data guru, sekolah & kop dokumen" },
];

export default function App() {
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUid, setCurrentUid] = useState<string>("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeCategorySheet, setActiveCategorySheet] = useState<"akademik" | "ai" | "laporan" | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("edadmin_theme") === "dark";
  });
  const [isConnected, setIsConnected] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("syncing");
  const [firestoreError, setFirestoreError] = useState<FirestoreSyncError | null>(null);
  const [reconnectTick, setReconnectTick] = useState(0);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState<FirestoreDiagnosticResult | null>(null);
  const firebaseDebugInfo = getFirebaseDebugInfo();

  // Track which UIDs have already passed the server-verified initial seeding check
  const seedCheckedUidsRef = useRef<Set<string>>(new Set());

  // Subscribe to real-time Firestore sync status (Synced vs Syncing...) & errors
  useEffect(() => {
    const unsubStatus = subscribeSyncStatus((status) => {
      setSyncStatus(status);
    });
    const unsubError = subscribeFirestoreError((err) => {
      setFirestoreError(err);
    });
    return () => {
      unsubStatus();
      unsubError();
    };
  }, []);

  // Sync dark class on documentElement and body for Tailwind CSS theme switching
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      document.body.classList.add("dark");
      localStorage.setItem("edadmin_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("dark");
      localStorage.setItem("edadmin_theme", "light");
    }
  }, [isDarkMode]);

  // Firestore Data Collections
  const [kelasList, setKelasList] = useState<Kelas[]>([]);
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [jadwalList, setJadwalList] = useState<Jadwal[]>([]);
  const [absensiList, setAbsensiList] = useState<LogAbsensi[]>([]);
  const [nilaiList, setNilaiList] = useState<DataNilai[]>([]);
  const [agendaList, setAgendaList] = useState<JurnalAgenda[]>([]);
  const [siswaBimbinganList, setSiswaBimbinganList] = useState<SiswaBimbingan[]>([]);
  const [bimbinganList, setBimbinganList] = useState<BimbinganWali[]>([]);
  const [config, setConfig] = useState<Pengaturan>(DEFAULT_CONFIG);

  // Wait for Firebase Auth to restore the real Google session BEFORE attaching any Firestore listeners.
  // Includes a 6-second watchdog so an unreachable authDomain never traps the user on the splash screen.
  useEffect(() => {
    let authResolved = false;
    const authWatchdog = setTimeout(() => {
      if (!authResolved) {
        authResolved = true;
        setIsAuthReady(true);
      }
    }, 6000);

    const unsub = onAuthUserChanged((user) => {
      authResolved = true;
      clearTimeout(authWatchdog);
      if (user) {
        setCurrentUid(user.uid);
        setIsAuthenticated(true);
      } else {
        setCurrentUid("");
        setIsAuthenticated(false);
        setIsConnected(false);
      }
      setIsAuthReady(true);
    });

    return () => {
      clearTimeout(authWatchdog);
      unsub();
    };
  }, []);

  // Subscribe to Firebase real-time collections ONLY after Firebase Auth is ready and authenticated
  useEffect(() => {
    if (!isAuthReady || !isAuthenticated || !currentUid) return;

    let cancelled = false;
    let hasServerResponse = false;
    setIsConnected(false);
    setDiagnosticResult(null);

    // 10-second server-sync watchdog: if Firestore never delivers a real server snapshot
    // (e.g., Realtime DB created instead of Cloud Firestore, wrong DB ID, or blocked network),
    // automatically run a diagnostic probe so the exact root cause surfaces immediately.
    const syncWatchdog = setTimeout(() => {
      if (!cancelled && !hasServerResponse) {
        void runFirestoreDiagnostic(currentUid).then((res) => {
          if (!cancelled) {
            setDiagnosticResult(res);
          }
        });
      }
    }, 10000);

    const markServerResponded = () => {
      if (!hasServerResponse) {
        hasServerResponse = true;
        clearTimeout(syncWatchdog);
      }
    };

    // Pre-hydrate cached config for instant profile display while Firestore syncs
    try {
      const cachedCfg = localStorage.getItem(`edadmin_pengaturan_isolated_${currentUid}`);
      if (cachedCfg) {
        const parsed = JSON.parse(cachedCfg);
        if (parsed && typeof parsed === "object") {
          setConfig((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {}

    // Track server-confirmed snapshots to avoid premature/duplicate sample seeding
    const serverReady = {
      kelas: false,
      siswa: false,
      mapel: false,
      jadwal: false,
      pengaturan: false
    };
    const latestCounts = {
      kelas: 0,
      siswa: 0,
      mapel: 0,
      jadwal: 0
    };
    let latestServerConfig: Pengaturan | null = null;
    let pengaturanExistsOnServer = false;

    const maybeSeedInitialData = async () => {
      if (cancelled) return;
      if (
        !serverReady.kelas ||
        !serverReady.siswa ||
        !serverReady.mapel ||
        !serverReady.jadwal ||
        !serverReady.pengaturan
      ) {
        return;
      }

      if (seedCheckedUidsRef.current.has(currentUid)) {
        return;
      }
      seedCheckedUidsRef.current.add(currentUid);

      const clearedLocally =
        localStorage.getItem(`edadmin_database_cleared_${currentUid}`) === "true";
      const seededLocally =
        localStorage.getItem(`edadmin_seeded_${currentUid}`) === "true";

      if (
        clearedLocally ||
        seededLocally ||
        latestServerConfig?.isDatabaseCleared === true ||
        latestServerConfig?.hasSeededInitialData === true
      ) {
        return;
      }

      // If the user already has ANY data on the server, never overwrite or inject sample data
      const hasExistingAcademicData =
        latestCounts.kelas > 0 ||
        latestCounts.siswa > 0 ||
        latestCounts.mapel > 0 ||
        latestCounts.jadwal > 0;

      if (hasExistingAcademicData) {
        localStorage.setItem(`edadmin_seeded_${currentUid}`, "true");
        return;
      }

      let defaultName = DEFAULT_CONFIG.Nama_Guru;
      try {
        const userRaw = localStorage.getItem("edadmin_user");
        if (userRaw) {
          const userObj = JSON.parse(userRaw);
          if (userObj.name) defaultName = userObj.name;
        }
      } catch {}

      // Brand-new account with completely empty server database: seed initial Madrasah Ibtidaiyah (MI) Fase A, B, C records
      const sampleKelas: Kelas[] = [
        { id: "k1", namaKelas: "I A", tingkat: "Kelas I / Fase A", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase A" },
        { id: "k2", namaKelas: "II A", tingkat: "Kelas II / Fase A", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase A" },
        { id: "k3", namaKelas: "III A", tingkat: "Kelas III / Fase B", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase B" },
        { id: "k4", namaKelas: "IV A", tingkat: "Kelas IV / Fase B", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase B" },
        { id: "k5", namaKelas: "V A", tingkat: "Kelas V / Fase C", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase C" },
        { id: "k6", namaKelas: "VI A", tingkat: "Kelas VI / Fase C", waliKelas: defaultName, tahunAjaran: "2026/2027", keterangan: "MI Fase C" }
      ];

      const sampleSiswa: Siswa[] = [
        { id: "1001", nisn: "0152345678", nama: "Ahmad Fulan", kelas: "IV A" },
        { id: "1002", nisn: "0152345679", nama: "Siti Aminah", kelas: "IV A" },
        { id: "1003", nisn: "0142345680", nama: "Muhammad Rayyan", kelas: "V A" },
        { id: "1004", nisn: "0142345681", nama: "Aisyah Zahra", kelas: "V A" }
      ];

      const sampleMapel: Mapel[] = [
        { id: "m1", namaMapel: "Al-Qur'an Hadis", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m2", namaMapel: "Akidah Akhlak", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m3", namaMapel: "Fikih", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m4", namaMapel: "Sejarah Kebudayaan Islam (SKI)", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m5", namaMapel: "Bahasa Arab", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m6", namaMapel: "Pendidikan Pancasila", jpPerMinggu: 4, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m7", namaMapel: "Bahasa Indonesia", jpPerMinggu: 6, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m8", namaMapel: "Matematika", jpPerMinggu: 5, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m9", namaMapel: "IPAS", jpPerMinggu: 5, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m10", namaMapel: "PJOK", jpPerMinggu: 3, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m11", namaMapel: "Seni dan Budaya", jpPerMinggu: 3, semester: "Ganjil", tahunAjaran: "2026/2027" },
        { id: "m12", namaMapel: "Bahasa Inggris", jpPerMinggu: 2, semester: "Ganjil", tahunAjaran: "2026/2027" }
      ];

      const sampleJadwal: Jadwal[] = [
        { id: "j1", hari: "Senin", jam: "07:30 - 08:40", kelas: "IV A", mapel: "Akidah Akhlak" },
        { id: "j2", hari: "Selasa", jam: "08:40 - 09:50", kelas: "V A", mapel: "IPAS" }
      ];

      try {
        const tasks: Array<Promise<any>> = [
          batchSaveDocuments(COLLECTIONS.KELAS, sampleKelas, currentUid),
          batchSaveDocuments(COLLECTIONS.SISWA, sampleSiswa, currentUid),
          batchSaveDocuments(COLLECTIONS.MAPEL, sampleMapel, currentUid),
          batchSaveDocuments(COLLECTIONS.JADWAL, sampleJadwal, currentUid)
        ];

        if (!pengaturanExistsOnServer) {
          tasks.push(
            savePengaturan(
              {
                ...DEFAULT_CONFIG,
                Nama_Guru: defaultName,
                hasSeededInitialData: true
              },
              currentUid
            )
          );
        } else {
          tasks.push(
            savePengaturan(
              {
                ...(latestServerConfig || DEFAULT_CONFIG),
                hasSeededInitialData: true
              },
              currentUid
            )
          );
        }

        await Promise.all(tasks);
        localStorage.setItem(`edadmin_seeded_${currentUid}`, "true");
      } catch (err) {
        // Allow retry on next reconnect if initial seeding failed due to transient network/rules
        seedCheckedUidsRef.current.delete(currentUid);
        console.warn("Initial sample data seeding deferred:", err);
      }
    };

    const unsubs: Array<() => void> = [];

    unsubs.push(
      subscribeCollection<Kelas>(
        COLLECTIONS.KELAS,
        (data) => {
          if (cancelled) return;
          latestCounts.kelas = data.length;
          setKelasList(data);
          setIsConnected(true);
        },
        currentUid,
        (meta) => {
          if (!meta.fromCache) {
            markServerResponded();
            serverReady.kelas = true;
            void maybeSeedInitialData();
          }
        }
      )
    );

    unsubs.push(
      subscribeCollection<Siswa>(
        COLLECTIONS.SISWA,
        (data) => {
          if (cancelled) return;
          latestCounts.siswa = data.length;
          setSiswaList(data);
          setIsConnected(true);
        },
        currentUid,
        (meta) => {
          if (!meta.fromCache) {
            markServerResponded();
            serverReady.siswa = true;
            void maybeSeedInitialData();
          }
        }
      )
    );

    unsubs.push(
      subscribeCollection<Mapel>(
        COLLECTIONS.MAPEL,
        (data) => {
          if (cancelled) return;
          latestCounts.mapel = data.length;
          setMapelList(data);
          setIsConnected(true);
        },
        currentUid,
        (meta) => {
          if (!meta.fromCache) {
            markServerResponded();
            serverReady.mapel = true;
            void maybeSeedInitialData();
          }
        }
      )
    );

    unsubs.push(
      subscribeCollection<Jadwal>(
        COLLECTIONS.JADWAL,
        (data) => {
          if (cancelled) return;
          latestCounts.jadwal = data.length;
          setJadwalList(data);
        },
        currentUid,
        (meta) => {
          if (!meta.fromCache) {
            markServerResponded();
            serverReady.jadwal = true;
            void maybeSeedInitialData();
          }
        }
      )
    );

    unsubs.push(
      subscribeCollection<LogAbsensi>(
        COLLECTIONS.LOG_ABSENSI,
        (data) => {
          if (cancelled) return;
          setAbsensiList(data);
        },
        currentUid
      )
    );

    unsubs.push(
      subscribeCollection<DataNilai>(
        COLLECTIONS.DATA_NILAI,
        (data) => {
          if (cancelled) return;
          setNilaiList(data);
        },
        currentUid
      )
    );

    unsubs.push(
      subscribeCollection<JurnalAgenda>(
        COLLECTIONS.JURNAL_AGENDA,
        (data) => {
          if (cancelled) return;
          setAgendaList(data);
        },
        currentUid
      )
    );

    unsubs.push(
      subscribeCollection<SiswaBimbingan>(
        COLLECTIONS.SISWA_BIMBINGAN,
        (data) => {
          if (cancelled) return;
          setSiswaBimbinganList(data);
        },
        currentUid
      )
    );

    unsubs.push(
      subscribeCollection<BimbinganWali>(
        COLLECTIONS.BIMBINGAN_WALI,
        (data) => {
          if (cancelled) return;
          setBimbinganList(data);
        },
        currentUid
      )
    );

    unsubs.push(
      subscribePengaturan(
        (cfg) => {
          if (cancelled) return;
          if (cfg && Object.keys(cfg).length > 0) {
            latestServerConfig = cfg;
            setConfig((prev) => ({ ...prev, ...cfg }));
          }
        },
        currentUid,
        (meta) => {
          if (!meta.fromCache) {
            markServerResponded();
            serverReady.pengaturan = true;
            pengaturanExistsOnServer = Boolean(meta.exists);
            void maybeSeedInitialData();
          }
        }
      )
    );

    return () => {
      cancelled = true;
      clearTimeout(syncWatchdog);
      unsubs.forEach((unsub) => unsub());
    };
  }, [isAuthReady, isAuthenticated, currentUid, reconnectTick]);

  const handleSuccessReset = () => {
    if (currentUid) {
      localStorage.setItem(`edadmin_database_cleared_${currentUid}`, "true");
      localStorage.setItem(`edadmin_seeded_${currentUid}`, "true");
    }
    setConfig((prev) => ({ ...prev, isDatabaseCleared: true, hasSeededInitialData: true }));
    setKelasList([]);
    setSiswaList([]);
    setMapelList([]);
    setJadwalList([]);
    setAbsensiList([]);
    setNilaiList([]);
    setAgendaList([]);
    setSiswaBimbinganList([]);
    setBimbinganList([]);
  };

  const handleLogout = async () => {
    await logOut();
    setKelasList([]);
    setSiswaList([]);
    setMapelList([]);
    setJadwalList([]);
    setAbsensiList([]);
    setNilaiList([]);
    setAgendaList([]);
    setSiswaBimbinganList([]);
    setBimbinganList([]);
    setConfig(DEFAULT_CONFIG);
    setCurrentUid("");
    setIsConnected(false);
    setIsAuthenticated(false);
  };

  if (!isAuthReady) {
    return (
      <div className={`min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-amber-50/70 dark:from-[#041815] dark:via-[#07221d] dark:to-[#0c2921] text-slate-800 dark:text-slate-100 font-sans p-6 ${isDarkMode ? "dark" : ""}`}>
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-600 via-teal-700 to-emerald-800 text-amber-300 flex items-center justify-center shadow-lg ring-2 ring-amber-400/70">
            <GraduationCap className="w-8 h-8 text-amber-300" />
          </div>
          <div className="w-7 h-7 border-3 border-teal-600 dark:border-amber-400 border-t-transparent rounded-full animate-spin" />
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-slate-800 dark:text-white">
              Menghubungkan Sesi &amp; Database...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aplikasi Guru AI • Sinkronisasi Cloud Firestore
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginView
        onLoginSuccess={(user) => {
          setCurrentUid(user.uid);
          setIsAuthenticated(true);
          setIsAuthReady(true);
        }}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
      />
    );
  }

  return (
    <div className={`min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans transition-colors ${isDarkMode ? "dark" : ""}`}>
      {/* Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          activeTab={activeTab}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          isDarkMode={isDarkMode}
          onSetDarkMode={(isDark) => setIsDarkMode(isDark)}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          isConnected={isConnected}
          syncStatus={isConnected ? syncStatus : "syncing"}
          hasSyncError={Boolean(firestoreError)}
          config={config}
          onLogout={handleLogout}
        />

        {/* Firestore Sync / Rules Diagnostic Banner (only shown if Firestore rejects access or config mismatches) */}
        {firestoreError && (
          <div
            role="alert"
            className="bg-red-50 dark:bg-red-950/80 border-b border-red-200 dark:border-red-800 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-red-800 dark:text-red-200 shrink-0"
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1">
                <p className="font-medium leading-relaxed">{firestoreError.message}</p>
                <p className="text-[11px] font-mono text-red-700/80 dark:text-red-300/80">
                  Project: {firebaseDebugInfo.projectId} &bull; DB: {firebaseDebugInfo.databaseId}
                  {diagnosticResult && (
                    <>
                      {" "}
                      &bull; {diagnosticResult.ok
                        ? `Terhubung (${diagnosticResult.latencyMs} ms)`
                        : `Kode: ${diagnosticResult.errorCode || firestoreError.code} (${diagnosticResult.latencyMs} ms)`}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isTestingConnection}
                onClick={async () => {
                  setIsTestingConnection(true);
                  try {
                    const res = await runFirestoreDiagnostic(currentUid);
                    setDiagnosticResult(res);
                    if (res.ok) {
                      setReconnectTick((t) => t + 1);
                    }
                  } finally {
                    setIsTestingConnection(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-red-900/50 hover:bg-red-100 dark:hover:bg-red-900 text-red-700 dark:text-red-200 border border-red-300 dark:border-red-700 font-bold text-[11px] cursor-pointer transition-colors disabled:opacity-60"
              >
                <Activity className={`w-3 h-3 ${isTestingConnection ? "animate-pulse" : ""}`} />
                <span>{isTestingConnection ? "Menguji..." : "Tes Koneksi"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFirestoreError();
                  setDiagnosticResult(null);
                  setReconnectTick((t) => t + 1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Coba Sinkron Ulang</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFirestoreError();
                  setDiagnosticResult(null);
                }}
                className="p-1 rounded-lg text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 cursor-pointer"
                aria-label="Tutup peringatan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Sub-Header Navigation Bar for Complete Module Navigation */}
        {AKADEMIK_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button
              onClick={() => setActiveCategorySheet("akademik")}
              className="flex items-center space-x-1 pr-2 border-r border-slate-200 dark:border-slate-700 shrink-0 text-teal-700 dark:text-amber-300 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              title="Buka Laci Menu Akademik"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Akademik</span>
              <SlidersHorizontal className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>
            {AKADEMIK_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-xs ring-1 ring-amber-300/50"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {AI_TOOLS_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-amber-50/85 dark:bg-slate-900/95 backdrop-blur-md border-b border-amber-200/70 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button
              onClick={() => setActiveCategorySheet("ai")}
              className="flex items-center space-x-1 pr-2 border-r border-amber-300/70 dark:border-slate-700 shrink-0 text-amber-800 dark:text-amber-300 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              title="Buka Laci Menu AI Tools"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Tools</span>
              <SlidersHorizontal className="w-3 h-3 text-amber-600 dark:text-amber-400 ml-0.5" />
            </button>
            {AI_TOOLS_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 text-emerald-950 shadow-xs ring-1 ring-amber-500/50"
                      : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-100/70 dark:hover:bg-slate-700 border border-amber-200/60 dark:border-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {LAPORAN_ITEMS.some(item => item.id === activeTab) && (
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center space-x-2 overflow-x-auto custom-scrollbar shrink-0 select-none">
            <button
              onClick={() => setActiveCategorySheet("laporan")}
              className="flex items-center space-x-1 pr-2 border-r border-slate-200 dark:border-slate-700 shrink-0 text-teal-800 dark:text-amber-300 font-extrabold text-xs active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              title="Buka Laci Menu Laporan"
            >
              <Printer className="w-4 h-4" />
              <span>Laporan</span>
              <SlidersHorizontal className="w-3 h-3 text-slate-400 ml-0.5" />
            </button>
            {LAPORAN_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive
                      ? "bg-gradient-to-r from-teal-700 to-emerald-700 text-white shadow-xs ring-1 ring-amber-300/50"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-8 custom-scrollbar pb-24 lg:pb-8">
          {activeTab === "dashboard" && (
            <DashboardView
              siswaList={siswaList}
              mapelList={mapelList}
              absensiList={absensiList}
              nilaiList={nilaiList}
              jadwalList={jadwalList}
              kelasList={kelasList}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === "kelas" && (
            <KelolaKelasView
              kelasList={kelasList}
              siswaList={siswaList}
              jadwalList={jadwalList}
              absensiList={absensiList}
              nilaiList={nilaiList}
              agendaList={agendaList}
              siswaBimbinganList={siswaBimbinganList}
              bimbinganList={bimbinganList}
              config={config}
            />
          )}

          {activeTab === "siswa" && <KelolaSiswaView siswaList={siswaList} kelasList={kelasList} />}

          {activeTab === "kartu" && <CetakKartuQRView siswaList={siswaList} kelasList={kelasList} config={config} />}

          {activeTab === "mapel" && <KelolaMapelView mapelList={mapelList} />}

          {activeTab === "jadwal" && (
            <JadwalMengajarView
              jadwalList={jadwalList}
              mapelList={mapelList}
              siswaList={siswaList}
              kelasList={kelasList}
            />
          )}

          {activeTab === "absensi" && (
            <InputAbsensiView
              siswaList={siswaList}
              mapelList={mapelList}
              absensiList={absensiList}
              kelasList={kelasList}
              config={config}
            />
          )}

          {activeTab === "penilaian" && (
            <InputPenilaianView
              siswaList={siswaList}
              mapelList={mapelList}
              nilaiList={nilaiList}
              kelasList={kelasList}
              config={config}
            />
          )}

          {activeTab === "agenda" && (
            <AgendaMengajarView
              agendaList={agendaList}
              mapelList={mapelList}
              siswaList={siswaList}
              kelasList={kelasList}
              config={config}
            />
          )}

          {activeTab === "bimbingan" && (
            <BimbinganWaliView
              bimbinganList={bimbinganList}
              siswaBimbinganList={siswaBimbinganList}
              siswaList={siswaList}
              kelasList={kelasList}
              config={config}
            />
          )}

          {activeTab === "downloadperangkat" && <DownloadPerangkatAjarView />}

          {activeTab === "perangkat_kbc" && (
            <PerangkatAjarKBCView
              config={config}
              kelasList={kelasList}
              mapelList={mapelList}
              jadwalList={jadwalList}
              siswaList={siswaList}
            />
          )}

          {activeTab === "perangkat_ai" && (
            <GeneratorPerangkatAjarAIView
              config={config}
              kelasList={kelasList}
              mapelList={mapelList}
              jadwalList={jadwalList}
              siswaList={siswaList}
            />
          )}

          {activeTab === "modulai" && (
            <ModulAjarAIView
              config={config}
              kelasList={kelasList}
              mapelList={mapelList}
              siswaList={siswaList}
              jadwalList={jadwalList}
            />
          )}

          {activeTab === "kokurikuler_ai" && (
            <ModulKokurikulerAIView
              config={config}
              kelasList={kelasList}
              mapelList={mapelList}
            />
          )}

          {activeTab === "asistenai" && <AsistenGuruAIView config={config} />}

          {activeTab === "lkpdai" && <GeneratorLkpdAIView config={config} />}

          {activeTab === "soalai" && (
            <GeneratorSoalAIView
              config={config}
              kelasList={kelasList}
              mapelList={mapelList}
              siswaList={siswaList}
              jadwalList={jadwalList}
            />
          )}

          {activeTab === "ailainnya" && <GeneratorAILainnyaView />}

          {activeTab === "laporan" && (
            <PusatLaporanView
              siswaList={siswaList}
              mapelList={mapelList}
              absensiList={absensiList}
              nilaiList={nilaiList}
              agendaList={agendaList}
              bimbinganList={bimbinganList}
              kelasList={kelasList}
              config={config}
            />
          )}

          {activeTab === "pengaturan" && (
            <PengaturanView
              config={config}
              kelasList={kelasList}
              siswaList={siswaList}
              mapelList={mapelList}
              jadwalList={jadwalList}
              absensiList={absensiList}
              nilaiList={nilaiList}
              agendaList={agendaList}
              siswaBimbinganList={siswaBimbinganList}
              bimbinganList={bimbinganList}
              onNavigateToReset={() => setActiveTab("resetdb")}
            />
          )}

          {activeTab === "resetdb" && (
            <ResetDatabaseView onSuccessReset={handleSuccessReset} />
          )}

          {/* Creator Credit Footer */}
          <footer className="mt-12 mb-4 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 text-center select-none">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-4 py-2 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Aplikasi Guru AI</span>
              <span className="text-slate-300 dark:text-slate-600">&bull;</span>
              <span>Created by <strong className="text-teal-700 dark:text-amber-300 font-bold">Agus Arifien</strong></span>
              <span className="text-slate-300 dark:text-slate-600">&bull;</span>
              <a
                href="https://agusarifien.madrasahebat.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 dark:text-teal-300 hover:text-amber-600 dark:hover:text-amber-300 font-mono font-medium hover:underline"
              >
                agusarifien.madrasahebat.com
              </a>
            </div>
          </footer>
        </main>

        {/* Native Android Bottom Navigation Bar (4 Utama Menu: Dashboard, Akademik, AI Tools, Laporan) */}
        <nav
          className="fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-teal-200/80 dark:border-slate-800 z-30 px-2 py-1.5 pb-safe shadow-lg flex items-center justify-around transition-colors select-none"
          aria-label="Navigasi Bawah Android"
        >
          <button
            onClick={() => {
              setActiveCategorySheet(null);
              setActiveTab("dashboard");
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 cursor-pointer ${
              activeTab === "dashboard"
                ? "text-teal-700 dark:text-amber-300 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300"
            }`}
          >
            <PieChart className={`w-5 h-5 ${activeTab === "dashboard" ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Dashboard</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "akademik" ? null : "akademik");
              if (!AKADEMIK_ITEMS.some(i => i.id === activeTab)) {
                setActiveTab("absensi");
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 cursor-pointer ${
              AKADEMIK_ITEMS.some(i => i.id === activeTab)
                ? "text-teal-700 dark:text-amber-300 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300"
            }`}
          >
            <GraduationCap className={`w-5 h-5 ${AKADEMIK_ITEMS.some(i => i.id === activeTab) ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Akademik</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "ai" ? null : "ai");
              if (!AI_TOOLS_ITEMS.some(i => i.id === activeTab)) {
                setActiveTab("perangkat_ai");
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 cursor-pointer ${
              AI_TOOLS_ITEMS.some(i => i.id === activeTab)
                ? "text-amber-600 dark:text-amber-300 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300"
            }`}
          >
            <Sparkles className={`w-5 h-5 ${AI_TOOLS_ITEMS.some(i => i.id === activeTab) ? "scale-110 text-amber-500 dark:text-amber-300" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">AI Tools</span>
          </button>

          <button
            onClick={() => {
              setActiveCategorySheet(activeCategorySheet === "laporan" ? null : "laporan");
              if (!LAPORAN_ITEMS.some(i => i.id === activeTab)) {
                setActiveTab("laporan");
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-[56px] py-1 px-2 rounded-xl transition-all active:scale-90 cursor-pointer ${
              LAPORAN_ITEMS.some(i => i.id === activeTab)
                ? "text-teal-700 dark:text-amber-300 font-bold"
                : "text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-300"
            }`}
          >
            <Printer className={`w-5 h-5 ${LAPORAN_ITEMS.some(i => i.id === activeTab) ? "scale-110" : ""}`} />
            <span className="text-[11px] mt-0.5 tracking-tight truncate">Laporan</span>
          </button>
        </nav>

        {/* Android Native Bottom Sheet Chooser Modal */}
        {activeCategorySheet && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end select-none">
            {/* Dark Backdrop */}
            <div 
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
              onClick={() => setActiveCategorySheet(null)}
            />

            {/* Bottom Sheet Modal Container */}
            <div className="relative bg-white dark:bg-slate-900 rounded-t-3xl border-t border-slate-200 dark:border-slate-800 p-5 shadow-2xl z-10 max-h-[80vh] overflow-y-auto custom-scrollbar animate-in slide-in-from-bottom duration-200 pb-20">
              {/* Top Drag Handle Bar */}
              <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4" />

              {/* Sheet Header Title */}
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center space-x-2.5">
                  {activeCategorySheet === "akademik" && (
                    <div className="w-9 h-9 bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 rounded-xl flex items-center justify-center shrink-0">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                  )}
                  {activeCategorySheet === "ai" && (
                    <div className="w-9 h-9 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-xl flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                  )}
                  {activeCategorySheet === "laporan" && (
                    <div className="w-9 h-9 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-xl flex items-center justify-center shrink-0">
                      <Printer className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                      {activeCategorySheet === "akademik" && "Pilih Menu Akademik Lengkap"}
                      {activeCategorySheet === "ai" && "Pilih Tool AI Lengkap"}
                      {activeCategorySheet === "laporan" && "Pilih Laporan & Sistem"}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeCategorySheet === "akademik" && "Semua modul administrasi akademik guru"}
                      {activeCategorySheet === "ai" && "Seluruh generator & kecerdasan buatan AI Pro"}
                      {activeCategorySheet === "laporan" && "Rekapitulasi cetak PDF & pengaturan"}
                    </p>
                  </div>
                </div>

                <button 
                  onClick={() => setActiveCategorySheet(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-800 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Item List Options */}
              <div className="space-y-2.5">
                {activeCategorySheet === "akademik" && AKADEMIK_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setActiveCategorySheet(null);
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.99] cursor-pointer ${
                        isActive
                          ? "bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-100 font-bold"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive ? "bg-blue-600 text-white" : "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400"
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-xs sm:text-sm truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</div>
                        </div>
                      </div>
                      <ChevronRight className={`w-5 h-5 shrink-0 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                    </button>
                  );
                })}

                {activeCategorySheet === "ai" && AI_TOOLS_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setActiveCategorySheet(null);
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.99] cursor-pointer ${
                        isActive
                          ? "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 font-bold"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive ? "bg-amber-500 text-slate-950" : "bg-white dark:bg-slate-700 text-amber-500"
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-extrabold text-xs sm:text-sm truncate">{item.label}</span>
                            <span className="text-[9px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 font-extrabold border border-amber-400/30">
                              {item.badge}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</div>
                        </div>
                      </div>
                      <ChevronRight className={`w-5 h-5 shrink-0 ${isActive ? "text-amber-500" : "text-slate-400"}`} />
                    </button>
                  );
                })}

                {activeCategorySheet === "laporan" && LAPORAN_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setActiveCategorySheet(null);
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.99] cursor-pointer ${
                        isActive
                          ? "bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-600 text-slate-900 dark:text-white font-bold"
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive ? "bg-slate-800 text-white" : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-xs sm:text-sm truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</div>
                        </div>
                      </div>
                      <ChevronRight className={`w-5 h-5 shrink-0 ${isActive ? "text-slate-800 dark:text-white" : "text-slate-400"}`} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
