create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  status text not null check (status in ('open', 'in-progress', 'done')),
  created_at timestamptz not null default now()
);

alter table public.items enable row level security;

create policy "Users can read their own tasks"
  on public.items for select
  using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
  on public.items for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
  on public.items for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
  on public.items for delete
  using ((select auth.uid()) = user_id);
