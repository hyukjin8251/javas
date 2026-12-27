-- Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요.
create table if not exists public.lessons (
  id uuid primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists lessons_created_at_idx on public.lessons (created_at desc);

-- 정책 없이 RLS를 켜서 공개 키로는 접근할 수 없게 합니다. 서버의 secret 키만 읽고 씁니다.
alter table public.lessons enable row level security;
grant select, insert, update, delete on public.lessons to service_role;
