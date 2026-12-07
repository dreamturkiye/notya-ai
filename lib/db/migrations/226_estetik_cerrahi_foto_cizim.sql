-- 226 — Estetik cerrahi: önce/sonra fotoğraf metası + cerrahi planlama (çizim) katmanı.
-- Yalnız ekleme. Tekrar çalıştırmak güvenli (if not exists / duplicate_object yutulur).
--
-- NOT (DEMO): Bu migration demo için ZORUNLU DEĞİLDİR. Demo akışı (ui/CerrahiPlanlamaTuvali +
-- ui/OnceSonraGaleri) örnek veri + tarayıcı (localStorage) ile uçtan uca çalışır. Bu tablolar
-- GERÇEK hasta kalıcılığı içindir ve demo sonrası uygulanır (OPEN-COMMITMENTS:
-- ESTETIK-CERRAHI-FOTO-KALICILIK). Sunucu rotaları bu migration uygulanana kadar yazılmaz.
--
-- Hasta izolasyonu: ozel_brans_plan (177) ile birebir aynı desen — doctor_id = auth.uid()
-- politikası + patient_id sahipliği restrictive politika. Fotoğraf baytları mevcut Kasa
-- (documents/vault, KVKK maskeleme) içinde kalır; burada yalnız meta + storage/belge referansı tutulur.
-- Tanı / doz / skor kolonu YOKTUR (karar desteği; teknik hekimde).

-- 1) Önce/sonra fotoğraf metası
create table if not exists estetik_foto (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id),
  doctor_id uuid not null references auth.users(id),
  belge_id uuid,                                   -- Kasa/documents referansı (bayt orada; KVKK maskeleme orada)
  islem text not null,                             -- serbest etiket (Rinoplasti, Meme estetiği…) — tanı değil
  faz text not null check (faz in ('once','sonra')),
  aci text not null check (aci in ('on','sol-yan','sag-yan','sol-oblik','sag-oblik','arka','ust','alt','yakin')),
  cekim date,
  boyut integer,                                   -- yaklaşık byte (performans bütçesi izlemi)
  kvkk_riza boolean not null default false,        -- fotoğraf için ayrı yazılı rıza alındı mı
  ornek boolean not null default false,            -- demo "ÖRNEK" verisi işareti
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists estetik_foto_doktor_idx on estetik_foto (doctor_id, updated_at desc);
create index if not exists estetik_foto_hasta_idx on estetik_foto (patient_id, doctor_id);
create index if not exists estetik_foto_islem_idx on estetik_foto (patient_id, doctor_id, islem, aci, faz);

alter table public.estetik_foto enable row level security;
do $$
begin
  begin
    create policy "hasta_izolasyon_kendi_satiri" on public.estetik_foto
      for all using (doctor_id = auth.uid()) with check (doctor_id = auth.uid());
  exception when duplicate_object then null;
  end;
  begin
    create policy "hasta_izolasyon_hasta_sahipligi" on public.estetik_foto
      as restrictive for all to authenticated, anon
      using (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.doctor_id = auth.uid()))
      with check (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.doctor_id = auth.uid()));
  exception when duplicate_object then null;
  end;
end $$;

-- 2) Cerrahi planlama / çizim katmanı (ameliyat öncesi fotoğraf üzerine)
create table if not exists estetik_cizim (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id),
  doctor_id uuid not null references auth.users(id),
  foto_id uuid references estetik_foto(id) on delete set null,   -- bağlı ameliyat öncesi fotoğraf (opsiyonel)
  islem text not null default '',                                -- serbest etiket — tanı değil
  katman jsonb not null default '{}'::jsonb,                     -- PlanlamaKatmani (göreli 0–1 koordinat; tanı/doz yok)
  ozet text not null default '',
  ornek boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists estetik_cizim_doktor_idx on estetik_cizim (doctor_id, updated_at desc);
create index if not exists estetik_cizim_hasta_idx on estetik_cizim (patient_id, doctor_id);

alter table public.estetik_cizim enable row level security;
do $$
begin
  begin
    create policy "hasta_izolasyon_kendi_satiri" on public.estetik_cizim
      for all using (doctor_id = auth.uid()) with check (doctor_id = auth.uid());
  exception when duplicate_object then null;
  end;
  begin
    create policy "hasta_izolasyon_hasta_sahipligi" on public.estetik_cizim
      as restrictive for all to authenticated, anon
      using (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.doctor_id = auth.uid()))
      with check (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.doctor_id = auth.uid()));
  exception when duplicate_object then null;
  end;
end $$;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('226', '226_estetik_cerrahi_foto_cizim.sql', null, now(), false, 'Estetik cerrahi önce/sonra foto + cerrahi planlama çizim tabloları + RLS (hasta izolasyonu)')
on conflict (version) do nothing;
