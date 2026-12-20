-- Akranet: Supabase tabloları. Supabase > SQL Editor > New query > bu dosyayı yapıştır > Run.
-- Ayrıntı: docs/supabase.md
--
-- Yalnızca ad, adım skorları, tercihler, kademeli program aşaması ve katılım sayıları tutulur.
-- Tanı, duygu ya da kişilik alanı bilerek yoktur.
-- Tarayıcı bu tablolara doğrudan erişmez: RLS açık ve hiç politika yok, yani anon/publishable
-- anahtarla okunamaz. Yalnızca backend (secret anahtarla) okur ve yazar.

create table if not exists public.ogrenciler (
  id               text primary key,               -- P1, P2, ...
  ad               text not null check (char_length(ad) between 1 and 40),
  skorlar          jsonb not null default '{}'::jsonb,   -- {"M1": 0.85, ...}
  tercih_profili   jsonb not null default '{}'::jsonb,
  kademeli_program jsonb not null default '{}'::jsonb,
  katilim          jsonb not null default '{}'::jsonb,
  ogretmen_ekledi  boolean not null default false,       -- demo sıfırlanınca silinmez
  olusturma        timestamptz not null default now(),
  guncelleme       timestamptz not null default now()
);

create table if not exists public.kopru (
  id    int primary key default 1 check (id = 1),  -- tek satır: sınıf köprüsü
  tas   int not null default 0,
  hedef int not null default 8
);

create or replace function public.guncelleme_zamani() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.guncelleme = now();
  return new;
end;
$$;

drop trigger if exists ogrenciler_guncelleme on public.ogrenciler;
create trigger ogrenciler_guncelleme before update on public.ogrenciler
  for each row execute function public.guncelleme_zamani();

alter table public.ogrenciler enable row level security;
alter table public.kopru enable row level security;
