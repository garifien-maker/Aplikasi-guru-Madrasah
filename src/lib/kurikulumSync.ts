import { Jadwal, Kelas, Mapel, Siswa } from "../types";
import { mergeKelasOptions } from "./kelasSync";

export interface KelasFaseOption {
  /** Formatted label sent to AI & shown in dropdown, e.g. "Fase B / Kelas IV A" */
  value: string;
  /** Raw class name from Kelola Kelas, e.g. "IV A" */
  kelasName: string;
  /** Detected Kurikulum Merdeka / KBC Fase, e.g. "Fase B" */
  fase: string;
  /** Effective weeks per academic year (32 for final grade VI, 36 for grades I-V) */
  mingguEfektif: number;
  /** Optional academic year from master Kelas */
  tahunAjaran?: string;
}

/** Standard Madrasah Ibtidaiyah (MI) classes across Fase A, B, and C */
export const MI_STANDARD_KELAS_PRESET: Array<{
  namaKelas: string;
  tingkat: string;
  keterangan: string;
}> = [
  { namaKelas: "I A", tingkat: "Kelas I / Fase A", keterangan: "MI Fase A" },
  { namaKelas: "II A", tingkat: "Kelas II / Fase A", keterangan: "MI Fase A" },
  { namaKelas: "III A", tingkat: "Kelas III / Fase B", keterangan: "MI Fase B" },
  { namaKelas: "IV A", tingkat: "Kelas IV / Fase B", keterangan: "MI Fase B" },
  { namaKelas: "V A", tingkat: "Kelas V / Fase C", keterangan: "MI Fase C" },
  { namaKelas: "VI A", tingkat: "Kelas VI / Fase C", keterangan: "MI Fase C" }
];

/** Standard Madrasah Ibtidaiyah (MI) subjects & JP/Minggu per Kemenag KMA 450 Tahun 2024 */
export const MI_STANDARD_MAPEL_PRESET: Array<{
  namaMapel: string;
  jpPerMinggu: number;
}> = [
  { namaMapel: "Al-Qur'an Hadis", jpPerMinggu: 2 },
  { namaMapel: "Akidah Akhlak", jpPerMinggu: 2 },
  { namaMapel: "Fikih", jpPerMinggu: 2 },
  { namaMapel: "Sejarah Kebudayaan Islam (SKI)", jpPerMinggu: 2 },
  { namaMapel: "Bahasa Arab", jpPerMinggu: 2 },
  { namaMapel: "Pendidikan Pancasila", jpPerMinggu: 4 },
  { namaMapel: "Bahasa Indonesia", jpPerMinggu: 6 },
  { namaMapel: "Matematika", jpPerMinggu: 5 },
  { namaMapel: "IPAS", jpPerMinggu: 5 },
  { namaMapel: "PJOK", jpPerMinggu: 3 },
  { namaMapel: "Seni dan Budaya", jpPerMinggu: 3 },
  { namaMapel: "Bahasa Inggris", jpPerMinggu: 2 },
  { namaMapel: "Muatan Lokal (Bahasa Daerah)", jpPerMinggu: 2 }
];

/** Default MI Fase A, B, C dropdown options when Kelola Kelas is still empty */
export const MI_FASE_KELAS_FALLBACK_OPTIONS: KelasFaseOption[] = [
  { value: "Fase A / Kelas I", kelasName: "I", fase: "Fase A", mingguEfektif: 36 },
  { value: "Fase A / Kelas II", kelasName: "II", fase: "Fase A", mingguEfektif: 36 },
  { value: "Fase B / Kelas III", kelasName: "III", fase: "Fase B", mingguEfektif: 36 },
  { value: "Fase B / Kelas IV", kelasName: "IV", fase: "Fase B", mingguEfektif: 36 },
  { value: "Fase C / Kelas V", kelasName: "V", fase: "Fase C", mingguEfektif: 36 },
  { value: "Fase C / Kelas VI", kelasName: "VI", fase: "Fase C", mingguEfektif: 32 }
];

/**
 * Extracts numeric grade level (1..12) from class name or tingkat string
 * (handles Roman numerals I-XII and Arabic numerals 1-12).
 */
