-- 231 MALI-FISILTI-01 (Kaan, 2026-12-07)
-- Mali Fısıltı (proactive whisper) hide store — the mali analogue of the doctor fisilti_gizlenen
-- (migration 092), kept SEPARATE so mali and doctor hidden items never mix. A hide is bound to the
-- item's FACTS (icerik_ozeti = sha256 of id+baslik+detay, reused from lib/doktor/fisiltiGizle.ts):
-- when the fact changes the item returns by itself; a "7 gün sonra hatırlat" hide also sets `until`.
-- Müşavir/mükellef isolated (musavir_id scope; patient_id column holds the musteri_id or '-').
--
-- RLS: enabled with NO policy (094/227 pattern) — service role (routes) unaffected, anon/auth denied.
-- NOT YET APPLIED to prod at write time — apply via the documented Supabase path AFTER 230, verify
-- via information_schema, record the dated result (docs/OPEN-COMMITMENTS.md).
do $$
begin
  create table if not exists public.mali_fisilti_gizlenen (
    id           uuid primary key default gen_random_uuid(),
    musavir_id   uuid not null,
    patient_id   text not null,            -- the musteri_id this whisper is about, or '-' for müşavir-wide
    tur          text not null,            -- the MaliFisiltiItem.id (kaynak:rowId)
    icerik_ozeti text not null,            -- sha256(id+baslik+detay) — fact binding
    until        timestamptz,              -- null = kalıcı; set = "7 gün sonra hatırlat"
    created_at   timestamptz not null default now()
  );
  create index if not exists mali_fisilti_gizlenen_musavir_idx on public.mali_fisilti_gizlenen (musavir_id);
end $$;

alter table public.mali_fisilti_gizlenen enable row level security;
