-- ============================================================
-- RootCraft 字根學堂 · Supabase 雲端學習紀錄資料表
-- 在 Supabase Dashboard -> SQL Editor 貼上並點擊 Run 即可建立
-- ============================================================

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  progress jsonb not null default '{}'::jsonb,
  mastered_words_count integer not null default 0,
  mastered_roots_count integer not null default 0,
  best_streak integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 自動更新 updated_at 時間戳記
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_progress_updated_at on public.user_progress;
create trigger trg_user_progress_updated_at
before update on public.user_progress
for each row
execute function public.set_updated_at();

-- 啟用 Row Level Security (RLS)：確保每位使用者只能讀寫自己的紀錄
alter table public.user_progress enable row level security;

drop policy if exists "Users can view own progress" on public.user_progress;
create policy "Users can view own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress" on public.user_progress;
create policy "Users can insert own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own progress" on public.user_progress;
create policy "Users can update own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
