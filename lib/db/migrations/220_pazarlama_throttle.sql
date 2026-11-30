-- 220 — PAZARLAMA throttle (2026-11-29): Kaan — first warmup too fast.
-- At most 10 emails/hour; ~6 min between each send; never a burst.
-- Code constants in lib/pazarlama/sabitler.ts are the ceiling (sendCalistir takes min of
-- this row and SAATLIK_TAVAN=10). Does NOT set gonderim_acik. Isolated outreach CRM only.
begin;
set local lock_timeout = '4s';

update public.pazarlama_ayar
   set deger = '10'::jsonb,
       updated_at = now()
 where anahtar = 'saatlik_tavan';

insert into public.pazarlama_ayar (anahtar, deger)
values ('saatlik_tavan', '10'::jsonb)
on conflict (anahtar) do nothing;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '220',
  '220_pazarlama_throttle.sql',
  null,
  now(),
  false,
  'PAZARLAMA: saatlik_tavan 10 (was 60). Per-message ~6 min gap is code+cron, not this row. gonderim_acik untouched.'
)
on conflict (version) do nothing;

commit;
