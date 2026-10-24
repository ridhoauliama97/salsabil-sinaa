# Bug Analysis Design — Rumah Tahfiz Qur'an Salsabil Sinaa

**Date:** 2026-10-24
**Branch:** `bugs` → merged to `main` (439da6b)
**Status:** Analysis complete; fixes in progress (step by step)

## 1. Konteks

Proyek MIS sekolah (RA/TPA/MDA). Step 1–8 selesai. Gate `npm run verify` (lint → typecheck → test → build) hijau. Semua halaman publik (8) dan admin (18) tidak menghasilkan `console.error`/`pageerror` saat di-sweep lokal dengan sesi admin.

## 2. Temuan

### 2.1 Bug tracked (GitHub issues) yang masih open
- **#2** Live-probe Step 5 queries ke cloud — bloker: project cloud `krnzemnhialpyefqyzfh` paused. 53 bentuk query lulus di PostgREST lokal.
- **#16** Perf halaman listing bergambar (Berita/Kegiatan/Galeri) 79–82 — tuas 1 selesai, sisa tuas 2 (prerender shell).

### 2.2 Bug/risiko laten (belum tracked)
1. **Cloud project paused (operasional)** — login produksi mati sampai unpause.
2. **Favicon JPEG** — `public/logo.jpg` (150×150) dipakai sebagai favicon; SVG lebih ideal untuk tab beresolusi tinggi.
3. **Uploaded content images tanpa `srcset`** — exception terdokumentasi (Supabase Storage transforms berbayar; kompresi client-side via `compressImage`).
4. **Absensi roster tidak di-virtualisasi** — exception terdokumentasi (unbounded by design).
5. **E2E smoke dangkal** — `e2e-step5.py` hanya cek load + no console error + tab terbuka; deep interactions belum di-cover otomatis.
6. **OG/apple-touch-icon 150×150** — idealnya ≥180×180.

### 2.3 Yang sudah diperbaiki (konteks)
Issue #1 (pgTAP), #3 (e2e Step 5), #4 (filter halaqah), #9 (logo), #10–#14 (dropdown ambigu) — closed. Keputusan Step 6/7/8 terdokumentasi di AGENTS.md.

## 3. Pendekatan yang dipilih

Lakukan rekomendasi secara bertahap, mulai dari yang paling kecil/aman:

1. **SVG favicon** (kecil, aman) — buat mark SVG dari logo, ganti `index.html` favicon link.
2. **Deep-interaction e2e** (sedang) — perluas `e2e-step5.py` dengan create/edit/upsert/conflict.
3. **Cloud unpause** (operasional) — coba via management API; jika gagal, panduan manual.
4. **Tuas 2 #16 prerender shell** (besar) — desain + implementasi prerender header+hero ke `index.html`.

## 4. Non-goals
- Tidak mengubah skema DB atau RLS.
- Tidak menambah modul baru (di luar 17 modul yang ada).
- Tidak menurunkan gate `npm run verify`.