-- 217 — PEDI-KKKH-2026 (2026-11-28): Araçlar › Gelişim taraması paneline yenidoğan kritik doğuştan kalp hastalığı (KKKH)
-- nabız oksimetresi taraması kalemi (HSGM Kritik Doğuştan Kalp Hastalıkları Tarama Programı Rehberi, güncelleme 26.11.2026).
-- YALNIZ GENİŞLETME: pedi_taramalar.tur kontrolüne 'kkkh' eklenir; mevcut satırlar ve diğer değerler aynen geçerli kalır.
-- İdempotent — tekrar çalıştırmak güvenli.

alter table pedi_taramalar drop constraint if exists pedi_taramalar_tur_check;
alter table pedi_taramalar add constraint pedi_taramalar_tur_check
  check (tur in ('isitme', 'kkkh', 'kirmizi_refle', 'gorme', 'rop', 'otizm', 'dvit', 'demir', 'hb'));

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('217', '217_pedi_taramalar_kkkh.sql', null, now(), false, 'PEDI-KKKH-2026: pedi_taramalar.tur += kkkh (yenidoğan nabız oksimetresi taraması)')
on conflict (version) do nothing;

-- VERIFY (read-only):
--   select pg_get_constraintdef(oid) from pg_constraint where conname = 'pedi_taramalar_tur_check';   -- includes 'kkkh'