export function detectGradeNumber(kelasName: string, tingkat?: string): number | null {
  const combined = `${tingkat || ""} ${kelasName || ""}`.toUpperCase();

  // Check Roman numerals longest-first to avoid matching "I" inside "VII" or "XII"
  const romanPatterns: Array<[RegExp, number]> = [
    [/\bXII\b/, 12],
    [/\bXI\b/, 11],
    [/\bIX\b/, 9],
    [/\bVIII\b/, 8],
    [/\bVII\b/, 7],
    [/\bVI\b/, 6],
    [/\bIV\b/, 4],
    [/\bIII\b/, 3],
    [/\bII\b/, 2],
    [/\bX\b/, 10],
    [/\bV\b/, 5],
    [/\bI\b/, 1]
  ];

  for (const [regex, grade] of romanPatterns) {
    if (regex.test(combined)) return grade;
  }

  // Check Arabic numerals 12 down to 1
  const numMatch = combined.match(/\b(1[0-2]|[1-9])(?:\b|[A-Z])/);
  if (numMatch) {
    const parsed = parseInt(numMatch[1], 10);
    if (parsed >= 1 && parsed <= 12) return parsed;
  }

  return null;
}

export function detectFaseFromGrade(grade: number | null): string {
  if (!grade) return "Fase B";
  if (grade <= 2) return "Fase A";
  if (grade <= 4) return "Fase B";
  if (grade <= 6) return "Fase C";
  if (grade <= 9) return "Fase D";
  if (grade === 10) return "Fase E";
  return "Fase F";
}

export function detectFaseLongLabelFromGrade(grade: number | null): string {
  if (!grade) return "Fase B (Kelas 3-4)";
  if (grade <= 2) return "Fase A (Kelas 1-2)";
  if (grade <= 4) return "Fase B (Kelas 3-4)";
  return "Fase C (Kelas 5-6)";
}

export function getMenitPerJpFromLevel(levelOrKelas: string, tingkat?: string): number {
  const grade = detectGradeNumber(levelOrKelas, tingkat);
  if (grade && grade > 9) return 45;
  if (grade && grade > 6) return 40;
  // Standar Madrasah Ibtidaiyah (MI) KMA 450/2024: 1 JP = 35 menit
  return 35;
}

export function getMingguEfektifFromLevel(levelOrKelas: string, tingkat?: string): number {
  const grade = detectGradeNumber(levelOrKelas, tingkat);
  // Tingkat akhir (Kelas VI MI, IX, XII) umumnya 32 minggu efektif/tahun; lainnya 36 minggu efektif/tahun
  if (grade === 6 || grade === 9 || grade === 12) {
    return 32;
  }
  return 36;
}

export function formatKelasToFaseLabel(kelasName: string, tingkat?: string): string {
  const cleaned = (kelasName || "").trim();
  if (!cleaned) return "Fase B / Kelas IV";

  // If already contains "Fase ...", keep as-is
  if (/^fase\s+[a-f]/i.test(cleaned)) {
    return cleaned;
  }

  const grade = detectGradeNumber(cleaned, tingkat);
  const fase = detectFaseFromGrade(grade);
  const displayKelas = /^kelas\s+/i.test(cleaned) ? cleaned : `Kelas ${cleaned}`;
  return `${fase} / ${displayKelas}`;
}

/**
 * Builds deduplicated Fase / Kelas dropdown options synchronized from Kelola Kelas
 * (plus any legacy classes referenced in Siswa or Jadwal).
 * Falls back to MI Fase A, B, C options when no class is registered yet.
 */
