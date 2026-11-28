/**
 * Safely parses JSON from API responses so plain-text / HTML server errors
 * (e.g. Vercel 500 FUNCTION_INVOCATION_FAILED or 504 Gateway Timeout) produce
 * clear, actionable error messages instead of "Unexpected token ... is not valid JSON".
 */
export async function parseApiJsonResponse<T = any>(res: Response): Promise<T> {
  const rawText = (await res.text()).trim();
  let parsed: any = null;

  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (parsed !== null) {
    if ((!res.ok || parsed?.status === "error") && parsed?.message) {
      throw new Error(parsed.message);
    }
    return parsed as T;
  }

  if (res.status === 504) {
    throw new Error(
      "Server AI membutuhkan waktu terlalu lama (Timeout 504). Silakan coba ulangi kembali atau periksa koneksi & kuota Gemini API."
    );
  }

  const snippet = rawText.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  throw new Error(
    `Server backend mengembalikan respon non-JSON (HTTP ${res.status}). Pastikan variabel GEMINI_API_KEY sudah diisi di Vercel Environment Variables dan lakukan Redeploy.${snippet ? ` (${snippet})` : ""}`
  );
}
