-- Veri Yönetimi self-learning profili
create table if not exists public.veri_ogrenme_profili (
  doctor_id uuid primary key references auth.users(id) on delete cascade,
  excel_mapping jsonb,
  form_sablonlari jsonb default '[]'::jsonb,
  el_yazisi_guven numeric default 0.5,
  updated_at timestamptz default now()
);

alter table public.veri_ogrenme_profili enable row level security;

create policy "own profile" on public.veri_ogrenme_profili
  for all using (auth.uid() = doctor_id);