export function buildKelasFaseOptions(
  kelasList: Kelas[] = [],
  siswaList: Siswa[] = [],
  jadwalList: Jadwal[] = []
): KelasFaseOption[] {
  const kelasByLower = new Map<string, Kelas>();
  kelasList.forEach((k) => {
    const key = (k.namaKelas || "").trim().toLowerCase();
    if (key && !kelasByLower.has(key)) {
      kelasByLower.set(key, k);
    }
  });

  const allClassNames = mergeKelasOptions(kelasList, siswaList, jadwalList);
  if (allClassNames.length === 0) {
    return MI_FASE_KELAS_FALLBACK_OPTIONS;
  }

  return allClassNames.map((name) => {
    const master = kelasByLower.get(name.toLowerCase());
    const grade = detectGradeNumber(name, master?.tingkat);
    const fase = detectFaseFromGrade(grade);
    const mingguEfektif = grade === 6 || grade === 9 || grade === 12 ? 32 : 36;
    return {
      value: formatKelasToFaseLabel(name, master?.tingkat),
      kelasName: name,
      fase,
      mingguEfektif,
      tahunAjaran: master?.tahunAjaran
    };
  });
}

/**
 * Generates concise subject abbreviation (Kode TP) from subject name.
 */
export function generateSingkatanMapel(namaMapel: string): string {
  const clean = (namaMapel || "").trim();
  if (!clean) return "MP";
  const lower = clean.toLowerCase();

  const knownMap: Array<[RegExp, string]> = [
    [/akidah\s*akhlak|aqidah\s*akhlak/, "AA"],
    [/qur'?an\s*hadi[st]|al-?qur'?an/, "QH"],
    [/fikih|fiqih/, "FQ"],
    [/sejarah\s*kebudayaan\s*islam|\bski\b/, "SKI"],
    [/bahasa\s*arab/, "BA"],
    [/bahasa\s*indonesia/, "BI"],
    [/bahasa\s*inggris/, "BING"],
    [/bahasa\s*sunda/, "BSUN"],
    [/bahasa\s*jawa/, "BJW"],
    [/matematika/, "MTK"],
    [/\bipas\b|ilmu\s*pengetahuan\s*alam\s*dan\s*sosial/, "IPAS"],
    [/\bipa\b|ilmu\s*pengetahuan\s*alam/, "IPA"],
    [/\bips\b|ilmu\s*pengetahuan\s*sosial/, "IPS"],
    [/informatika|\btik\b/, "INF"],
    [/pendidikan\s*pancasila|\bppkn\b|\bpkn\b/, "PPKN"],
    [/\bpjok\b|penjas|olahraga/, "PJOK"],
    [/seni\s*dan\s*budaya|seni\s*budaya|seni\s*rupa|seni\s*musik|seni\s*tari|seni\s*teater/, "SB"],
    [/prakarya/, "PKY"],
    [/muatan\s*lokal|\bmulok\b|bahasa\s*daerah/, "MLK"],
    [/pendidikan\s*agama\s*islam|\bpai\b/, "PAI"],
    [/biologi/, "BIO"],
    [/fisika/, "FIS"],
    [/kimia/, "KIM"],
    [/ekonomi/, "EKO"],
    [/geografi/, "GEO"],
    [/sosiologi/, "SOS"],
    [/sejarah/, "SEJ"],
    [/bimbingan\s*konseling|\bbk\b/, "BK"]
  ];

  for (const [pattern, code] of knownMap) {
    if (pattern.test(lower)) return code;
  }

  const words = clean
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !["dan", "atau", "di", "ke", "dari"].includes(w.toLowerCase()));

  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return words
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
}

/**
 * Estimates JP from a schedule time range like "07:30 - 08:40" (35 mins per JP for MI).
 */
function parseJpFromJadwalJam(jam: string, grade: number | null): number {
  const matches = (jam || "").match(/(\d{1,2})[.:](\d{2})/g);
  if (!matches || matches.length < 2) {
    // Check explicit "2 JP" pattern
    const jpMatch = (jam || "").match(/(\d+)\s*jp/i);
    if (jpMatch) return Math.max(1, parseInt(jpMatch[1], 10));
    return 2;
  }

  const toMinutes = (t: string) => {
    const [h, m] = t.replace(".", ":").split(":").map(Number);
    return h * 60 + m;
  };

  const diff = toMinutes(matches[1]) - toMinutes(matches[0]);
  if (diff <= 0) return 2;

  const minsPerJp = grade && grade > 9 ? 45 : grade && grade > 6 ? 40 : 35;
  return Math.max(1, Math.round(diff / minsPerJp));
}

