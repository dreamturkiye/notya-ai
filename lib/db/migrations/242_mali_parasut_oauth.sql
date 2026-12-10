-- NOTYA-ACCOUNTING-01 — Paraşüt OAuth 2.0 (authorization_code) per-müşavir token store.
--
-- WHY: Paraşüt is retiring grant_type=password; the e-belge connector moves to the redirect-based
-- authorization_code flow (lib/accounting/ebelge/parasutOauth.ts). The app-level client_id/secret
-- are Notya's (env). This table holds the PER-MÜŞAVIR access + refresh tokens obtained when a
-- müşavir authorizes Notya against their own Paraşüt account. Türkiye-only (Paraşüt/e-belge is
-- Turkey-only regulatory mechanics) — NOT propagated to the 40 branches or the 6 country builds.
--
-- Tokens are AES-256-GCM encrypted (lib/security/encryption.ts, same primitive as the credential
-- vault and google_takvim_baglantilari). Never select the *_encrypted columns into a client
-- response; only lib/accounting/ebelge/parasutBaglanti.ts decrypts, just before an adapter call.
-- One active connection per müşavir (doctor_id = account id), so doctor_id is the primary key.

create table if not exists public.accounting_parasut_baglantilari (
  doctor_id               uuid primary key references auth.users(id) on delete cascade,
  access_token_encrypted  text,                 -- short-lived; refreshed on expiry / 401
  refresh_token_encrypted text not null,        -- long-lived; the authorizing grant
  token_expires_at        timestamptz,          -- when the access token is considered stale
  company_id              text,                 -- Paraşüt firma/şirket no (v4 path segment; not a secret)
  company_name            text,
  scope                   text,
  durum                   text not null default 'bagli' check (durum in ('bagli','kopuk','hata')),
  son_hata                text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

alter table public.accounting_parasut_baglantilari enable row level security;
do $$
begin
  create policy "accounting_parasut_kendi_satiri" on public.accounting_parasut_baglantilari for all
    using (doctor_id = auth.uid()) with check (doctor_id = auth.uid());
exception when duplicate_object then null;
end $$;
