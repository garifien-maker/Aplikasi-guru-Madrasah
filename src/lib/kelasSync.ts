import { Kelas } from "../types";

/**
 * Merges registered master classes (Kelola Kelas) with any legacy class names found in
 * connected collections (Siswa, Jadwal, Absensi, Nilai, Agenda, Bimbingan), returning a
 * deduplicated and naturally sorted array of class names.
 */
export function mergeKelasOptions(
  kelasList: Kelas[] = [],
  ...extraCollections: Array<Array<{ kelas?: string }> | undefined>
): string[] {
  const unique = new Map<string, string>();

  // Prioritize canonical names from master kelasList first
  kelasList.forEach((k) => {
    const trimmed = (k.namaKelas || "").trim();
    if (trimmed) {
      const key = trimmed.toLowerCase();
      if (!unique.has(key)) {
        unique.set(key, trimmed);
      }
    }
  });

  // Include any legacy class names already referenced in connected records
  extraCollections.forEach((items) => {
    if (!items) return;
    items.forEach((item) => {
      const trimmed = (item?.kelas || "").trim();
      if (trimmed) {
        const key = trimmed.toLowerCase();
        if (!unique.has(key)) {
          unique.set(key, trimmed);
        }
      }
    });
  });

  return Array.from(unique.values()).sort((a, b) =>
    a.localeCompare(b, "id", { numeric: true, sensitivity: "base" })
  );
}