/**
 * Standard Madrasah Ibtidaiyah (MI) Kemenag KMA 450 Tahun 2024 JP per week fallback
 * when a Mapel record does not yet specify explicit jpPerMinggu and has no Jadwal match.
 */
export function estimateStandardJpPerMinggu(namaMapel: string, levelLabel?: string): number {
  const lower = (namaMapel || "").toLowerCase();
  const grade = detectGradeNumber(levelLabel || "");

  // Rumpun PAI MI (KMA 450/2024): 2 JP/Minggu
  if (/akidah\s*akhlak|aqidah\s*akhlak|qur'?an\s*hadi[st]|fikih|fiqih|sejarah\s*kebudayaan\s*islam|\bski\b/.test(lower)) {
    return 2;
  }
  // Bahasa Arab MI: 2 JP/Minggu
  if (/bahasa\s*arab/.test(lower)) {
    return grade && grade >= 10 ? 4 : grade && grade >= 7 ? 3 : 2;
  }
  if (/pendidikan\s*agama|\bpai\b/.test(lower)) {
    return 3;
  }
  // Bahasa Indonesia MI: 6 JP/Minggu (Kelas I-VI KMA 450)
  if (/bahasa\s*indonesia/.test(lower)) {
    return grade && grade >= 10 ? 4 : 6;
  }
  // Matematika MI: 4 JP (Kelas I) / 5 JP (Kelas II-VI)
  if (/matematika/.test(lower)) {
    if (grade === 1) return 4;
    return grade && grade >= 10 ? 4 : 5;
  }
  // IPAS MI (Fase B & C / Kelas III-VI): 5 JP/Minggu
  if (/\bipas\b|ilmu\s*pengetahuan\s*alam\s*dan\s*sosial/.test(lower)) {
    return 5;
  }
  if (/\bipa\b|ilmu\s*pengetahuan\s*alam/.test(lower)) {
    return grade && grade >= 10 ? 6 : 5;
  }
  if (/\bips\b|ilmu\s*pengetahuan\s*sosial/.test(lower)) {
    return grade && grade >= 10 ? 6 : 4;
  }
  // Pendidikan Pancasila MI: 4 JP/Minggu
  if (/pendidikan\s*pancasila|\bppkn\b|\bpkn\b/.test(lower)) {
    return grade && grade >= 10 ? 2 : grade && grade >= 7 ? 3 : 4;
  }
  // PJOK MI: 3 JP/Minggu
  if (/\bpjok\b|penjas|olahraga/.test(lower)) {
    return 3;
  }
  // Seni dan Budaya MI: 3 JP/Minggu
  if (/seni\s*dan\s*budaya|seni\s*budaya|seni\s*rupa|seni\s*musik|seni\s*tari|seni\s*teater/.test(lower)) {
    return 3;
  }
  // Bahasa Inggris MI (Kelas III-VI): 2 JP/Minggu
  if (/bahasa\s*inggris/.test(lower)) {
    return grade && grade >= 7 ? 3 : 2;
  }
  // Muatan Lokal / Bahasa Daerah / Informatika: 2 JP/Minggu
  if (/informatika|\btik\b|prakarya|muatan\s*lokal|\bmulok\b|bahasa\s*daerah|bahasa\s*sunda|bahasa\s*jawa/.test(lower)) {
    return 2;
  }
  if (/biologi|fisika|kimia|ekonomi|geografi|sosiologi/.test(lower)) {
    return 3;
  }
  if (/sejarah/.test(lower)) {
    return 2;
  }
  return 2;
}

export interface ResolvedAlokasiWaktu {
  jpPerMinggu: number;
  mingguEfektif: number;
  totalJpTahun: number;
  jpPerMingguLabel: string;
  totalJpLabel: string;
  source: "mapel" | "jadwal" | "standar";
}

/**
 * Resolves JP per week & total annual JP automatically from:
 * 1. Explicit `jpPerMinggu` saved on the selected Mapel in Kelola Mapel
 * 2. Scheduled hours for that Mapel (+ optional Kelas) in Jadwal Mengajar
 * 3. Standard Kurikulum Merdeka / Kemenag KMA 450 allocation
 */
