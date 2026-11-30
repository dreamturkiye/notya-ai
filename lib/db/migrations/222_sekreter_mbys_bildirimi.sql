-- 222 — SEKRETER-01 (Kaan, 2026-11-30): per-doctor switch "MBYS bildirimini benim adıma yapabilir" + the daily MBYS list.
--
-- 1) personel.mbys_bildirim — the doctor's switch, per staff row (one row = one doctor × one staff member). Default OFF.
--    Honoured on the server only for rol = 'sekreter' (lib/enabiz/mbys/yetki.ts). When ON, that secretary may fill the
--    full MBYS package (identity + muayene + tanılar) and run "Muayeneyi Bildir" for THAT doctor only. When OFF,
--    nothing changes from before this migration.
-- 2) mbys_aktarimlar — one status row per visit AND item (kalem: muayene / recete / rapor / epikriz / usg / gebe), so the
--    daily list can track every item that goes to MBYS / e-Nabız. Adds the 'hata' status (+ a short reason) and who
--    set the status (yapan_id = auth user id, yapan_rol). Existing rows are all kalem = 'muayene'.
--    The old unique (doctor_id, note_id) is replaced by unique (doctor_id, note_id, kalem).
-- 3) mbys_bildirim_gunlugu — the existing append-only MBYS audit trail gets the actor (yapan_id, yapan_rol), the item
--    (kalem) and a new event 'durum_degisti' (status set from the daily list; durum column). payload_hash stays
--    mandatory for the bildirim events and is optional for 'durum_degisti'.
-- 4) personel_rol_gecmisi — the switch change is logged ('mbys_yetkisi_degisti', eski_mbys / yeni_mbys); the direct-
--    change trigger logs it too.
--
-- RLS: unchanged model. Staff reach MBYS data through the API only (service role + application checks, the same as
-- asistan in 172); the restrictive hasta_izolasyon policies on mbys_aktarimlar / mbys_bildirim_gunlugu stay in force.
-- A staff member cannot flip her own switch: personel has only `personel_own_row` (SELECT) for her (008).
--
-- No production data is changed. ADDITIVE except the unique-constraint swap in (2). Idempotent.

-- ── 1) the switch ────────────────────────────────────────────────────────────────────────────────────
alter table public.personel add column if not exists mbys_bildirim boolean not null default false;

-- ── 2) mbys_aktarimlar: per item, 'hata', actor ─────────────────────────────────────────────────────
alter table public.mbys_aktarimlar add column if not exists kalem text not null default 'muayene';
alter table public.mbys_aktarimlar add column if not exists hata_notu text;
alter table public.mbys_aktarimlar add column if not exists hata_at timestamptz;
alter table public.mbys_aktarimlar add column if not exists yapan_id uuid;
alter table public.mbys_aktarimlar add column if not exists yapan_rol text;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.mbys_aktarimlar'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%durum%' or pg_get_constraintdef(oid) ilike '%kalem%' or pg_get_constraintdef(oid) ilike '%yapan_rol%' or pg_get_constraintdef(oid) ilike '%hata_notu%')
  loop
    execute format('alter table public.mbys_aktarimlar drop constraint %I', c.conname);
  end loop;
  alter table public.mbys_aktarimlar add constraint mbys_aktarimlar_durum_check check (durum in ('onaylandi', 'aktarildi', 'kaydedildi', 'hata'));
  alter table public.mbys_aktarimlar add constraint mbys_aktarimlar_kalem_check check (kalem in ('muayene', 'recete', 'rapor', 'epikriz', 'usg', 'gebe'));
  alter table public.mbys_aktarimlar add constraint mbys_aktarimlar_yapan_rol_check check (yapan_rol is null or yapan_rol in ('doktor', 'sekreter', 'asistan', 'hasta_danismani'));
  alter table public.mbys_aktarimlar add constraint mbys_aktarimlar_hata_notu_check check (hata_notu is null or char_length(hata_notu) <= 200);
end $$;

create unique index if not exists mbys_aktarimlar_not_kalem_key on public.mbys_aktarimlar (doctor_id, note_id, kalem);
alter table public.mbys_aktarimlar drop constraint if exists mbys_aktarimlar_doctor_id_note_id_key;

