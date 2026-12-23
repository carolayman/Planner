-- Run once in Supabase SQL Editor. Never expose the service-role key in the browser.
create extension if not exists pgcrypto;
create table if not exists public.categories (
 id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, slug text not null, icon text not null default '♡', sort_order integer not null default 0,
 created_at timestamptz not null default now(), unique(user_id,slug), unique(id,user_id)
);
create table if not exists public.tasks (
 id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade,
 category_id uuid not null, parent_id uuid,
 title text not null, notes text not null default '', status text not null default 'pending' check(status in ('pending','done')),
 priority text not null default 'normal' check(priority in ('normal','important')),
 deadline date, sort_order integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint tasks_category_owner_fk foreign key(category_id,user_id) references public.categories(id,user_id) on delete cascade,
 constraint tasks_parent_owner_fk foreign key(parent_id,user_id) references public.tasks(id,user_id) on delete cascade,
 unique(id,user_id)
);
create index if not exists tasks_user_category_idx on public.tasks(user_id,category_id,sort_order);
create index if not exists tasks_parent_idx on public.tasks(parent_id);
alter table public.categories enable row level security;
alter table public.tasks enable row level security;
drop policy if exists "Users manage own categories" on public.categories;
create policy "Users manage own categories" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users manage own tasks" on public.tasks;
create policy "Users manage own tasks" on public.tasks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
