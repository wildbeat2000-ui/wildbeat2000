-- T.M.C(보물금속) B2B 금속스크랩 매입 안내 Supabase 테이블 스키마
-- Supabase Dashboard > SQL Editor에서 실행하세요.

-- 1. 사이트 설정 데이터를 담을 테이블 생성
create table if not exists public.tmc_site_data (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. API 역할(anon, authenticated) 테이블 권한 부여
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.tmc_site_data to anon, authenticated;

-- 3. 보안(RLS) 활성화 및 읽기/쓰기 허용 정책 설정
alter table public.tmc_site_data enable row level security;

drop policy if exists "Anyone can read site data" on public.tmc_site_data;
create policy "Anyone can read site data"
on public.tmc_site_data for select
to anon, authenticated
using (true);

drop policy if exists "Anyone can insert or update site data" on public.tmc_site_data;
create policy "Anyone can insert or update site data"
on public.tmc_site_data for all
to anon, authenticated
using (true)
with check (true);