-- ── 3) mbys_bildirim_gunlugu: actor, item, status events ────────────────────────────────────────────
alter table public.mbys_bildirim_gunlugu add column if not exists yapan_id uuid;
alter table public.mbys_bildirim_gunlugu add column if not exists yapan_rol text;
alter table public.mbys_bildirim_gunlugu add column if not exists kalem text not null default 'muayene';
alter table public.mbys_bildirim_gunlugu add column if not exists durum text;
alter table public.mbys_bildirim_gunlugu alter column payload_hash drop not null;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.mbys_bildirim_gunlugu'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%olay%' or pg_get_constraintdef(oid) ilike '%yapan_rol%' or pg_get_constraintdef(oid) ilike '%kalem%' or pg_get_constraintdef(oid) ilike '%durum%')
  loop
    execute format('alter table public.mbys_bildirim_gunlugu drop constraint %I', c.conname);
  end loop;
  alter table public.mbys_bildirim_gunlugu add constraint mbys_bildirim_gunlugu_olay_check check (olay in ('onaylandi', 'devredildi', 'devir_basarisiz', 'durum_degisti'));
  alter table public.mbys_bildirim_gunlugu add constraint mbys_bildirim_gunlugu_yapan_rol_check check (yapan_rol is null or yapan_rol in ('doktor', 'sekreter', 'asistan', 'hasta_danismani'));
  alter table public.mbys_bildirim_gunlugu add constraint mbys_bildirim_gunlugu_kalem_check check (kalem in ('muayene', 'recete', 'rapor', 'epikriz', 'usg', 'gebe'));
  alter table public.mbys_bildirim_gunlugu add constraint mbys_bildirim_gunlugu_durum_check check (durum is null or durum in ('aktarildi', 'kaydedildi', 'hata'));
  -- the bildirim events keep their fingerprint; only a status event may go without one
  alter table public.mbys_bildirim_gunlugu add constraint mbys_bildirim_gunlugu_ozet_zorunlu check (olay = 'durum_degisti' or payload_hash is not null);
end $$;

-- ── 4) personel_rol_gecmisi: log the switch ──────────────────────────────────────────────────────────
alter table public.personel_rol_gecmisi add column if not exists eski_mbys boolean;
alter table public.personel_rol_gecmisi add column if not exists yeni_mbys boolean;
alter table public.personel_rol_gecmisi drop constraint if exists personel_rol_gecmisi_olay_check;
alter table public.personel_rol_gecmisi add constraint personel_rol_gecmisi_olay_check
  check (olay in ('davet', 'rol_degisti', 'aktiflik_degisti', 'kaldirildi', 'mbys_yetkisi_degisti'));

create or replace function public.personel_rol_denetim() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and (new.rol is distinct from old.rol) then
    insert into public.personel_rol_gecmisi (doktor_id, personel_id, personel_email, olay, eski_rol, yeni_rol, yapan_id, kaynak)
    values (new.doktor_id, new.id, new.email, 'rol_degisti', old.rol, new.rol, auth.uid(), 'dogrudan');
  elsif tg_op = 'UPDATE' and (new.aktif is distinct from old.aktif) then
    insert into public.personel_rol_gecmisi (doktor_id, personel_id, personel_email, olay, eski_aktif, yeni_aktif, yapan_id, kaynak)
    values (new.doktor_id, new.id, new.email, 'aktiflik_degisti', old.aktif, new.aktif, auth.uid(), 'dogrudan');
  elsif tg_op = 'UPDATE' and (new.mbys_bildirim is distinct from old.mbys_bildirim) then
    insert into public.personel_rol_gecmisi (doktor_id, personel_id, personel_email, olay, eski_mbys, yeni_mbys, yapan_id, kaynak)
    values (new.doktor_id, new.id, new.email, 'mbys_yetkisi_degisti', old.mbys_bildirim, new.mbys_bildirim, auth.uid(), 'dogrudan');
  elsif tg_op = 'DELETE' then
    insert into public.personel_rol_gecmisi (doktor_id, personel_id, personel_email, olay, eski_rol, yapan_id, kaynak)
    values (old.doktor_id, old.id, old.email, 'kaldirildi', old.rol, auth.uid(), 'dogrudan');
  end if;
  return coalesce(new, old);
end $$;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('222', '222_sekreter_mbys_bildirimi.sql', null, now(), false,
  'SEKRETER-01: personel.mbys_bildirim switch; mbys_aktarimlar per item (kalem) + hata + actor; mbys_bildirim_gunlugu actor + durum_degisti; personel_rol_gecmisi mbys_yetkisi_degisti')
on conflict (version) do nothing;

-- Rollback (manual): drop the added columns, restore the CHECKs from 126/168/172, recreate
--   unique (doctor_id, note_id) on mbys_aktarimlar (only valid while every row has kalem = 'muayene').
