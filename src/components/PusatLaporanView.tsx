import React, { useState, useRef } from "react";
import { Printer, FileText, Download, Calendar, Layers, Loader2, Building2, CheckCircle2 } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Siswa, Mapel, LogAbsensi, DataNilai, JurnalAgenda, BimbinganWali, Kelas, Pengaturan } from "../types";
import { mergeKelasOptions } from "../lib/kelasSync";
import { notifyCetakSuccess, notifyCetakError } from "../lib/swal";

interface PusatLaporanViewProps {
  siswaList: Siswa[];
  mapelList: Mapel[];
  absensiList: LogAbsensi[];
  nilaiList: DataNilai[];
  agendaList: JurnalAgenda[];
  bimbinganList: BimbinganWali[];
  kelasList?: Kelas[];
  config: Pengaturan;
}

interface KopMetadataItem {
  label: string;
  value: string;
}

export const PusatLaporanView: React.FC<PusatLaporanViewProps> = ({
  siswaList,
  mapelList,
  absensiList,
  nilaiList,
  agendaList,
  bimbinganList,
  kelasList = [],
  config
}) => {
  // Global Semester Filter State
  const [selectedSemester, setSelectedSemester] = useState<"semua" | "ganjil" | "genap">("ganjil");

  // Combined Rekap Nilai & Absensi Filters
  const [selectedGabunganKelas, setSelectedGabunganKelas] = useState("");
  const [selectedGabunganMapel, setSelectedGabunganMapel] = useState("");

  const [selectedAbsensiKelas, setSelectedAbsensiKelas] = useState("");
  const [selectedAbsensiMapel, setSelectedAbsensiMapel] = useState("");

  const [selectedNilaiKelas, setSelectedNilaiKelas] = useState("");
  const [selectedNilaiMapel, setSelectedNilaiMapel] = useState("");

  // Riwayat Harian Absensi Filters
  const [riwayatAbsensiTanggal, setRiwayatAbsensiTanggal] = useState<string>("");
  const [riwayatAbsensiKelas, setRiwayatAbsensiKelas] = useState("");

  // Riwayat Input Nilai Filters
  const [riwayatNilaiKelas, setRiwayatNilaiKelas] = useState("");
  const [riwayatNilaiMapel, setRiwayatNilaiMapel] = useState("");

  // Active export loading indicator
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  // Cache loaded logo data URLs to keep repeated exports fast
  const logoCacheRef = useRef<Record<string, string | null>>({});

  const kelasOptions = mergeKelasOptions(kelasList, siswaList, absensiList, nilaiList);

  const getPredikat = (avg: number, count: number): string => {
    if (count === 0) return "-";
    if (avg >= 90) return "A";
    if (avg >= 80) return "B";
    if (avg >= 70) return "C";
    return "D";
  };

  // Helper function to filter records by semester
  const filterBySemester = <T extends { tanggal?: string; waktu?: string; created?: string; semester?: string }>(
    item: T,
    sem: "semua" | "ganjil" | "genap"
  ): boolean => {
    if (sem === "semua") return true;

    if (item.semester) {
      if (sem === "ganjil" && item.semester.toLowerCase().includes("ganjil")) return true;
      if (sem === "genap" && item.semester.toLowerCase().includes("genap")) return true;
    }

    const dateStr = item.waktu || item.tanggal || item.created;
    if (!dateStr) return true;

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;

    const month = d.getMonth() + 1; // 1-12
    if (sem === "ganjil") {
      return month >= 7 && month <= 12;
    }
    if (sem === "genap") {
      return month >= 1 && month <= 6;
    }

    return true;
  };

  const getSemesterLabel = (sem: "semua" | "ganjil" | "genap") => {
    if (sem === "ganjil") return "Semester Ganjil TA 2026/2027";
    if (sem === "genap") return "Semester Genap TA 2026/2027";
    return "Semua Periode";
  };

  // Convert remote or data-URI logo image into PNG base64 Data URL for reliable jsPDF rendering
  const loadImageAsDataUrl = async (url?: string): Promise<string | null> => {
    const trimmed = (url || "").trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("data:image/")) return trimmed;

    if (trimmed in logoCacheRef.current) {
      return logoCacheRef.current[trimmed];
    }

    const result = await new Promise<string | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 4000);

      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = img.naturalWidth || 200;
          canvas.height = img.naturalHeight || 200;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL("image/png"));
        } catch {
          resolve(null);
        }
      };

      img.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };

      img.src = trimmed;
    });

    logoCacheRef.current[trimmed] = result;
    return result;
  };

  // Official PDF School Letterhead (Kop Sekolah) + Document Title + Optional Metadata Block
  // Returns the Y coordinate where the main table should start
  const applyOfficialKop = async (
    doc: jsPDF,
    title: string,
    metadata: KopMetadataItem[] = []
  ): Promise<number> => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 14;
    const centerX = pageWidth / 2;

    const pemerintah = (config.Pemerintah || "KEMENTERIAN AGAMA REPUBLIK INDONESIA").toUpperCase();
    const instansiKemenag = (
      config.Instansi_Kemenag !== undefined
        ? config.Instansi_Kemenag
        : "KANTOR KEMENTERIAN AGAMA KABUPATEN"
    ).trim().toUpperCase();
    const sekolah = (config.Nama_Sekolah || "MADRASAH / SEKOLAH").toUpperCase();
    const alamat = config.Alamat_Sekolah || "Jalan Pendidikan No. 1";

    const leftLogoUrl = config.Logo_Kiri || "";
    const rightLogoUrl = config.Logo_Kanan || "";

    const [leftLogoData, rightLogoData] = await Promise.all([
      leftLogoUrl ? loadImageAsDataUrl(leftLogoUrl) : Promise.resolve(null),
      rightLogoUrl
        ? rightLogoUrl === leftLogoUrl
          ? Promise.resolve(null)
          : loadImageAsDataUrl(rightLogoUrl)
        : Promise.resolve(null)
    ]);

    const logoSize = 21;
    if (leftLogoData) {
      try {
        doc.addImage(leftLogoData, "PNG", marginX, 10, logoSize, logoSize);
      } catch {
        // Ignore non-critical logo rendering errors
      }
    }

    const resolvedRightLogo =
      rightLogoUrl && rightLogoUrl === leftLogoUrl ? leftLogoData : rightLogoData;
    if (resolvedRightLogo) {
      try {
        doc.addImage(resolvedRightLogo, "PNG", pageWidth - marginX - logoSize, 10, logoSize, logoSize);
      } catch {
        // Ignore non-critical logo rendering errors
      }
    }

    const maxHeaderTextWidth = pageWidth - marginX * 2 - (logoSize + 8) * 2;

    doc.setTextColor(15, 46, 40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(pemerintah, centerX, instansiKemenag ? 14.5 : 16.5, { align: "center", maxWidth: maxHeaderTextWidth });

    if (instansiKemenag) {
      doc.setFontSize(10);
      doc.text(instansiKemenag, centerX, 19.5, { align: "center", maxWidth: maxHeaderTextWidth });
    }

    doc.setFontSize(13.5);
    doc.setTextColor(6, 78, 59);
    doc.text(sekolah, centerX, instansiKemenag ? 25.5 : 23.5, { align: "center", maxWidth: maxHeaderTextWidth });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    doc.text(alamat, centerX, instansiKemenag ? 30.8 : 29.5, { align: "center", maxWidth: maxHeaderTextWidth });

    // Official double letterhead dividing lines (thick + thin)
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(1.1);
    doc.line(marginX, 35, pageWidth - marginX, 35);
    doc.setLineWidth(0.35);
    doc.line(marginX, 36.5, pageWidth - marginX, 36.5);

    // Document Title (auto-wrapped cleanly)
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const wrappedTitle = doc.splitTextToSize(title.toUpperCase(), pageWidth - marginX * 2);
    doc.text(wrappedTitle, centerX, 43.5, { align: "center" });

    let nextY = 43.5 + wrappedTitle.length * 5.2 + 2;

    // Optional clean 2-column metadata strip
    if (metadata.length > 0) {
      const colCount = 2;
      const rows = Math.ceil(metadata.length / colCount);
      const boxHeight = rows * 5.6 + 4.5;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, nextY, pageWidth - marginX * 2, boxHeight, 1.8, 1.8, "FD");

      const halfWidth = (pageWidth - marginX * 2) / 2;
      doc.setFontSize(8.3);

      metadata.forEach((item, index) => {
        const col = index % colCount;
        const row = Math.floor(index / colCount);
        const x = marginX + 4 + col * halfWidth;
        const y = nextY + 5.2 + row * 5.6;

        doc.setFont("helvetica", "bold");
        doc.setTextColor(51, 65, 85);
        doc.text(`${item.label}`, x, y);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(15, 23, 42);
        doc.text(`: ${item.value}`, x + 31, y, { maxWidth: halfWidth - 36 });
      });

      nextY += boxHeight + 5;
    } else {
      nextY += 2;
    }

    return nextY;
  };

  const applySignatures = (doc: jsPDF, lastY: number) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 14;

    let y = lastY + 14;
    if (y > pageHeight - 48) {
      doc.addPage();
      y = 22;
    }

    const kepsek = config.Nama_Kepsek || "Nama Kepala Sekolah, M.Pd.";
    const nipKepsek = config.NIP_Kepsek || "-";
    const namaGuru = config.Nama_Guru || "Nama Guru Pengampu";
    const nipGuru = config.NIP_Guru || "-";
    const tempat = config.Tempat_Tanda_Tangan || "Kota";

    const dateStr = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });

    const leftCenterX = marginX + 36;
    const rightCenterX = pageWidth - marginX - 38;

    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    // Left Signature (Kepala Sekolah)
    doc.text("Mengetahui,", leftCenterX, y, { align: "center" });
    doc.text("Kepala Sekolah", leftCenterX, y + 5, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(kepsek, leftCenterX, y + 27, { align: "center" });
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.25);
    const kepsekW = Math.min(62, doc.getTextWidth(kepsek) + 4);
    doc.line(leftCenterX - kepsekW / 2, y + 28.2, leftCenterX + kepsekW / 2, y + 28.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    if (nipKepsek) doc.text(`NIP. ${nipKepsek}`, leftCenterX, y + 32.5, { align: "center" });

    // Right Signature (Guru)
    doc.setFontSize(9);
    doc.text(`${tempat}, ${dateStr}`, rightCenterX, y, { align: "center" });
    doc.text("Guru Mata Pelajaran / Wali", rightCenterX, y + 5, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(namaGuru, rightCenterX, y + 27, { align: "center" });
    const guruW = Math.min(62, doc.getTextWidth(namaGuru) + 4);
    doc.line(rightCenterX - guruW / 2, y + 28.2, rightCenterX + guruW / 2, y + 28.2);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    if (nipGuru) doc.text(`NIP. ${nipGuru}`, rightCenterX, y + 32.5, { align: "center" });
  };

  const applyPageFooters = (doc: jsPDF) => {
    const totalPages = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 14;
    const printedAt = new Date().toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.2);
      doc.line(marginX, pageHeight - 11, pageWidth - marginX, pageHeight - 11);

      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `${config.Nama_Sekolah || "Aplikasi Guru AI"} • Dicetak ${printedAt}`,
        marginX,
        pageHeight - 6.8
      );
      doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - marginX, pageHeight - 6.8, {
        align: "right"
      });
    }
  };

  // 0. Export Combined Rekap Nilai & Absensi PDF (Professional Landscape Report)
  const handleExportGabunganPDF = async () => {
    if (!selectedGabunganKelas || !selectedGabunganMapel) {
      notifyCetakError("Pilih kelas dan mata pelajaran terlebih dahulu!");
      return;
    }

    setExportingKey("gabungan");
    try {
      const students = siswaList
        .filter((s) => s.kelas === selectedGabunganKelas)
        .sort((a, b) => a.nama.localeCompare(b.nama));

      if (students.length === 0) {
        notifyCetakError(`Belum ada data siswa di Kelas ${selectedGabunganKelas}.`);
        return;
      }

      const filteredAbsensi = absensiList.filter(
        (a) =>
          a.kelas === selectedGabunganKelas &&
          a.mapel === selectedGabunganMapel &&
          filterBySemester(a, selectedSemester)
      );

      const filteredGrades = nilaiList.filter(
        (n) =>
          n.kelas === selectedGabunganKelas &&
          n.mapel === selectedGabunganMapel &&
          filterBySemester(n, selectedSemester)
      );

      const doc = new jsPDF("l", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        `REKAPITULASI NILAI & ABSENSI SISWA - KELAS ${selectedGabunganKelas}`,
        [
          { label: "Mata Pelajaran", value: selectedGabunganMapel },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Kelas / Jumlah", value: `Kelas ${selectedGabunganKelas} (${students.length} Siswa)` },
          { label: "Guru Pengampu", value: config.Nama_Guru || "-" }
        ]
      );

      const testTypes = Array.from(new Set(filteredGrades.map((g) => g.jenis).filter(Boolean))).sort();
      const headCols = [
        "No",
        "NISN",
        "Nama Siswa",
        "H",
        "I",
        "S",
        "A",
        "% Hadir",
        ...testTypes,
        "Rata-rata",
        "Predikat"
      ];

      let totalH = 0, totalI = 0, totalS = 0, totalA = 0;
      let totalAvgSum = 0;
      let gradedStudentsCount = 0;

      const tableBody = students.map((s, idx) => {
        const records = filteredAbsensi.filter(
          (a) => a.idSiswa === s.id || a.idSiswa === s.nisn || a.namaSiswa === s.nama
        );
        let H = 0, I = 0, S = 0, A = 0;
        records.forEach((r) => {
          if (r.status === "Hadir") H++;
          else if (r.status === "Izin") I++;
          else if (r.status === "Sakit") S++;
          else if (r.status === "Alpa") A++;
        });
        totalH += H;
        totalI += I;
        totalS += S;
        totalA += A;

        const absTotal = H + I + S + A;
        const pct = absTotal > 0 ? Math.round((H / absTotal) * 100) : 0;

        const studentGrades = filteredGrades.filter(
          (g) => g.idSiswa === s.id || g.idSiswa === s.nisn || g.namaSiswa === s.nama
        );
        let sum = 0;
        let count = 0;
        const gradeVals = testTypes.map((t) => {
          const found = studentGrades.find((g) => g.jenis === t);
          if (found && typeof found.nilai === "number") {
            sum += found.nilai;
            count++;
            return found.nilai;
          }
          return "-";
        });

        const avg = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
        if (count > 0) {
          totalAvgSum += avg;
          gradedStudentsCount++;
        }

        return [
          idx + 1,
          s.nisn || "-",
          s.nama,
          H,
          I,
          S,
          A,
          absTotal > 0 ? `${pct}%` : "-",
          ...gradeVals,
          count > 0 ? avg : "-",
          getPredikat(avg, count)
        ];
      });

      const grandAbsTotal = totalH + totalI + totalS + totalA;
      const grandPct = grandAbsTotal > 0 ? `${Math.round((totalH / grandAbsTotal) * 100)}%` : "-";
      const classAvg = gradedStudentsCount > 0 ? (Math.round((totalAvgSum / gradedStudentsCount) * 10) / 10).toString() : "-";

      const footRow = [
        "",
        "",
        "TOTAL / RATA-RATA KELAS",
        totalH,
        totalI,
        totalS,
        totalA,
        grandPct,
        ...testTypes.map(() => ""),
        classAvg,
        gradedStudentsCount > 0 ? getPredikat(Number(classAvg), 1) : "-"
      ];

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [headCols],
        body: tableBody,
        foot: [footRow],
        theme: "grid",
        headStyles: {
          fillColor: [30, 58, 138],
          textColor: 255,
          fontStyle: "bold",
          halign: "center",
          valign: "middle"
        },
        footStyles: {
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
          fontStyle: "bold",
          halign: "center"
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 2.3, valign: "middle", halign: "center" },
        columnStyles: {
          0: { cellWidth: 9 },
          1: { cellWidth: 26 },
          2: { halign: "left", cellWidth: 48 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Rekap_Nilai_Absensi_${selectedGabunganKelas}_${selectedGabunganMapel}_${selectedSemester}.pdf`);
      notifyCetakSuccess(`Rekap Gabungan Nilai & Absensi Kelas ${selectedGabunganKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Rekap Gabungan Nilai & Absensi.");
    } finally {
      setExportingKey(null);
    }
  };

  // 1. Export Absensi Rekap PDF
  const handleExportAbsensiPDF = async () => {
    if (!selectedAbsensiKelas || !selectedAbsensiMapel) {
      notifyCetakError("Pilih kelas dan mata pelajaran terlebih dahulu!");
      return;
    }

    setExportingKey("absensi");
    try {
      const students = siswaList
        .filter((s) => s.kelas === selectedAbsensiKelas)
        .sort((a, b) => a.nama.localeCompare(b.nama));

      if (students.length === 0) {
        notifyCetakError(`Belum ada data siswa di Kelas ${selectedAbsensiKelas}.`);
        return;
      }

      const filteredAbsensi = absensiList.filter((a) => filterBySemester(a, selectedSemester));

      const doc = new jsPDF("p", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        `REKAPITULASI ABSENSI SISWA - KELAS ${selectedAbsensiKelas}`,
        [
          { label: "Mata Pelajaran", value: selectedAbsensiMapel },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Kelas / Jumlah", value: `Kelas ${selectedAbsensiKelas} (${students.length} Siswa)` },
          { label: "Guru Pengampu", value: config.Nama_Guru || "-" }
        ]
      );

      let sumH = 0, sumI = 0, sumS = 0, sumA = 0;

      const tableBody = students.map((s, idx) => {
        const records = filteredAbsensi.filter(
          (a) =>
            a.kelas === selectedAbsensiKelas &&
            a.mapel === selectedAbsensiMapel &&
            (a.idSiswa === s.id || a.idSiswa === s.nisn || a.namaSiswa === s.nama)
        );

        let H = 0, I = 0, S = 0, A = 0;
        records.forEach((r) => {
          if (r.status === "Hadir") H++;
          else if (r.status === "Izin") I++;
          else if (r.status === "Sakit") S++;
          else if (r.status === "Alpa") A++;
        });

        sumH += H;
        sumI += I;
        sumS += S;
        sumA += A;

        const total = H + I + S + A;
        const pct = total > 0 ? Math.round((H / total) * 100) : 0;

        return [idx + 1, s.nisn || "-", s.nama, H, I, S, A, total, total > 0 ? `${pct}%` : "-"];
      });

      const grandTotal = sumH + sumI + sumS + sumA;
      const grandPct = grandTotal > 0 ? `${Math.round((sumH / grandTotal) * 100)}%` : "-";

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [["No", "NISN", "Nama Siswa", "Hadir (H)", "Izin (I)", "Sakit (S)", "Alpa (A)", "Total", "Kehadiran"]],
        body: tableBody,
        foot: [["", "", "TOTAL KESELURUHAN", sumH, sumI, sumS, sumA, grandTotal, grandPct]],
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8.2, cellPadding: 2.5, halign: "center", valign: "middle" },
        columnStyles: {
          0: { cellWidth: 10 },
          1: { cellWidth: 27 },
          2: { halign: "left" }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Laporan_Absensi_${selectedAbsensiKelas}_${selectedAbsensiMapel}_${selectedSemester}.pdf`);
      notifyCetakSuccess(`Laporan Absensi Kelas ${selectedAbsensiKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Absensi.");
    } finally {
      setExportingKey(null);
    }
  };

  // 2. Export Leger Nilai PDF
  const handleExportLegerPDF = async () => {
    if (!selectedNilaiKelas || !selectedNilaiMapel) {
      notifyCetakError("Pilih kelas dan mata pelajaran terlebih dahulu!");
      return;
    }

    setExportingKey("leger");
    try {
      const students = siswaList
        .filter((s) => s.kelas === selectedNilaiKelas)
        .sort((a, b) => a.nama.localeCompare(b.nama));

      if (students.length === 0) {
        notifyCetakError(`Belum ada data siswa di Kelas ${selectedNilaiKelas}.`);
        return;
      }

      const rawGrades = nilaiList.filter(
        (n) => n.kelas === selectedNilaiKelas && n.mapel === selectedNilaiMapel && filterBySemester(n, selectedSemester)
      );

      const doc = new jsPDF("l", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        `LEGER NILAI AKADEMIK - KELAS ${selectedNilaiKelas}`,
        [
          { label: "Mata Pelajaran", value: selectedNilaiMapel },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Kelas / Jumlah", value: `Kelas ${selectedNilaiKelas} (${students.length} Siswa)` },
          { label: "Guru Pengampu", value: config.Nama_Guru || "-" }
        ]
      );

      const testTypes = Array.from(new Set(rawGrades.map((g) => g.jenis).filter(Boolean))).sort();
      const headCols = ["No", "NISN", "Nama Siswa", ...testTypes, "Total", "Rata-rata", "Predikat"];

      let totalAvgSum = 0;
      let gradedCount = 0;

      const tableBody = students.map((s, idx) => {
        const studentGrades = rawGrades.filter(
          (g) => g.idSiswa === s.id || g.idSiswa === s.nisn || g.namaSiswa === s.nama
        );
        let sum = 0;
        let count = 0;

        const gradeVals = testTypes.map((t) => {
          const found = studentGrades.find((g) => g.jenis === t);
          if (found && typeof found.nilai === "number") {
            sum += found.nilai;
            count++;
            return found.nilai;
          }
          return "-";
        });

        const avg = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
        if (count > 0) {
          totalAvgSum += avg;
          gradedCount++;
        }

        return [
          idx + 1,
          s.nisn || "-",
          s.nama,
          ...gradeVals,
          count > 0 ? sum : "-",
          count > 0 ? avg : "-",
          getPredikat(avg, count)
        ];
      });

      const classAvg = gradedCount > 0 ? Math.round((totalAvgSum / gradedCount) * 10) / 10 : 0;
      const footRow = [
        "",
        "",
        "RATA-RATA KELAS",
        ...testTypes.map((t) => {
          const vals = rawGrades
            .filter((g) => g.jenis === t && typeof g.nilai === "number")
            .map((g) => Number(g.nilai));
          if (vals.length === 0) return "-";
          return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
        }),
        "-",
        gradedCount > 0 ? classAvg : "-",
        getPredikat(classAvg, gradedCount)
      ];

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [headCols],
        body: tableBody,
        foot: [footRow],
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8.2, cellPadding: 2.5, halign: "center", valign: "middle" },
        columnStyles: {
          0: { cellWidth: 10 },
          1: { cellWidth: 28 },
          2: { halign: "left", cellWidth: 52 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Leger_Nilai_${selectedNilaiKelas}_${selectedNilaiMapel}_${selectedSemester}.pdf`);
      notifyCetakSuccess(`Leger Nilai Kelas ${selectedNilaiKelas} berhasil diunduh!`);
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Leger Nilai.");
    } finally {
      setExportingKey(null);
    }
  };

  // 3. Export Agenda Mengajar PDF
  const handleExportAgendaPDF = async () => {
    setExportingKey("agenda");
    try {
      const filteredAgenda = agendaList.filter((a) => filterBySemester(a, selectedSemester));
      const doc = new jsPDF("l", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        "JURNAL AGENDA MENGAJAR HARIAN GURU",
        [
          { label: "Guru Pengampu", value: config.Nama_Guru || "-" },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Total Pertemuan", value: `${filteredAgenda.length} Catatan` },
          { label: "Sekolah", value: config.Nama_Sekolah || "-" }
        ]
      );

      const tableBody = filteredAgenda.map((a, idx) => [
        idx + 1,
        a.tanggal,
        a.jam,
        `${a.kelas} - ${a.mapel}`,
        a.materi,
        a.status,
        a.absenSiswa || "-",
        a.ket || "-"
      ]);

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [["No", "Tanggal", "Jam", "Kelas & Mapel", "Materi Pembelajaran", "Status", "Absen Siswa", "Keterangan"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          1: { halign: "center", cellWidth: 24 },
          2: { halign: "center", cellWidth: 22 },
          5: { halign: "center", cellWidth: 22 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Jurnal_Agenda_Mengajar_${selectedSemester}.pdf`);
      notifyCetakSuccess("Jurnal Agenda Mengajar berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Jurnal Agenda.");
    } finally {
      setExportingKey(null);
    }
  };

  // 4. Export Bimbingan Wali PDF
  const handleExportBimbinganPDF = async () => {
    setExportingKey("bimbingan");
    try {
      const filteredBimbingan = bimbinganList.filter((b) => filterBySemester(b, selectedSemester));
      const doc = new jsPDF("l", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        "LAPORAN CATATAN BIMBINGAN GURU WALI",
        [
          { label: "Guru Wali", value: config.Nama_Guru || "-" },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Total Catatan", value: `${filteredBimbingan.length} Sesi Bimbingan` },
          { label: "Sekolah", value: config.Nama_Sekolah || "-" }
        ]
      );

      const tableBody = filteredBimbingan.map((b, idx) => [
        idx + 1,
        b.tanggal,
        b.namaSiswa,
        b.kelas,
        b.jenis,
        b.kasus,
        b.tindakLanjut
      ]);

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [["No", "Tanggal", "Nama Siswa", "Kelas", "Jenis Masalah", "Deskripsi Kasus", "Solusi & Tindak Lanjut"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          1: { halign: "center", cellWidth: 24 },
          3: { halign: "center", cellWidth: 18 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Laporan_Bimbingan_Guru_Wali_${selectedSemester}.pdf`);
      notifyCetakSuccess("Laporan Bimbingan Guru Wali berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Laporan Bimbingan.");
    } finally {
      setExportingKey(null);
    }
  };

  // 5. Export Riwayat Harian Absensi PDF
  const handleExportRiwayatAbsensiPDF = async () => {
    let filtered = absensiList.filter((a) => filterBySemester(a, selectedSemester));
    if (riwayatAbsensiTanggal) {
      filtered = filtered.filter(
        (a) => a.waktu === riwayatAbsensiTanggal || a.tanggal === riwayatAbsensiTanggal
      );
    }
    if (riwayatAbsensiKelas) {
      filtered = filtered.filter((a) => a.kelas === riwayatAbsensiKelas);
    }

    if (filtered.length === 0) {
      notifyCetakError("Tidak ada data riwayat absensi untuk kriteria dan semester yang dipilih.");
      return;
    }

    setExportingKey("riwayat_absensi");
    try {
      const doc = new jsPDF("p", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        "LAPORAN RIWAYAT HARIAN ABSENSI SISWA",
        [
          { label: "Tanggal", value: riwayatAbsensiTanggal || "Semua Tanggal" },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Kelas", value: riwayatAbsensiKelas ? `Kelas ${riwayatAbsensiKelas}` : "Semua Kelas" },
          { label: "Total Catatan", value: `${filtered.length} Entri` }
        ]
      );

      const tableBody = filtered.map((a, idx) => [
        idx + 1,
        a.waktu || a.tanggal || "-",
        a.kelas || "-",
        a.mapel || "-",
        a.idSiswa || "-",
        a.namaSiswa || "-",
        a.status || "Hadir"
      ]);

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [["No", "Tanggal", "Kelas", "Mata Pelajaran", "ID/NISN", "Nama Siswa", "Status"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          1: { halign: "center", cellWidth: 22 },
          2: { halign: "center", cellWidth: 16 },
          6: { halign: "center", cellWidth: 18 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Riwayat_Absensi_${riwayatAbsensiTanggal || "All"}_${selectedSemester}.pdf`);
      notifyCetakSuccess("Laporan Riwayat Absensi berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Riwayat Absensi.");
    } finally {
      setExportingKey(null);
    }
  };

  // 6. Export Riwayat Input Nilai Akademik PDF
  const handleExportRiwayatNilaiPDF = async () => {
    let filtered = nilaiList.filter((n) => filterBySemester(n, selectedSemester));
    if (riwayatNilaiKelas) {
      filtered = filtered.filter((n) => n.kelas === riwayatNilaiKelas);
    }
    if (riwayatNilaiMapel) {
      filtered = filtered.filter((n) => n.mapel === riwayatNilaiMapel);
    }

    if (filtered.length === 0) {
      notifyCetakError("Tidak ada data riwayat input nilai untuk kriteria dan semester yang dipilih.");
      return;
    }

    setExportingKey("riwayat_nilai");
    try {
      const doc = new jsPDF("p", "mm", "a4");
      const startY = await applyOfficialKop(
        doc,
        "LAPORAN RIWAYAT INPUT NILAI AKADEMIK",
        [
          { label: "Kelas", value: riwayatNilaiKelas ? `Kelas ${riwayatNilaiKelas}` : "Semua Kelas" },
          { label: "Periode", value: getSemesterLabel(selectedSemester) },
          { label: "Mata Pelajaran", value: riwayatNilaiMapel || "Semua Mapel" },
          { label: "Total Catatan", value: `${filtered.length} Entri Nilai` }
        ]
      );

      const tableBody = filtered.map((n, idx) => {
        const student = siswaList.find((s) => s.id === n.idSiswa || s.nisn === n.idSiswa);
        return [
          idx + 1,
          n.idSiswa || "-",
          student ? student.nama : n.namaSiswa || "-",
          n.kelas || "-",
          n.mapel || "-",
          n.jenis || "-",
          n.nilai !== undefined ? n.nilai : "-"
        ];
      });

      autoTable(doc, {
        startY,
        margin: { left: 14, right: 14, bottom: 18 },
        head: [["No", "NISN/ID", "Nama Siswa", "Kelas", "Mata Pelajaran", "Jenis Evaluasi", "Nilai"]],
        body: tableBody,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 2.5, valign: "middle" },
        columnStyles: {
          0: { halign: "center", cellWidth: 10 },
          3: { halign: "center", cellWidth: 16 },
          6: { halign: "center", cellWidth: 16 }
        }
      });

      const finalY = (doc as any).lastAutoTable?.finalY || 100;
      applySignatures(doc, finalY);
      applyPageFooters(doc);

      doc.save(`Riwayat_Nilai_${riwayatNilaiKelas || "All"}_${riwayatNilaiMapel || "All"}_${selectedSemester}.pdf`);
      notifyCetakSuccess("Laporan Riwayat Nilai berhasil diunduh!");
    } catch (err: any) {
      notifyCetakError(err.message || "Gagal mencetak Riwayat Nilai.");
    } finally {
      setExportingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Printer className="w-5 h-5 text-blue-600" />
            Pusat Cetak & Ekspor Laporan PDF Resmi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cetak dan ekspor dokumen administrasi guru berformat PDF profesional lengkap dengan Kop Surat Sekolah, Logo, Tabel Rekapitulasi, dan Tanda Tangan Resmi.
          </p>
        </div>

        {/* Live Kop Surat Sekolah Preview Banner */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Pratinjau Layout Kop Sekolah Aktif (Otomatis Diterapkan di PDF)
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              Siap Cetak A4
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3 pb-3 border-b-[3px] border-double border-slate-800 dark:border-slate-300">
              {config.Logo_Kiri ? (
                <img
                  src={config.Logo_Kiri}
                  alt="Logo Kemenag Kiri"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                />
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
              )}

              <div className="text-center flex-1 min-w-0 leading-snug">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200 truncate">
                  {config.Pemerintah || "KEMENTERIAN AGAMA REPUBLIK INDONESIA"}
                </p>
                {(config.Instansi_Kemenag !== undefined ? config.Instansi_Kemenag : "KANTOR KEMENTERIAN AGAMA KABUPATEN").trim() !== "" && (
                  <p className="text-[10px] sm:text-xs font-bold uppercase text-slate-700 dark:text-slate-300 truncate">
                    {config.Instansi_Kemenag !== undefined ? config.Instansi_Kemenag : "KANTOR KEMENTERIAN AGAMA KABUPATEN"}
                  </p>
                )}
                <p className="text-xs sm:text-base font-black uppercase text-blue-900 dark:text-amber-300 truncate">
                  {config.Nama_Sekolah || "MADRASAH / SEKOLAH"}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {config.Alamat_Sekolah || "Jalan Pendidikan No. 1"}
                </p>
              </div>

              {config.Logo_Kanan ? (
                <img
                  src={config.Logo_Kanan}
                  alt="Logo Madrasah / Sekolah Kanan"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                />
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Kepala Madrasah / Sekolah: <strong className="text-slate-700 dark:text-slate-200">{config.Nama_Kepsek || "-"}</strong>
              </span>
              <span>
                Guru Pengampu: <strong className="text-slate-700 dark:text-slate-200">{config.Nama_Guru || "-"}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Filter Opsi Cetak Per Semester */}
        <div className="bg-blue-50 dark:bg-blue-950/40 p-4 rounded-2xl border border-blue-200 dark:border-blue-900/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider text-blue-900 dark:text-blue-200 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Opsi Cetak Per Semester (Tahun Ajaran 2026/2027)</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Filter periode waktu data laporan yang akan dicetak pada seluruh dokumen PDF.
            </p>
          </div>
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value as any)}
            className="w-full md:w-auto px-3.5 py-2 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 outline-none shadow-xs cursor-pointer"
          >
            <option value="ganjil">Semester Ganjil 2026/2027 (Juli - Desember)</option>
            <option value="genap">Semester Genap 2026/2027 (Januari - Juni)</option>
            <option value="semua">Semua Semester / Tanpa Filter Periodik</option>
          </select>
        </div>

        {/* Featured Card: Combined Rekap Nilai & Absensi PDF */}
        <div className="p-5 bg-gradient-to-br from-blue-50/90 to-indigo-50/70 dark:from-blue-950/50 dark:to-indigo-950/30 rounded-2xl border border-blue-200 dark:border-blue-800/70 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-sm text-blue-950 dark:text-blue-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Ekspor PDF Terpadu: Rekap Nilai & Absensi Siswa
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Gabungkan rekap kehadiran (H/I/S/A & persentase) dan seluruh nilai akademik, rata-rata, serta predikat dalam satu dokumen PDF lanskap ber-Kop Sekolah resmi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={selectedGabunganKelas}
              onChange={(e) => setSelectedGabunganKelas(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
            >
              <option value="">Pilih Kelas</option>
              {kelasOptions.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>

            <select
              value={selectedGabunganMapel}
              onChange={(e) => setSelectedGabunganMapel(e.target.value)}
              className="w-full px-3 py-2.5 text-xs font-bold border rounded-xl bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-800 outline-none"
            >
              <option value="">Pilih Mata Pelajaran</option>
              {mapelList.map((m) => (
                <option key={m.id} value={m.namaMapel}>
                  {m.namaMapel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportGabunganPDF}
              disabled={exportingKey !== null}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-sm cursor-pointer transition-colors"
            >
              {exportingKey === "gabungan" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Ekspor PDF Nilai & Absensi</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Absensi */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Rekapitulasi Absensi Siswa
            </h3>
            <p className="text-xs text-slate-500">
              Menghasilkan rekap hitungan Hadir, Izin, Sakit, Alpa, total pertemuan, dan persentase kehadiran per kelas.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <select
                value={selectedAbsensiKelas}
                onChange={(e) => setSelectedAbsensiKelas(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>

              <select
                value={selectedAbsensiMapel}
                onChange={(e) => setSelectedAbsensiMapel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Mapel</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.namaMapel}>
                    {m.namaMapel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportAbsensiPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
            >
              {exportingKey === "absensi" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Absensi</span>
                </>
              )}
            </button>
          </div>

          {/* Card 2: Leger Nilai */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Leger Nilai Akademik
            </h3>
            <p className="text-xs text-slate-500">
              Format matriks lanskap seluruh nilai tugas, UH, UTS, UAS beserta total, rata-rata kelas, dan predikat.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <select
                value={selectedNilaiKelas}
                onChange={(e) => setSelectedNilaiKelas(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </select>

              <select
                value={selectedNilaiMapel}
                onChange={(e) => setSelectedNilaiMapel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
              >
                <option value="">Pilih Mapel</option>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.namaMapel}>
                    {m.namaMapel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportLegerPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
            >
              {exportingKey === "leger" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Leger Nilai</span>
                </>
              )}
            </button>
          </div>

          {/* Card 3: Agenda Mengajar */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Jurnal Agenda Mengajar Harian
            </h3>
            <p className="text-xs text-slate-500">
              Dokumen resmi jurnal mengajar harian guru untuk verifikasi kepala sekolah dan pengawas.
            </p>
            <button
              type="button"
              onClick={handleExportAgendaPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors mt-4"
            >
              {exportingKey === "agenda" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Jurnal Agenda</span>
                </>
              )}
            </button>
          </div>

          {/* Card 4: Bimbingan BK */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Catatan Bimbingan Guru Wali
            </h3>
            <p className="text-xs text-slate-500">
              Laporan penanganan kasus dan konseling siswa perwalian untuk arsip sekolah.
            </p>
            <button
              type="button"
              onClick={handleExportBimbinganPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors mt-4"
            >
              {exportingKey === "bimbingan" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Bimbingan Guru Wali</span>
                </>
              )}
            </button>
          </div>

          {/* Card 5: Riwayat Harian Absensi */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Riwayat Harian Absensi
            </h3>
            <p className="text-xs text-slate-500">
              Cetak laporan detail riwayat scan dan input absensi harian per tanggal dan kelas.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Tanggal</label>
                <input
                  type="date"
                  value={riwayatAbsensiTanggal}
                  onChange={(e) => setRiwayatAbsensiTanggal(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Kelas</label>
                <select
                  value={riwayatAbsensiKelas}
                  onChange={(e) => setRiwayatAbsensiKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportRiwayatAbsensiPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
            >
              {exportingKey === "riwayat_absensi" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Riwayat Absensi</span>
                </>
              )}
            </button>
          </div>

          {/* Card 6: Riwayat Input Nilai Akademik */}
          <div className="p-5 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-600" />
              Laporan Riwayat Input Nilai Akademik
            </h3>
            <p className="text-xs text-slate-500">
              Daftar riwayat seluruh input nilai tugas, UH, UTS, dan UAS per kelas dan mata pelajaran.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Kelas</label>
                <select
                  value={riwayatNilaiKelas}
                  onChange={(e) => setRiwayatNilaiKelas(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Kelas</option>
                  {kelasOptions.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Mapel</label>
                <select
                  value={riwayatNilaiMapel}
                  onChange={(e) => setRiwayatNilaiMapel(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-bold border rounded-lg bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 outline-none"
                >
                  <option value="">Semua Mapel</option>
                  {mapelList.map((m) => (
                    <option key={m.id} value={m.namaMapel}>
                      {m.namaMapel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportRiwayatNilaiPDF}
              disabled={exportingKey !== null}
              className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors"
            >
              {exportingKey === "riwayat_nilai" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Cetak PDF Riwayat Nilai</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
