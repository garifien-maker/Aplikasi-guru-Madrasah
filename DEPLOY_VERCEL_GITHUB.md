# Panduan Deploy Aplikasi ke Vercel via GitHub

Konfigurasi deployment Vercel sudah disiapkan di proyek ini (`vercel.json`, `api/index.ts`, `.vercelignore`, dan `.github/workflows/ci.yml`) sehingga baik **Frontend React/Vite** maupun seluruh **Backend API (`/api/*`)** dapat berjalan otomatis di Vercel.

---

## 1. Push Proyek ke GitHub

1. Buat repository baru di [GitHub](https://github.com/new) (bisa Public atau Private, jangan centang README/gitignore agar kosong).
2. Jalankan perintah berikut di terminal folder proyek Anda:

```bash
git init
git add .
git commit -m "Setup aplikasi dan konfigurasi deployment Vercel"
git branch -M main
git remote add origin https://github.com/USERNAME_GITHUB/NAMA_REPO.git
git push -u origin main
```

> Catatan keamanan: File `.env` otomatis diabaikan oleh `.gitignore` sehingga rahasia API key tidak ikut ter-push ke GitHub.

---

## 2. Import Repository ke Vercel

1. Buka [vercel.com/new](https://vercel.com/new) dan login menggunakan akun GitHub Anda.
2. Pilih repository GitHub yang baru saja di-push lalu klik **Import**.
3. Pastikan pengaturan proyek berikut terdeteksi otomatis dari `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npx vite build`
   - **Output Directory**: `dist`

---

## 3. Tambahkan Environment Variables di Vercel

Sebelum klik **Deploy**, buka bagian **Environment Variables** (atau nanti di **Settings → Environment Variables**) dan masukkan variabel berikut:

### Wajib (Fitur AI & Login Admin)
| Key | Nilai | Keterangan |
|---|---|---|
| `GEMINI_API_KEY` | API key dari Google AI Studio | Wajib agar seluruh Generator Perangkat Ajar AI, Soal AI, dan Asisten AI berfungsi |
| `AUTH_USERNAME` | `agusarifien.madrasahebat.com` | Username login admin fallback |
| `AUTH_PASSWORD` | Password aman pilihan Anda | Password login admin fallback |

### Konfigurasi Firebase (Opsional jika ingin mengganti project Firebase)
Jika ingin memakai project Firebase sendiri, tambahkan seluruh variabel berikut (nilai diambil dari Firebase Console → Project Settings → Your Apps):
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_DATABASE_ID` (isi `(default)` jika memakai database default, atau nama database Firestore Anda)
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

4. Klik **Deploy** dan tunggu hingga proses build selesai.

---

## 4. Tambahkan Domain Vercel ke Firebase Authorized Domains

Agar **Login dengan Google** tidak mengalami error `auth/unauthorized-domain`:
1. Buka **Firebase Console** → pilih project Anda → **Authentication** → **Settings** → **Authorized domains**.
2. Klik **Add domain**, lalu masukkan domain Vercel Anda (misal: `nama-aplikasi.vercel.app`) serta custom domain jika digunakan (misal: `agusarifien.madrasahebat.com`).

---

## 5. Auto-Deploy Setiap Update

Setelah terhubung, setiap kali Anda menjalankan `git push origin main` ke GitHub:
- **GitHub Actions** otomatis memeriksa TypeScript (`npm run lint`) dan build (`npm run build`).
- **Vercel** otomatis men-deploy versi terbaru ke production dalam 1–2 menit.
