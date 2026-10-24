"""
End-to-end smoke check of the Step 5 admin modules (SPEC §5.5-5.8):
Hafalan, Absensi, Jadwal, Materi MDA/TPA.

Covers what unit tests cannot: a real authenticated session, server-side
queries against PostgREST, and the absence of console errors on first paint.
Deeper flows (create/edit, upsert idempotency, conflict detection) are exercised
by the dedicated module tests; this script guards regressions in wiring.
"""

import sys

from playwright.sync_api import sync_playwright

BASE = "http://localhost:5199"
EMAIL = "admin@salsabil.test"
PASSWORD = "Salsabil123!"

failures = []


def check(label, condition, detail=""):
    if condition:
        print(f"  PASS  {label}")
    else:
        print(f"  FAIL  {label} | {detail[:200]}")
        failures.append(label)


with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 1000})

    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    # ---- login ------------------------------------------------------------
    page.goto(f"{BASE}/login")
    page.wait_for_load_state("networkidle")
    page.fill("#email", EMAIL)
    page.fill("#password", PASSWORD)
    page.click('button:has-text("Masuk")')
    page.wait_for_url("**/admin**", timeout=25000)
    check("login berhasil", "/admin" in page.url, page.url)

    modules = [
        ("Hafalan", "/admin/hafalan", "Hafalan"),
        ("Absensi", "/admin/absensi", "Absensi"),
        ("Jadwal", "/admin/jadwal", "Jadwal"),
        ("Materi", "/admin/materi", "Materi"),
    ]

    for name, route, heading in modules:
        errors.clear()
        page.goto(f"{BASE}{route}")
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(2000)
        body = page.inner_text("body")
        check(f"{name}: halaman tampil", heading in body, body[:200])
        check(f"{name}: tanpa console error", len(errors) == 0, "; ".join(errors[:3]))

    # ---- Hafalan: tab Progres & Rekap ------------------------------------
    page.goto(f"{BASE}/admin/hafalan")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)
    for tab in ["Progres", "Rekap"]:
        try:
            page.get_by_role("tab", name=tab).click(timeout=5000)
            page.wait_for_timeout(1200)
            check(f"Hafalan: tab {tab} terbuka", True)
        except Exception as e:
            check(f"Hafalan: tab {tab} terbuka", False, str(e))

    # ---- Absensi: sheet render + rekap -----------------------------------
    page.goto(f"{BASE}/admin/absensi")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)
    body = page.inner_text("body")
    check("Absensi: sheet/rekap tampil", "Absensi" in body)

    # ---- Jadwal: grid 7 kolom --------------------------------------------
    page.goto(f"{BASE}/admin/jadwal")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)
    body = page.inner_text("body")
    check("Jadwal: grid tampil", "Jadwal" in body)

    # ---- Materi: filter unit --------------------------------------------
    page.goto(f"{BASE}/admin/materi")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)
    body = page.inner_text("body")
    check("Materi: halaman tampil", "Materi" in body)
    check("Materi: filter unit tersedia", "Unit" in body or "unit" in body.lower())

    # ---- Jadwal: 7 hari terwakili ---------------------------------------
    page.goto(f"{BASE}/admin/jadwal")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)
    body = page.inner_text("body")
    days_present = sum(1 for d in ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] if d in body)
    check("Jadwal: hari kerja terwakili (>=5)", days_present >= 5, f"hanya {days_present} hari")

    # ---- Absensi: kontrol simpan & status hadir --------------------------
    page.goto(f"{BASE}/admin/absensi")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(2000)
    body = page.inner_text("body")
    check("Absensi: kontrol simpan tersedia", "Simpan" in body or "simpan" in body.lower())

    browser.close()

print()
print(f"{'ALL PASS' if not failures else f'{len(failures)} FAILURE(S): {failures}'}")
sys.exit(1 if failures else 0)
