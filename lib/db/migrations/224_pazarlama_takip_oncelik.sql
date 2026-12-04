-- 224 — PAZARLAMA clicker/intent lane + follow-up clock from Day 0 sent_at (2026-12-04).
-- Isolated outreach CRM only. Does NOT raise saatlik_tavan (stays 10). Does NOT
-- rewrite Day 0 copy. Does NOT set gonderim_acik. Idempotent.
--
-- next_action was set at Day 0 enroll, so FU2 was queued on the enroll clock and then
-- sat behind remaining Day 0 FIFO (scheduled_at 30 Nov). Re-key contacts still on
-- step 1: if Day 0 is unsent, clear next_action (send will set it); if Day 0 is sent,
-- next_action = sent_at + sira-2 delay_hours (48h yüksek / 120h standart).
begin;
set local lock_timeout = '4s';

update public.pazarlama_contacts c
   set next_action = null,
       updated_at = now()
 where c.status in ('cold', 'trial')
   and c.sequence_step_index = 1
   and c.next_action is not null
   and not exists (
     select 1
       from public.pazarlama_send_queue q
       join public.pazarlama_sequence_steps s on s.id = q.sequence_step_id
      where q.contact_id = c.id
        and q.status = 'sent'
        and q.sent_at is not null
        and s.sira = 1
   );

update public.pazarlama_contacts c
   set next_action = gun0.sent_at + (s2.delay_hours * interval '1 hour'),
       updated_at = now()
  from (
    select q.contact_id, min(q.sent_at) as sent_at
      from public.pazarlama_send_queue q
      join public.pazarlama_sequence_steps s on s.id = q.sequence_step_id
     where q.status = 'sent'
       and q.sent_at is not null
       and s.sira = 1
     group by q.contact_id
  ) gun0
  join public.pazarlama_sequence_steps s2
    on s2.sequence_id = c.sequence_id
   and s2.sira = 2
 where c.id = gun0.contact_id
   and c.status in ('cold', 'trial')
   and c.sequence_step_index = 1;

-- Pending FU2/FU3 already due from the old enroll clock stay pending; sendCalistir
-- picks sira ≥ 2 (and clickers) ahead of remaining Day 0. No saatlik_tavan change.

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values (
  '224',
  '224_pazarlama_takip_oncelik.sql',
  null,
  now(),
  true,
  'PAZARLAMA: next_action from Day 0 sent_at for step 1; unsent Day 0 clears next_action. saatlik_tavan untouched. gonderim_acik untouched.'
)
on conflict (version) do nothing;

commit;
