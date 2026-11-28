-- Rollback for 217_pedi_taramalar_kkkh.sql. Only safe when no 'kkkh' rows exist (check first; move or delete them by hand).
--   select count(*) from pedi_taramalar where tur = 'kkkh';   -- must be 0
alter table pedi_taramalar drop constraint if exists pedi_taramalar_tur_check;
alter table pedi_taramalar add constraint pedi_taramalar_tur_check
  check (tur in ('isitme', 'kirmizi_refle', 'gorme', 'rop', 'otizm', 'dvit', 'demir', 'hb'));
delete from schema_migrations where version = '217';
