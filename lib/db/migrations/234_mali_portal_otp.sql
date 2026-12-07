-- 234 MALI-PORTAL-OTP-01 (Türkiye only) — müşteri portalı KVKK erişim kapısı.
-- The public müşteri portal (/portal/mali/[token]) must not render ANY identifying client data until a
-- SECOND factor is verified: a one-time e-mail code (OTP) or an optional müşavir-set static PIN. The
-- portal link stays the FIRST factor. This migration adds the three tables that back that gate.
--
-- RLS: enabled with NO policy (mirrors migrations 094, 227, 230, 233) — only the service role (server
-- routes) touches these; cross-tenant isolation is enforced in application code by musavir_id / the
-- token_hash resolved from the portal token. No anon/authenticated access.
--
-- KVKK / data minimisation: codes and PINs are stored HASHED only (never plaintext); the access log
-- keeps enums, counts and HASHES of ip/user-agent only — never names, e-mail addresses or code values.
--
-- NOT APPLIED by the agent — hand off to Claude to apply via Supabase (migrations 227–233 are also
-- Claude's to apply). Apply AFTER 233.

do $$
begin
  -- One-time e-mail codes. One LIVE (unused, unexpired) row per (token_hash) is the active code.
  create table if not exists public.mali_portal_otp (
    id          uuid primary key default gen_random_uuid(),
    musteri_id  uuid not null,
    token_hash  text not null,                 -- the portal link this code belongs to (mali_portal_tokens.token_hash)
    kod_hash    text not null,                 -- HMAC-SHA256 of the 6-digit code (never the code itself)
    deneme      integer not null default 0,    -- wrong-guess attempts against THIS code
    kullanildi  boolean not null default false,
    expires_at  timestamptz not null,          -- short expiry (≈10 min)
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_portal_otp_token_idx on public.mali_portal_otp (token_hash, created_at desc);
  create index if not exists mali_portal_otp_sup_idx   on public.mali_portal_otp (expires_at);

  -- Optional müşavir-set static PIN, one per müşteri. Hashed; müşavir sets/clears it from the console.
  create table if not exists public.mali_portal_pin (
    musteri_id  uuid primary key,
    musavir_id  uuid not null,
    pin_hash    text not null,                 -- HMAC-SHA256 of the 6-digit PIN (never the PIN itself)
    aktif       boolean not null default true,
    updated_at  timestamptz not null default now()
  );

  -- KVKK access-attempt audit log — enums, counts and HASHES only (no names, e-mail or code content).
  create table if not exists public.mali_portal_erisim_log (
    id          uuid primary key default gen_random_uuid(),
    musteri_id  uuid,                           -- which client's portal (resolved from the token)
    token_hash  text,                           -- which portal link
    yontem      text not null,                  -- 'otp-gonder' | 'otp' | 'pin'
    sonuc       text not null,                  -- 'gonderildi' | 'basarili' | 'hatali' | 'kilitli' | 'suresi_dolmus' | 'gecersiz'
    ip_hash     text,                           -- SHA-256(ip + secret), no raw IP
    ua_hash     text,                           -- SHA-256(user-agent), no raw UA
    created_at  timestamptz not null default now()
  );
  create index if not exists mali_portal_erisim_log_token_idx on public.mali_portal_erisim_log (token_hash, created_at desc);
end $$;

alter table public.mali_portal_otp         enable row level security;
alter table public.mali_portal_pin         enable row level security;
alter table public.mali_portal_erisim_log  enable row level security;
-- No policies added: service-role only; isolation in application code (musavir_id / token_hash) — 094/233 pattern.
