-- 218 — PAZARLAMA-AJAN-01 (2026-11-29): isolated pediatrician-outreach CRM.
-- Not a doctor-app / clinical change. Own tables (pazarlama_*), own API (/api/pazarlama),
-- own dashboard (/pazarlama). No patient_id / doctor_id columns — contacts are outreach
-- recipients, never patients. RLS on; anon + authenticated have no privilege; service_role only.
-- Brand-voice copy is seeded as taslak (draft) for Kaan to approve; enforcement tables exist now.
begin;
set local lock_timeout = '4s';

create table if not exists public.pazarlama_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_norm text not null,
  ad_soyad text,
  unvan text,
  uzmanlik text,
  yan_dal text,
  kurum text,
  il text,
  telefon text,
  orcid text,
  data_quality_score integer not null default 0 check (data_quality_score between 0 and 100),
  segment text not null default 'standart' check (segment in ('yuksek', 'standart', 'zayif')),
  status text not null default 'cold' check (status in ('cold', 'trial', 'paid', 'unsub', 'bounced')),
  owner_agent text,
  last_touch timestamptz,
  next_action timestamptz,
  intent_score integer not null default 0 check (intent_score between 0 and 100),
  demo_requested boolean not null default false,
  trial_started timestamptz,
  paid_at timestamptz,
  unsubscribed_at timestamptz,
  sequence_id uuid,
  sequence_step_index integer not null default 0,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email_norm)
);

