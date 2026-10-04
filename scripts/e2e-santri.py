"""
End-to-end check of the Data Santri module (SPEC §5.2).

Covers what unit tests cannot: RLS through a real session, the server-side
filter/sort/pagination queries against PostgREST, and the create + validation flow.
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

    # ---- list ------------------------------------------------------------
    page.goto(f"{BASE}/admin/santri")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(1500)

    body = page.inner_text("body")
    check("judul modul tampil", "Data Santri" in body)
    check("baris seed tampil", "Ahmad Rizky Ramadhan" in body, body[:200])
    check("total 21 data terbaca", "dari 21 data" in body, body[-200:])
    check("pagination server-side aktif", "1 / 3" in body, body[-200:])

    # ---- unit filter -----------------------------------------------------
    page.locator("#filter-unit").click()
    page.wait_for_timeout(500)
    page.get_by_role("option", name="MDA", exact=True).click()
    page.wait_for_timeout(1500)
    mda = page.inner_text("body")
    check("filter MDA menyaring", "Panji Prasetyo" in mda, mda[:200])
    check("Santri RA tersaring keluar", "Ahmad Rizky Ramadhan" not in mda)
    check("jumlah ikut terfilter", "dari 8 data" in mda, mda[-200:])

    page.locator("#filter-unit").click()
    page.wait_for_timeout(500)
    page.get_by_role("option", name="Semua unit").click()
    page.wait_for_timeout(1200)

    # ---- status filter ---------------------------------------------------
    page.locator("#filter-status").click()
    page.wait_for_timeout(500)
    page.get_by_role("option", name="Lulus", exact=True).click()
    page.wait_for_timeout(1500)
    status_body = page.inner_text("body")
    check("filter status Lulus menyaring", "dari 3 data" in status_body, status_body[-200:])

    page.locator("#filter-status").click()
    page.wait_for_timeout(500)
    page.get_by_role("option", name="Semua status").click()
    page.wait_for_timeout(1200)

    # ---- search ----------------------------------------------------------
    page.get_by_placeholder("Cari santri…").fill("Zahra")
    page.wait_for_timeout(1800)
    s = page.inner_text("body")
    check("pencarian menemukan Zahra", "Zahra Lestari" in s)
    check("hasil lain tersaring", "Panji Prasetyo" not in s)
    check("total ikut 1", "dari 1 data" in s, s[-200:])

    page.get_by_placeholder("Cari santri…").fill("")
    page.wait_for_timeout(1500)

    # ---- sorting ---------------------------------------------------------
    page.locator("thead th").filter(has_text="NIS").locator("button").first.click()
    page.wait_for_timeout(1500)
    first_nis = page.locator("tbody tr").first.inner_text()
    check("sorting NIS asc puts 001 first", "001" in first_nis, first_nis[:80])

    # ---- create ----------------------------------------------------------
    page.get_by_role("button", name="Tambah Santri").first.click()
    page.wait_for_timeout(800)
    page.fill("#new-nis", "999")
    page.fill("#new-full_name", "Uji Coba Santri")
    page.get_by_role("button", name="Simpan", exact=True).click()
    page.wait_for_timeout(2500)
    after = page.inner_text("body")
    check("Santri baru tersimpan", "Uji Coba Santri" in after or "dari 22 data" in after, after[:250])

    # ---- validation ------------------------------------------------------
    page.get_by_role("button", name="Tambah Santri").first.click()
    page.wait_for_timeout(800)
    page.get_by_role("button", name="Simpan", exact=True).click()
    page.wait_for_timeout(800)
    invalid = page.inner_text("body")
    check("validasi memblokir submit kosong", "minimal 3 karakter" in invalid, invalid[:250])
    page.get_by_role("button", name="Batal", exact=True).click()
    page.wait_for_timeout(600)

    # ---- detail dialog with wali ----------------------------------------
    page.get_by_placeholder("Cari santri…").fill("Zahra")
    page.wait_for_timeout(1800)
    page.locator('button[aria-label^="Lihat detail"]').first.click()
    page.wait_for_timeout(2000)
    detail = page.inner_text("body")
    check("detail memuat nama wali", "Popon Aisyah" in detail, detail[-400:])
    check("detail menampilkan unit", "Madrasah Diniyah Awaliyah" in detail)

    page.screenshot(path="_e2e_santri.png", full_page=True)

    print("\nconsole errors:", len(errors))
    for e in errors[:6]:
        print("   ", e[:180])

    browser.close()

print()
if failures:
    print(f"FAILED {len(failures)}: {failures}")
    sys.exit(1)
print("All E2E checks passed.")