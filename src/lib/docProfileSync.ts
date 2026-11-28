import { Pengaturan } from "../types";

export interface SyncedDocumentProfile {
  pemerintah: string;
  instansiKemenag: string;
  namaSekolah: string;
  alamatSekolah: string;
  namaGuru: string;
  nipGuru: string;
  namaKepsek: string;
  nipKepsek: string;
  tempatTtd: string;
  tanggalHariIni: string;
  kotaTanggal: string;
  logoKiri: string;
  logoKanan: string;
}

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember"
];

export function formatTanggalIndonesia(date: Date = new Date()): string {
  const day = date.getDate();
  const month = BULAN_ID[date.getMonth()] || "Januari";
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function extractSyncedProfile(config: Pengaturan): SyncedDocumentProfile {
  const pemerintah = (config.Pemerintah || "KEMENTERIAN AGAMA REPUBLIK INDONESIA").trim();
  const instansiKemenag = (
    config.Instansi_Kemenag !== undefined
      ? config.Instansi_Kemenag
      : "KANTOR KEMENTERIAN AGAMA KABUPATEN"
  ).trim();
  const namaSekolah = (config.Nama_Sekolah || "MADRASAH IBTIDAIYAH NEGERI").trim();
  const alamatSekolah = (config.Alamat_Sekolah || "Jalan Pendidikan No. 1").trim();
  const namaGuru = (config.Nama_Guru || "Agus Arifien").trim();
  const nipGuru = (config.NIP_Guru || "-").trim();
  const namaKepsek = (config.Nama_Kepsek || "Kepala Madrasah / Sekolah").trim();
  const nipKepsek = (config.NIP_Kepsek || "-").trim();
  const tempatTtd = (config.Tempat_Tanda_Tangan || "Ciamis").trim();
  const tanggalHariIni = formatTanggalIndonesia();
  const kotaTanggal = `${tempatTtd}, ${tanggalHariIni}`;

  return {
    pemerintah,
    instansiKemenag,
    namaSekolah,
    alamatSekolah,
    namaGuru,
    nipGuru,
    namaKepsek,
    nipKepsek,
    tempatTtd,
    tanggalHariIni,
    kotaTanggal,
    logoKiri: config.Logo_Kiri || "",
    logoKanan: config.Logo_Kanan || ""
  };
}

export function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generates an official Kemenag / School Kop Surat HTML block using borderless table layout
 * that renders crisply in Browser Preview, A4 Print PDF, and Microsoft Word (.doc).
 */
export function buildOfficialKopSuratHtml(
  config: Pengaturan,
  overrides?: Partial<{
    pemerintah: string;
    instansiKemenag: string;
    namaSekolah: string;
    alamatSekolah: string;
    logoKiri: string;
    logoKanan: string;
  }>
): string {
  const base = extractSyncedProfile(config);
  const pemerintah = (overrides?.pemerintah ?? base.pemerintah).trim();
  const instansiKemenag = (overrides?.instansiKemenag ?? base.instansiKemenag).trim();
  const namaSekolah = (overrides?.namaSekolah ?? base.namaSekolah).trim();
  const alamatSekolah = (overrides?.alamatSekolah ?? base.alamatSekolah).trim();
  const logoKiri = overrides?.logoKiri !== undefined ? overrides.logoKiri : base.logoKiri;
  const logoKanan = overrides?.logoKanan !== undefined ? overrides.logoKanan : base.logoKanan;

  const leftLogoCell = logoKiri
    ? `<img src="${escapeHtml(logoKiri)}" alt="Logo Kemenag" width="64" height="64" class="kop-logo" style="max-height:68px; max-width:68px; width:auto; height:auto; object-fit:contain; display:inline-block;" />`
    : "";

  const rightLogoCell = logoKanan
    ? `<img src="${escapeHtml(logoKanan)}" alt="Logo Madrasah" width="64" height="64" class="kop-logo" style="max-height:68px; max-width:68px; width:auto; height:auto; object-fit:contain; display:inline-block;" />`
    : "";

  return `
<div class="kop-surat-resmi" data-synced-kop="true" style="margin-bottom: 16px; padding-bottom: 10px; border-bottom: 3px double #0f172a; page-break-inside: avoid;">
  <table class="kop-table ttd-table" style="width:100%; border:none; border-collapse:collapse; margin:0; background:transparent;">
    <tr style="background:transparent;">
      <td style="width:15%; border:none; text-align:center; vertical-align:middle; padding:2px 4px; background:transparent;">
        ${leftLogoCell}
      </td>
      <td style="width:70%; border:none; text-align:center; vertical-align:middle; padding:2px 6px; background:transparent; line-height:1.25;">
        ${pemerintah ? `<div style="font-size:11pt; font-weight:700; text-transform:uppercase; color:#0f172a; letter-spacing:0.4px;">${escapeHtml(pemerintah)}</div>` : ""}
        ${instansiKemenag ? `<div style="font-size:10.5pt; font-weight:700; text-transform:uppercase; color:#1e293b; letter-spacing:0.3px; margin-top:1px;">${escapeHtml(instansiKemenag)}</div>` : ""}
        ${namaSekolah ? `<div style="font-size:13.5pt; font-weight:800; text-transform:uppercase; color:#064e3b; letter-spacing:0.4px; margin-top:2px;">${escapeHtml(namaSekolah)}</div>` : ""}
        ${alamatSekolah ? `<div style="font-size:9pt; font-style:italic; color:#334155; margin-top:3px;">${escapeHtml(alamatSekolah)}</div>` : ""}
      </td>
      <td style="width:15%; border:none; text-align:center; vertical-align:middle; padding:2px 4px; background:transparent;">
        ${rightLogoCell}
      </td>
    </tr>
  </table>
</div>`.trim();
}

/**
 * Generates an official 2-column borderless signature block (Kepala Madrasah/Sekolah & Guru).
 */
export function buildOfficialSignatureHtml(
  config: Pengaturan,
  overrides?: Partial<{
    namaKepsek: string;
    nipKepsek: string;
    namaGuru: string;
    nipGuru: string;
    kotaTanggal: string;
    leftRole: string;
    rightRole: string;
  }>
): string {
  const base = extractSyncedProfile(config);
  const namaKepsek = (overrides?.namaKepsek ?? base.namaKepsek).trim();
  const nipKepsek = (overrides?.nipKepsek ?? base.nipKepsek).trim();
  const namaGuru = (overrides?.namaGuru ?? base.namaGuru).trim();
  const nipGuru = (overrides?.nipGuru ?? base.nipGuru).trim();
  const kotaTanggal = (overrides?.kotaTanggal ?? base.kotaTanggal).trim();
  const leftRole = overrides?.leftRole || "Kepala Madrasah / Sekolah,";
  const rightRole = overrides?.rightRole || "Guru Mata Pelajaran,";

  return `
<div class="pengesahan-resmi" data-synced-signature="true" style="margin-top: 28px; page-break-inside: avoid;">
  <table class="ttd-table signature-table" style="width:100%; border:none; border-collapse:collapse; margin-top:12px; background:transparent;">
    <tr style="background:transparent;">
      <td style="width:50%; border:none; text-align:center; vertical-align:top; padding:4px 12px; font-size:10.5pt; color:#0f172a; background:transparent;">
        <div>Mengetahui,</div>
        <div style="margin-bottom:58px;">${escapeHtml(leftRole)}</div>
        <div style="font-weight:700; text-decoration:underline;">${escapeHtml(namaKepsek)}</div>
        <div style="font-size:9.5pt; margin-top:2px;">NIP. ${escapeHtml(nipKepsek || "-")}</div>
      </td>
      <td style="width:50%; border:none; text-align:center; vertical-align:top; padding:4px 12px; font-size:10.5pt; color:#0f172a; background:transparent;">
        <div>${escapeHtml(kotaTanggal)}</div>
        <div style="margin-bottom:58px;">${escapeHtml(rightRole)}</div>
        <div style="font-weight:700; text-decoration:underline;">${escapeHtml(namaGuru)}</div>
        <div style="font-size:9.5pt; margin-top:2px;">NIP. ${escapeHtml(nipGuru || "-")}</div>
      </td>
    </tr>
  </table>
</div>`.trim();
}

/**
 * Cleans stray AI print buttons/logo placeholders and prepends the live official Kop Surat
 * if not already present in the document HTML.
 */
export function composeDocumentWithOfficialKop(
  bodyHtml: string,
  config: Pengaturan,
  kopOverrides?: Partial<{
    pemerintah: string;
    instansiKemenag: string;
    namaSekolah: string;
    alamatSekolah: string;
    logoKiri: string;
    logoKanan: string;
  }>
): string {
  if (!bodyHtml) return "";
  let clean = bodyHtml
    .replace(/\[\s*LOGO[^\n\]]*\]/gi, "")
    .replace(/\[\s*Gambar Logo[^\n\]]*\]/gi, "")
    .replace(/<button[^>]*>.*?cetak.*?<\/button>/gi, "")
    .replace(/<a[^>]*>.*?cetak.*?<\/a>/gi, "")
    .replace(/🖨️?\s*Cetak\s*Dokumen/gi, "")
    .replace(/🖨️/g, "")
    .trim();

  if (clean.includes('data-synced-kop="true"')) {
    return clean;
  }

  const kopHtml = buildOfficialKopSuratHtml(config, kopOverrides);
  return `${kopHtml}\n${clean}`;
}