create table if not exists public.pazarlama_sequences (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  ad text not null,
  aciklama text,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.pazarlama_sequence_steps (
  id uuid primary key default gen_random_uuid(),
  sequence_id uuid not null references public.pazarlama_sequences(id) on delete cascade,
  sira integer not null check (sira >= 1),
  delay_hours integer not null default 0 check (delay_hours >= 0),
  subject_template text not null,
  body_template text not null,
  video_id text,
  a_b_variant text,
  kanal text not null default 'email' check (kanal in ('email', 'linkedin', 'whatsapp')),
  unique (sequence_id, sira)
);

alter table public.pazarlama_contacts
  add constraint pazarlama_contacts_sequence_id_fkey
  foreign key (sequence_id) references public.pazarlama_sequences(id) on delete set null;

create table if not exists public.pazarlama_touch_history (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.pazarlama_contacts(id) on delete cascade,
  sequence_step_id uuid references public.pazarlama_sequence_steps(id) on delete set null,
  event text not null check (event in (
    'sent', 'opened', 'clicked', 'replied', 'bounced', 'unsubscribed', 'video_watched', 'complained'
  )),
  channel text not null default 'email',
  subject text,
  video_id text,
  a_b_variant text,
  resend_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.pazarlama_conversions (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.pazarlama_contacts(id) on delete cascade,
  tur text not null check (tur in ('demo', 'trial', 'paid')),
  kaynak text,
  created_at timestamptz not null default now()
);

create table if not exists public.pazarlama_ab_tests (
  id uuid primary key default gen_random_uuid(),
  ad text not null,
  step_id uuid references public.pazarlama_sequence_steps(id) on delete set null,
  varyant text not null,
  gonderilen integer not null default 0,
  acilan integer not null default 0,
  tiklanan integer not null default 0,
  kazanan boolean,
  olduruldu boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pazarlama_agent_logs (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  seviye text not null default 'info' check (seviye in ('info', 'warn', 'error', 'escalation')),
  ozet text not null,
  contact_id uuid references public.pazarlama_contacts(id) on delete set null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.pazarlama_brand_voice (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  forbidden_words jsonb not null default '[]'::jsonb,
  preferred_phrases jsonb not null default '[]'::jsonb,
  video_map jsonb not null default '{}'::jsonb,
  kvkk_footer text,
  gonderen_adres text,
  onay_durumu text not null default 'taslak' check (onay_durumu in ('taslak', 'onayli')),
  updated_at timestamptz not null default now()
);

create table if not exists public.pazarlama_send_queue (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.pazarlama_contacts(id) on delete cascade,
  sequence_step_id uuid references public.pazarlama_sequence_steps(id) on delete set null,
  scheduled_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'blocked', 'cancelled')),
  subject text,
  body_html text,
  body_text text,
  video_id text,
  a_b_variant text,
  resend_id text,
  skip_reason text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table if not exists public.pazarlama_ayar (
  anahtar text primary key,
  deger jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists pazarlama_contacts_status_idx on public.pazarlama_contacts (status);
create index if not exists pazarlama_contacts_segment_idx on public.pazarlama_contacts (segment);
create index if not exists pazarlama_contacts_next_action_idx on public.pazarlama_contacts (next_action) where next_action is not null;
create index if not exists pazarlama_contacts_intent_idx on public.pazarlama_contacts (intent_score desc);
create index if not exists pazarlama_queue_due_idx on public.pazarlama_send_queue (scheduled_at) where status = 'pending';
create index if not exists pazarlama_queue_contact_idx on public.pazarlama_send_queue (contact_id, status);
create index if not exists pazarlama_touch_contact_idx on public.pazarlama_touch_history (contact_id, created_at desc);
create index if not exists pazarlama_touch_event_idx on public.pazarlama_touch_history (event, created_at desc);
create index if not exists pazarlama_touch_resend_idx on public.pazarlama_touch_history (resend_id) where resend_id is not null;
create index if not exists pazarlama_conv_tur_idx on public.pazarlama_conversions (tur, created_at desc);
create index if not exists pazarlama_logs_agent_idx on public.pazarlama_agent_logs (agent, created_at desc);

alter table public.pazarlama_contacts enable row level security;
alter table public.pazarlama_sequences enable row level security;
alter table public.pazarlama_sequence_steps enable row level security;
alter table public.pazarlama_touch_history enable row level security;
alter table public.pazarlama_conversions enable row level security;
alter table public.pazarlama_ab_tests enable row level security;
alter table public.pazarlama_agent_logs enable row level security;
alter table public.pazarlama_brand_voice enable row level security;
alter table public.pazarlama_send_queue enable row level security;
alter table public.pazarlama_ayar enable row level security;

revoke all on table public.pazarlama_contacts from public, anon, authenticated;
revoke all on table public.pazarlama_sequences from public, anon, authenticated;
revoke all on table public.pazarlama_sequence_steps from public, anon, authenticated;
revoke all on table public.pazarlama_touch_history from public, anon, authenticated;
revoke all on table public.pazarlama_conversions from public, anon, authenticated;
revoke all on table public.pazarlama_ab_tests from public, anon, authenticated;
revoke all on table public.pazarlama_agent_logs from public, anon, authenticated;
revoke all on table public.pazarlama_brand_voice from public, anon, authenticated;
revoke all on table public.pazarlama_send_queue from public, anon, authenticated;
revoke all on table public.pazarlama_ayar from public, anon, authenticated;

grant select, insert, update, delete on table public.pazarlama_contacts to service_role;
grant select, insert, update, delete on table public.pazarlama_sequences to service_role;
grant select, insert, update, delete on table public.pazarlama_sequence_steps to service_role;
grant select, insert, update, delete on table public.pazarlama_touch_history to service_role;
grant select, insert, update, delete on table public.pazarlama_conversions to service_role;
grant select, insert, update, delete on table public.pazarlama_ab_tests to service_role;
grant select, insert, update, delete on table public.pazarlama_agent_logs to service_role;
grant select, insert, update, delete on table public.pazarlama_brand_voice to service_role;
grant select, insert, update, delete on table public.pazarlama_send_queue to service_role;
grant select, insert, update, delete on table public.pazarlama_ayar to service_role;

-- Brand voice (draft — Kaan approves copy; enforcement is live).
insert into public.pazarlama_brand_voice (slug, forbidden_words, preferred_phrases, video_map, kvkk_footer, gonderen_adres, onay_durumu)
values (
  'tr-pediatri',
  '["yapay zeka","yapay zekâ","artificial intelligence","soap","chatbot","chatgpt"]'::jsonb,
  '["Akıllı Meslektaşınız","Ayşe Kaya","Muayene Notu"]'::jsonb,
  '{"intro":"TASLAK_INTRO","howto":"TASLAK_HOWTO","zaman":"TASLAK_ZAMAN"}'::jsonb,
  'Bu ileti meslekî tanıtım amaçlıdır. Listeden çıkmak için bağlantıya tıklayın. Notya — İstanbul, Türkiye (adres taslak, onay bekliyor).',
  'Notya · İstanbul, Türkiye (taslak)',
  'taslak'
)
on conflict (slug) do nothing;

insert into public.pazarlama_ayar (anahtar, deger)
values
  ('warmup_started_at', to_jsonb(now()::text)),
  ('mamur_demo_slots', '12'::jsonb),
  ('saatlik_tavan', '60'::jsonb),
  ('gonderim_acik', 'false'::jsonb)
on conflict (anahtar) do nothing;

-- High-quality 7-day track (~1,300–1,400 contacts).
insert into public.pazarlama_sequences (id, slug, ad, aciklama)
values (
  '11111111-1111-4111-8111-111111111111',
  'yuksek-7gun',
  'Yüksek kalite 7 gün',
  'Gün 0 tanıtım + Dr. Mamur; gün 1–2 nasıl kullanılır (ilgi varsa); gün 3 zaman; gün 5 demo; gün 7 niyet.'
)
on conflict (slug) do nothing;

insert into public.pazarlama_sequence_steps (sequence_id, sira, delay_hours, subject_template, body_template, video_id, a_b_variant, kanal)
values
  (
    '11111111-1111-4111-8111-111111111111', 1, 0,
    '{{unvan}} {{ad}}, meslektaşınız Ayşe Kaya’yı tanıyın',
    E'Sayın {{unvan}} {{ad_soyad}},\n\n{{kurum_satiri}}Notya, muayenehanede sizinle çalışan Akıllı Meslektaşınız’dır. Adı Ayşe Kaya. Muayene Notu’nu sizin dilinizde tutar; siz bakmadan, siz onaylamadan dosyaya hiçbir şey yazılmaz.\n\nÇocuk sağlığı hekimi Dr. Gökhan Mamur günlük işinde kullanıyor. İki dakikalık tanıtım:\n\n{{video}}\n\nİstemiyorsanız listenin dışına bir tıkla çıkarsınız — {{unsub}}.\n\nSaygılarımla,\nNotya',
    'intro', 'A', 'email'
  ),
  (
    '11111111-1111-4111-8111-111111111111', 2, 36,
    'Ayşe Kaya muayene notunu nasıl tutuyor',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nDün gönderdiğim kısa tanıtımı açtıysanız teşekkür ederim. Bu sefer Ayşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu gösteriyorum — sizin konuşmanız, sizin onayınız.\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    'howto', 'A', 'email'
  ),
  (
    '11111111-1111-4111-8111-111111111111', 3, 72,
    'Muayene notu için ayırdığınız süre',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nMuayene bittikten sonra notu yazmak çoğu meslektaşın akşamına kayıyor. Ayşe Kaya bunu muayene sırasında tutar; siz yalnızca bakıp onaylarsınız.\n\n{{video}}\n\nDr. Gökhan Mamur ile bakmak isterseniz yerler sınırlı — yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    'zaman', 'A', 'email'
  ),
  (
    '11111111-1111-4111-8111-111111111111', 4, 120,
    'Dr. Mamur ile kısa bir bakış — yerler sınırlı',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nDr. Gökhan Mamur, Notya’nın Akıllı Meslektaşınız’ı Ayşe Kaya ile kendi muayenehanesinde kullanan çocuk sağlığı hekimidir. Onunla kısa bir bakış için bu ay sınırlı yer açıldı.\n\nİsterseniz bu iletiye yanıt vermeniz yeterli. İstemezseniz listenin dışına çıkarsınız: {{unsub}}.\n\nSaygılarımla,\nNotya',
    null, 'A', 'email'
  ),
  (
    '11111111-1111-4111-8111-111111111111', 5, 168,
    'Size özel bir sonraki adım',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nBu, yüksek ilgi gösteren meslektaşlara yazdığım son not. Ayşe Kaya’yı kendi tempo ve muayene düzeninizde denemek isterseniz yanıtınız yeter; Dr. Mamur bakışına yer kalmışsa onu da ayırırız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    null, 'A', 'email'
  )
on conflict (sequence_id, sira) do nothing;

-- Standard 15-day 5-touch (video by touch 2).
insert into public.pazarlama_sequences (id, slug, ad, aciklama)
values (
  '22222222-2222-4222-8222-222222222222',
  'standart-15gun',
  'Standart 15 gün · 5 dokunuş',
  'Beş e-posta, 15 gün. İkinci dokunuşta tanıtım videosu.'
)
on conflict (slug) do nothing;

insert into public.pazarlama_sequence_steps (sequence_id, sira, delay_hours, subject_template, body_template, video_id, a_b_variant, kanal)
values
  (
    '22222222-2222-4222-8222-222222222222', 1, 0,
    '{{unvan}} {{ad}} — Akıllı Meslektaşınız’dan kısa bir not',
    E'Sayın {{unvan}} {{ad_soyad}},\n\n{{kurum_satiri}}Notya, muayenehanede sizinle çalışan Akıllı Meslektaşınız Ayşe Kaya’dır. Muayene Notu sizin dilinizde kalır; onayınız olmadan dosyaya yazılmaz.\n\nİstemiyorsanız bir tıkla çıkarsınız: {{unsub}}.\n\nSaygılarımla,\nNotya',
    null, 'A', 'email'
  ),
  (
    '22222222-2222-4222-8222-222222222222', 2, 72,
    'İki dakikalık tanıtım — Ayşe Kaya',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nAyşe Kaya’nın Muayene Notu’nu nasıl tuttuğunu iki dakikada gösteriyoruz:\n\n{{video}}\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    'intro', 'A', 'email'
  ),
  (
    '22222222-2222-4222-8222-222222222222', 3, 168,
    'Muayene notunu akşama bırakmamak',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nMeslektaşların çoğu notu muayene bittikten sonra yazıyor. Ayşe Kaya bunu muayene sırasında tutar; siz bakıp onaylarsınız.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    'zaman', 'A', 'email'
  ),
  (
    '22222222-2222-4222-8222-222222222222', 4, 264,
    'Dr. Gökhan Mamur günlük işinde kullanıyor',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nÇocuk sağlığı hekimi Dr. Gökhan Mamur, Akıllı Meslektaşınız Ayşe Kaya ile kendi muayenehanesinde kullanıyor. Aynı düzeni denemek isterseniz yanıtınız yeter.\n\nListeden çıkmak: {{unsub}}.\n\nSaygılarımla,\nNotya',
    null, 'A', 'email'
  ),
  (
    '22222222-2222-4222-8222-222222222222', 5, 360,
    'Kısa bir bakış — bu ay sınırlı yer',
    E'Sayın {{unvan}} {{ad_soyad}},\n\nDr. Mamur ile kısa bir bakış — Ayşe Kaya ve Muayene Notu’nu kendi muayenehanenizde görmek için bu ay sınırlı yer var. İsterseniz yanıtlayın; istemezseniz listenin dışına çıkın: {{unsub}}.\n\nSaygılarımla,\nNotya',
    null, 'A', 'email'
  )
on conflict (sequence_id, sira) do nothing;

insert into public.pazarlama_ab_tests (ad, step_id, varyant)
select 'yuksek-gun0-konu', s.id, 'A'
  from public.pazarlama_sequence_steps s
  join public.pazarlama_sequences q on q.id = s.sequence_id
 where q.slug = 'yuksek-7gun' and s.sira = 1
on conflict do nothing;

insert into schema_migrations (version, filename, checksum, applied_at, backfilled, note)
values ('218', '218_pazarlama_crm.sql', null, now(), false,
  'PAZARLAMA-AJAN-01: isolated outreach CRM (contacts, sequences, touches, conversions, brand voice, queue) + RLS service_role only')
on conflict (version) do nothing;

commit;
