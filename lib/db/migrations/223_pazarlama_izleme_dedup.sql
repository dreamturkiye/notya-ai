-- 223 — PAZARLAMA-IZLEME-DEDUP (2026-11-30): one sent row per resend_id.
-- sendCalistir already inserts event=sent; Resend email.sent + email.delivered
-- were mapped to the same event and tripled the "webhook events" subtitle.
-- Isolated outreach CRM (pazarlama_touch_history only). Does NOT set
-- gonderim_acik, does NOT send. Idempotent.
begin;
set local lock_timeout = '4s';

delete from public.pazarlama_touch_history a
 using public.pazarlama_touch_history b
 where a.event = 'sent'
   and b.event = 'sent'
   and a.resend_id is not null
   and a.resend_id = b.resend_id
   and (
     a.created_at > b.created_at
     or (a.created_at = b.created_at and a.id > b.id)
   );

commit;
