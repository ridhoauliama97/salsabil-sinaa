# Plan: Prerendered Shell for Issue #16 (halaman listing bergambar)

**Date:** 2026-10-24
**Status:** Partially done — app shell inlined; full SSG follow-up pending.
**Issue:** #16 (Perf: /berita, /kegiatan, /galeri 79–82)

## Tujuan
Mendorong LCP ketiga halaman listing bergambar dari ~81 ke ≥90 (mobile, produksi).

## Apa yang sudah dikerjakan (step ini)
- Inlined app shell (header + skip link + main placeholder) ke dalam `#root` di `index.html`.
- React (createRoot) menggantinya saat mount; CLS tetap 0 (Lighthouse lokal: CLS 0).
- Lighthouse lokal /berita: Perf 90, FCP 1.8s, LCP 3.3s (data fetch masih jadi LCP).

## Apa yang belum (follow-up)
1. **SSG first page data**: fetch halaman 1 berita/kegiatan/galeri saat build, bake ke HTML, hydrate. Butuh Vite SSR/prerender plugin atau script build-time. Ini lever utama untuk LCP.
2. **Preload hint** untuk foto kartu pertama (jika URL diketahui saat build).
3. **Verifikasi produksi** (cloud unpause dulu) dengan Lighthouse mobile sebenarnya.

## Risiko
- Hydration/CLS jika markup shell ≠ React output. Mitigasi: shell memakai kelas Tailwind yang sama; createRoot (bukan hydrate) menghindari mismatch error.
- Drift: shell harus di-sync manual saat header berubah. Mitigasi: komentar di index.html + test visual.

## Langkah berikutnya
- Unpause cloud project (#2) agar bisa ukur produksi.
- Implement SSG dengan vite-plugin-prerender atau custom build script.
- Re-run Lighthouse mobile produksi, target Perf ≥90 di ketiga halaman.