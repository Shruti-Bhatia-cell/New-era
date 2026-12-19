begin;

create table if not exists public.daydot_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  revision uuid not null
);

alter table public.daydot_workspaces enable row level security;
revoke all on table public.daydot_workspaces from public, anon, authenticated;
grant select, insert, update on table public.daydot_workspaces to authenticated;

drop policy if exists "Users read their workspace" on public.daydot_workspaces;
create policy "Users read their workspace" on public.daydot_workspaces
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users create their workspace" on public.daydot_workspaces;
create policy "Users create their workspace" on public.daydot_workspaces
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their workspace" on public.daydot_workspaces;
create policy "Users update their workspace" on public.daydot_workspaces
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
