-- 0019_step6_seed.sql — seed data for Step 6: Keuangan (SPP), Tagihan, PPDB
-- (SPEC §5.11, §5.12).
--
-- Migration 0007 created the finance tables but nothing ever seeded them, so
-- the Keuangan and Tagihan screens would open empty. This adds a realistic fee
-- structure, SPP invoices for the previous and current month, a mix of paid /
-- partially paid / unpaid bills (so the arrears view has content), and one
-- accepted PPDB applicant ready for the conversion demo.
--
-- Idempotent: fee types guard on their code, invoices on the
-- (santri, jenis biaya, periode) natural key, payments on whether the previous
-- month already has any payment, and admissions on the registration number.
-- Periods are relative to `current_date` so the demo stays current whenever the
-- migration is applied.
--
-- Like every other seed here, a self-check block at the end fails the migration
-- loudly when a join key stops matching, instead of silently seeding zero rows.

-- ---------------------------------------------------------------------------
-- Jenis biaya (fee_types)
--
-- One monthly SPP per unit plus three shared one-off/annual charges. The unit
-- code is joined on the units table; the shared rows join to nothing (null).
-- ---------------------------------------------------------------------------

insert into public.fee_types (code, name, description, amount, frequency, unit_id, is_active)
select v.code, v.name, v.description, v.amount, v.frequency, u.id, true
from (values
  ('SPP-RA',      'SPP RA',           'SPP bulanan santri RA',            250000::bigint, 'bulanan', 'RA'::text),
  ('SPP-TPA',     'SPP TPA',          'SPP bulanan santri TPA',           200000::bigint, 'bulanan', 'TPA'::text),
  ('SPP-MDA',     'SPP MDA',          'SPP bulanan santri MDA',           225000::bigint, 'bulanan', 'MDA'::text),
  ('PENDAFTARAN', 'Pendaftaran',      'Biaya pendaftaran santri baru',    150000::bigint, 'sekali',  null),
  ('SERAGAM',     'Seragam',          'Seragam dan perlengkapan belajar', 350000::bigint, 'sekali',  null),
  ('KEGIATAN',    'Kegiatan Tahunan', 'Iuran kegiatan dan class meeting', 100000::bigint, 'tahunan', null)
) as v(code, name, description, amount, frequency, unit_code)
left join public.units u on u.code = v.unit_code
where not exists (select 1 from public.fee_types ft where ft.code = v.code);

-- ---------------------------------------------------------------------------
-- Tagihan SPP: bulan lalu + bulan ini, untuk seluruh santri aktif
--
-- Jatuh tempo tanggal 10 (periode + 9 hari). Santri yang sudah lulus atau
-- nonaktif tidak ikut ditagih.
-- ---------------------------------------------------------------------------

insert into public.invoices
  (invoice_number, student_id, fee_type_id, academic_year_id, period, amount, due_date)
select
  'INV-' || to_char(p.period, 'YYYYMM') || '-' || s.nis || '-' || ft.code,
  s.id,
  ft.id,
  s.academic_year_id,
  p.period,
  ft.amount,
  p.period + 9
from public.students s
join public.classes c on c.id = s.class_id
join public.fee_types ft on ft.unit_id = c.unit_id and ft.frequency = 'bulanan' and ft.is_active
cross join (values
  ((date_trunc('month', current_date) - interval '1 month')::date),
  (date_trunc('month', current_date)::date)
) as p(period)
where s.status = 'aktif'
  and not exists (
    select 1 from public.invoices i
    where i.student_id = s.id and i.fee_type_id = ft.id and i.period = p.period
  );

-- ---------------------------------------------------------------------------
-- Pembayaran: campuran lunas / sebagian / belum
--
-- Pola per urutan tagihan bulan lalu: urutan habis dibagi 3 dibayar penuh
-- (transfer), sisanya separuh (tunai), kecuali yang habis dibagi 3 bersisa 2
-- yang sengaja dibiarkan belum dibayar — itulah daftar tunggakan.
--
-- Insert dibatalkan seluruhnya bila tagihan bulan lalu sudah punya pembayaran
-- apa pun, supaya menjalankan ulang migration tidak mengubah tagihan "belum"
-- menjadi sebagian.
-- ---------------------------------------------------------------------------

with previous_month as (
  select i.id, i.amount, row_number() over (order by i.invoice_number) as rn
  from public.invoices i
  where i.period = (date_trunc('month', current_date) - interval '1 month')::date
)
insert into public.payments (invoice_id, amount, method, paid_at, reference, notes)
select
  m.id,
  case when m.rn % 3 = 0 then m.amount else m.amount / 2 end,
  case when m.rn % 3 = 0
    then 'transfer'::public.payment_method
    else 'tunai'::public.payment_method
  end,
  -- row_number() is bigint and `date + bigint` has no operator (42883); cast to int.
  ((date_trunc('month', current_date) - interval '1 month')::date + ((m.rn % 5) + 3)::int)::timestamptz,
  'SEED-' || to_char(current_date, 'YYYYMM') || '-' || lpad(m.rn::text, 3, '0'),
  'Data contoh pembayaran SPP.'
from previous_month m
where m.rn % 3 <> 2
  and not exists (
    select 1
    from public.payments p
    join public.invoices i on i.id = p.invoice_id
    where i.period = (date_trunc('month', current_date) - interval '1 month')::date
  );

-- ---------------------------------------------------------------------------
-- PPDB: satu pendaftar berstatus diterima yang belum dikonversi
--
-- Bahan demo tombol "Jadikan Santri" di modul PPDB (SPEC §5.12).
-- ---------------------------------------------------------------------------

insert into public.admissions
  (registration_number, full_name, nickname, gender, birth_place, birth_date,
   previous_school, unit_id, guardian_name, guardian_phone, guardian_email,
   address, notes, status)
select 'REQ-2026-004', 'Aisyah Nur Rahma', 'Aisyah', 'P', 'Bogor', date '2018-05-09',
       'TK Bina Insani', u.id, 'Dewi Haryanti', '081212340004', 'dewi.h@contoh.id',
       'Jl. Kenari No. 8', 'Sudah diterima, menunggu konversi ke santri.',
       'diterima'::public.admission_status
from public.units u
where u.code = 'RA'
on conflict (registration_number) do nothing;

-- ---------------------------------------------------------------------------
-- Self-check
-- ---------------------------------------------------------------------------

do $$
declare
  v_fee_types int;
  v_invoices int;
  v_payments int;
  v_arrears int;
  v_admissions int;
begin
  select count(*) into v_fee_types from public.fee_types;
  select count(*) into v_invoices from public.invoices;
  select count(*) into v_payments from public.payments;
  select count(*) into v_arrears from public.invoices where status <> 'lunas';
  select count(*) into v_admissions from public.admissions;

  if v_fee_types < 6 then
    raise exception 'Seed 0019: expected at least 6 fee types, found %', v_fee_types;
  end if;

  if v_invoices < 34 then
    raise exception
      'Seed 0019: expected at least 34 invoices (17 active Santri x 2 months), found % — do the 0012 seeds exist?', v_invoices;
  end if;

  if v_payments < 10 then
    raise exception 'Seed 0019: expected at least 10 payments, found %', v_payments;
  end if;

  if v_arrears < 20 then
    raise exception
      'Seed 0019: expected at least 20 outstanding invoices for the arrears demo, found %', v_arrears;
  end if;

  if v_admissions < 4 then
    raise exception 'Seed 0019: expected at least 4 PPDB admissions, found %', v_admissions;
  end if;
end;
$$;