export function resolveAlokasiWaktu(
  selectedMapelName: string,
  selectedLevelLabel: string,
  mapelList: Mapel[] = [],
  jadwalList: Jadwal[] = [],
  selectedKelasName?: string
): ResolvedAlokasiWaktu {
  const mingguEfektif = getMingguEfektifFromLevel(selectedKelasName || selectedLevelLabel);
  const grade = detectGradeNumber(selectedKelasName || selectedLevelLabel);
  const targetMapelLower = (selectedMapelName || "").trim().toLowerCase();

  // 1. Check explicit jpPerMinggu in Kelola Mapel
  const matchedMapel = mapelList.find(
    (m) => (m.namaMapel || "").trim().toLowerCase() === targetMapelLower
  );
  if (matchedMapel && typeof matchedMapel.jpPerMinggu === "number" && matchedMapel.jpPerMinggu > 0) {
    const jp = Math.round(matchedMapel.jpPerMinggu);
    return {
      jpPerMinggu: jp,
      mingguEfektif,
      totalJpTahun: jp * mingguEfektif,
      jpPerMingguLabel: `${jp} JP/Minggu`,
      totalJpLabel: `${jp * mingguEfektif} JP / Tahun`,
      source: "mapel"
    };
  }

  // 2. Check Jadwal Mengajar for this mapel (prefer matching class first, otherwise average per class)
  if (targetMapelLower && jadwalList.length > 0) {
    const mapelSchedules = jadwalList.filter(
      (j) => (j.mapel || "").trim().toLowerCase() === targetMapelLower
    );
    if (mapelSchedules.length > 0) {
      const targetKelasLower = (selectedKelasName || "").trim().toLowerCase();
      const classSpecific = targetKelasLower
        ? mapelSchedules.filter((j) => (j.kelas || "").trim().toLowerCase() === targetKelasLower)
        : [];

      const schedulesToSum =
        classSpecific.length > 0
          ? classSpecific
          : mapelSchedules.filter(
              (j) =>
                (j.kelas || "").trim().toLowerCase() ===
                (mapelSchedules[0].kelas || "").trim().toLowerCase()
            );

      const totalFromJadwal = schedulesToSum.reduce(
        (sum, j) => sum + parseJpFromJadwalJam(j.jam, grade),
        0
      );

      if (totalFromJadwal > 0) {
        return {
          jpPerMinggu: totalFromJadwal,
          mingguEfektif,
          totalJpTahun: totalFromJadwal * mingguEfektif,
          jpPerMingguLabel: `${totalFromJadwal} JP/Minggu`,
          totalJpLabel: `${totalFromJadwal * mingguEfektif} JP / Tahun`,
          source: "jadwal"
        };
      }
    }
  }

  // 3. Fallback to standard Indonesian curriculum allocation
  const stdJp = estimateStandardJpPerMinggu(selectedMapelName, selectedLevelLabel);
  return {
    jpPerMinggu: stdJp,
    mingguEfektif,
    totalJpTahun: stdJp * mingguEfektif,
    jpPerMingguLabel: `${stdJp} JP/Minggu`,
    totalJpLabel: `${stdJp * mingguEfektif} JP / Tahun`,
    source: "standar"
  };
}

/**
 * Parses numeric JP per week from text like "2 JP/Minggu" or "3" and returns annual total.
 */
export function computeTotalJpFromWeeklyInput(
  jpPerMingguText: string,
  levelLabel: string
): { jpNum: number | null; totalJpLabel: string; mingguEfektif: number } {
  const mingguEfektif = getMingguEfektifFromLevel(levelLabel);
  const match = (jpPerMingguText || "").match(/(\d+)/);
  if (!match) {
    return { jpNum: null, totalJpLabel: "", mingguEfektif };
  }
  const jpNum = parseInt(match[1], 10);
  if (isNaN(jpNum) || jpNum <= 0) {
    return { jpNum: null, totalJpLabel: "", mingguEfektif };
  }
  return {
    jpNum,
    totalJpLabel: `${jpNum * mingguEfektif} JP / Tahun`,
    mingguEfektif
  };
}
