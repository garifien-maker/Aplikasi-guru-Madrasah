import React from "react";
import { 
  PieChart, 
  Users, 
  IdCard, 
  BookOpen, 
  Clock, 
  ClipboardCheck, 
  Star, 
  Calendar, 
  HeartHandshake, 
  Wand2, 
  Bot, 
  Sparkles,
  Printer, 
  Settings, 
  GraduationCap,
  Trash2,
  X,
  FileCheck,
  Download,
  Globe,
  FileQuestion,
  Compass,
  School
} from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen
}) => {
  const navItems = [
    {
      group: "MENU UTAMA",
      items: [
        { id: "dashboard", label: "Dashboard", icon: PieChart },
        { id: "kelas", label: "Kelola Kelas", icon: School },
        { id: "siswa", label: "Kelola Siswa", icon: Users },
        { id: "kartu", label: "Cetak Kartu QR", icon: IdCard },
        { id: "mapel", label: "Kelola Mapel", icon: BookOpen },
      ]
    },
    {
      group: "AKADEMIK",
      items: [
        { id: "jadwal", label: "Jadwal Mengajar", icon: Clock },
        { id: "absensi", label: "Input Absensi", icon: ClipboardCheck },
        { id: "penilaian", label: "Input Penilaian", icon: Star },
        { id: "agenda", label: "Agenda Mengajar", icon: Calendar },
        { id: "bimbingan", label: "Bimbingan Guru Wali", icon: HeartHandshake },
        { id: "downloadperangkat", label: "Download Perangkat Ajar", icon: Download },
      ]
    },
    {
      group: "KECERDASAN BUATAN (AI)",
      items: [
        { id: "perangkat_kbc", label: "Perangkat Ajar KBC", icon: HeartHandshake, highlight: true },
        { id: "perangkat_ai", label: "Generator Perangkat Ajar AI", icon: FileCheck, highlight: true },
        { id: "modulai", label: "Modul Ajar AI", icon: Wand2, highlight: true },
        { id: "kokurikuler_ai", label: "Modul Kokurikuler AI", icon: Compass, highlight: true },
        { id: "asistenai", label: "Asisten Guru AI", icon: Bot, highlight: true },
        { id: "lkpdai", label: "Generator LKPD AI", icon: Sparkles, highlight: true },
        { id: "soalai", label: "Generator Soal AI", icon: FileQuestion, highlight: true },
        { id: "ailainnya", label: "Generator AI Lainnya", icon: Globe, highlight: true },
      ]
    },
    {
      group: "SISTEM & OUTPUT",
      items: [
        { id: "laporan", label: "Pusat Laporan", icon: Printer },
        { id: "pengaturan", label: "Pengaturan", icon: Settings },
        { id: "resetdb", label: "Hapus Isi Database", icon: Trash2, dangerous: true },
      ]
    }
  ];

  return (
    <>
      {/* Drawer backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-emerald-950/65 z-40 backdrop-blur-xs transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar drawer navigation (Laci Samping) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-gradient-to-b from-[#0a4a42] via-[#083832] to-[#05231f] text-teal-50 flex flex-col shadow-2xl border-r border-amber-400/30 transition-transform duration-300 rounded-r-2xl overflow-hidden ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Garis atas kuning keemasan */}
        <div className="h-[3px] w-full kemenag-gold-trim shrink-0" />

        {/* Logo Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-teal-800/80 shrink-0 bg-teal-950/30">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 rounded-xl flex items-center justify-center text-emerald-950 font-black shadow-md ring-1 ring-amber-200/60">
              <GraduationCap className="w-5 h-5 text-emerald-950" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block leading-none">
                Aplikasi Guru AI
              </span>
              <span className="text-[11px] text-amber-300/90 font-medium block mt-1">
                Administrasi Guru Terpadu
              </span>
            </div>
          </div>

          <button
            className="text-teal-200/80 hover:text-amber-300 p-2 rounded-xl hover:bg-teal-900/70 min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            onClick={() => setIsOpen(false)}
            aria-label="Tutup Sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 custom-scrollbar pb-safe">
          {navItems.map((group, idx) => (
            <div key={idx} className="space-y-1">
              <p className="px-3 text-[10px] font-bold text-amber-300/90 uppercase tracking-wider mb-2">
                {group.group}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isDangerous = Boolean((item as any).dangerous);
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 active:scale-[0.98] min-h-[44px] cursor-pointer ${
                      isActive
                        ? isDangerous
                          ? "bg-red-600 text-white shadow-md font-bold"
                          : item.highlight
                          ? "bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 text-emerald-950 shadow-md ring-1 ring-amber-200/70 font-extrabold"
                          : "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-md ring-1 ring-amber-300/45 font-bold"
                        : isDangerous
                        ? "text-red-300 hover:bg-red-950/60 hover:text-red-200"
                        : item.highlight
                        ? "text-amber-200/95 hover:bg-teal-900/65 hover:text-amber-100"
                        : "text-teal-100/90 hover:bg-teal-900/65 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? isDangerous
                            ? "text-white"
                            : item.highlight
                            ? "text-emerald-950"
                            : "text-amber-200"
                          : isDangerous
                          ? "text-red-400"
                          : item.highlight
                          ? "text-amber-300"
                          : "text-teal-300/80"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.highlight && (
                      <span
                        className={`ml-auto text-[10px] font-bold tracking-wide shrink-0 ${
                          isActive ? "text-emerald-950/80" : "text-amber-300/85"
                        }`}
                      >
                        AI
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer info & Creator Credit */}
        <div className="p-4 border-t border-amber-400/20 text-center text-[11px] text-teal-200/80 bg-[#041c18]/80 space-y-1">
          <p className="font-semibold text-white">Aplikasi Guru AI</p>
          <p className="text-[11px] text-teal-200/75 font-medium">
            Created by <span className="font-bold text-amber-300">Agus Arifien</span>
          </p>
          <a
            href="https://agusarifien.madrasahebat.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-[11px] text-teal-300 hover:text-amber-300 hover:underline transition-colors font-mono font-medium"
          >
            agusarifien.madrasahebat.com
          </a>
        </div>
      </aside>
    </>
  );
};
