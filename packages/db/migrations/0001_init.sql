-- CREATIVE Platform — Fase 1 Foundation Schema
-- Multi-tenant PostgreSQL 17 + RLS + Security Definer Helpers in private schema

create schema if not exists private;

-- 1. Core tables
create table if not exists public.themes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null,
  slug text not null,
  name text not null,
  tokens_json jsonb not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists themes_workspace_id_idx on public.themes (workspace_id);
create unique index if not exists themes_system_slug_idx on public.themes (slug);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  plan_tier text not null default 'free' check (plan_tier in ('free','pro','business','enterprise')),
  default_theme_id uuid null references public.themes (id) on delete set null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists workspaces_created_by_idx on public.workspaces (created_by);

alter table public.themes
  drop constraint if exists themes_workspace_id_fkey;
alter table public.themes
  add constraint themes_workspace_id_fkey
  foreign key (workspace_id) references public.workspaces (id) on delete cascade;

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner','admin','editor','viewer')),
  created_at timestamptz not null default now()
);
create unique index if not exists memberships_workspace_user_idx on public.memberships (workspace_id, user_id);
create index if not exists memberships_user_id_idx on public.memberships (user_id);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free','pro','business','enterprise')),
  status text not null default 'active' check (status in ('active','trialing','past_due','cancelled')),
  monthly_credit_quota integer not null default 100 check (monthly_credit_quota >= 0),
  period_end timestamptz null,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  delta integer not null,
  reason text not null,
  job_id uuid null,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_workspace_id_idx on public.credit_ledger (workspace_id);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  type text not null check (type in ('presentation','document','website','social','visual')),
  status text not null default 'draft' check (status in ('draft','generating','ready','archived')),
  theme_id uuid null references public.themes (id) on delete set null,
  active_version_id uuid null,
  aspect_ratio text not null default '16:9',
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);
create index if not exists projects_workspace_id_idx on public.projects (workspace_id);
create index if not exists projects_created_by_idx on public.projects (created_by);

create table if not exists public.project_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  version_number integer not null check (version_number >= 1),
  author_type text not null default 'user' check (author_type in ('user','ai_agent')),
  summary text not null default '',
  snapshot_json jsonb not null,
  created_at timestamptz not null default now()
);
create unique index if not exists project_versions_project_num_idx on public.project_versions (project_id, version_number);
create index if not exists project_versions_workspace_id_idx on public.project_versions (workspace_id);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  order_index integer not null default 0 check (order_index >= 0),
  card_type text not null,
  layout_id text not null,
  semantic_content_json jsonb not null default '{}'::jsonb,
  style_overrides_json jsonb not null default '{}'::jsonb,
  schema_version integer not null default 1 check (schema_version >= 1),
  updated_at timestamptz not null default now()
);
create index if not exists cards_project_order_idx on public.cards (project_id, order_index);
create index if not exists cards_workspace_id_idx on public.cards (workspace_id);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid null references public.projects (id) on delete set null,
  storage_key text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  source text not null check (source in ('upload','generated','stock')),
  license_meta_json jsonb not null default '{}'::jsonb,
  sha256_hash text null,
  created_at timestamptz not null default now()
);
create index if not exists assets_workspace_id_idx on public.assets (workspace_id);
create index if not exists assets_project_id_idx on public.assets (project_id);

create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null,
  status text not null default 'pending' check (status in ('pending','planning','generating_content','composing_layout','resolving_assets','validating','completed','partial','failed','cancelled')),
  idempotency_key text not null,
  estimated_credits integer not null default 0 check (estimated_credits >= 0),
  actual_credits integer not null default 0 check (actual_credits >= 0),
  error_json jsonb null,
  started_at timestamptz null,
  finished_at timestamptz null,
  created_at timestamptz not null default now()
);
create unique index if not exists generation_jobs_idempotency_idx on public.generation_jobs (workspace_id, idempotency_key);
create index if not exists generation_jobs_project_id_idx on public.generation_jobs (project_id);

create table if not exists public.job_steps (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  job_id uuid not null references public.generation_jobs (id) on delete cascade,
  step_name text not null,
  status text not null default 'pending',
  attempt integer not null default 0 check (attempt >= 0),
  duration_ms integer null,
  error_message text null,
  created_at timestamptz not null default now()
);
create index if not exists job_steps_job_id_idx on public.job_steps (job_id);
create index if not exists job_steps_workspace_id_idx on public.job_steps (workspace_id);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid null references public.projects (id) on delete set null,
  job_id uuid null references public.generation_jobs (id) on delete set null,
  provider text not null,
  model text not null,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  estimated_cost_usd numeric(10,6) not null default 0,
  cached boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_logs_workspace_id_idx on public.ai_usage_logs (workspace_id);

create table if not exists public.exports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  version_id uuid null references public.project_versions (id) on delete set null,
  format text not null check (format in ('pdf','pptx','png','jpeg','html','svg')),
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  storage_key text null,
  validation_report_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists exports_workspace_id_idx on public.exports (workspace_id);
create index if not exists exports_project_id_idx on public.exports (project_id);

create table if not exists public.publications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  published_version_id uuid null references public.project_versions (id) on delete set null,
  slug text not null unique,
  visibility text not null default 'private' check (visibility in ('private','unlisted_link','password_protected','workspace_only')),
  view_count integer not null default 0 check (view_count >= 0),
  revoked_at timestamptz null,
  created_at timestamptz not null default now()
);
create index if not exists publications_workspace_id_idx on public.publications (workspace_id);
create index if not exists publications_project_id_idx on public.publications (project_id);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid null references public.workspaces (id) on delete set null,
  user_id uuid null,
  action text not null,
  resource_type text not null,
  resource_id text null,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_workspace_id_idx on public.audit_logs (workspace_id);

-- 2. Private RLS helper functions (unexposed schema, explicit auth.uid() check)
create or replace function private.is_workspace_member(target_workspace_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_workspace_role(target_workspace_id uuid, allowed_roles text[])
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = target_workspace_id
      and m.user_id = (select auth.uid())
      and m.role = any(allowed_roles)
  );
$$;

revoke execute on function private.is_workspace_member(uuid) from public, anon;
revoke execute on function private.has_workspace_role(uuid, text[]) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.has_workspace_role(uuid, text[]) to authenticated;

-- 3. Automatic owner membership trigger on workspace creation
create or replace function private.handle_new_workspace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.memberships (workspace_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (workspace_id, user_id) do nothing;

  insert into public.subscriptions (workspace_id, plan, status, monthly_credit_quota)
  values (new.id, 'free', 'active', 100)
  on conflict (workspace_id) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_workspace() from public, anon, authenticated;

drop trigger if exists on_workspace_created on public.workspaces;
create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function private.handle_new_workspace();

-- 4. Enable RLS on every table in public
alter table public.themes enable row level security;
alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.projects enable row level security;
alter table public.project_versions enable row level security;
alter table public.cards enable row level security;
alter table public.assets enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.job_steps enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.exports enable row level security;
alter table public.publications enable row level security;
alter table public.audit_logs enable row level security;

-- 5. RLS Policies (explicit TO clause, wrapped auth.uid(), USING + WITH CHECK on UPDATE)

-- themes
create policy themes_select_anon on public.themes
  for select to anon
  using (is_system = true and workspace_id is null);

create policy themes_select_authenticated on public.themes
  for select to authenticated
  using (
    (is_system = true and workspace_id is null)
    or (workspace_id is not null and (select private.is_workspace_member(workspace_id)))
  );

create policy themes_insert_workspace on public.themes
  for insert to authenticated
  with check (is_system = false and workspace_id is not null and (select private.has_workspace_role(workspace_id, array['owner','admin'])));

create policy themes_update_workspace on public.themes
  for update to authenticated
  using (is_system = false and workspace_id is not null and (select private.has_workspace_role(workspace_id, array['owner','admin'])))
  with check (is_system = false and workspace_id is not null and (select private.has_workspace_role(workspace_id, array['owner','admin'])));

create policy themes_delete_workspace on public.themes
  for delete to authenticated
  using (is_system = false and workspace_id is not null and (select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- workspaces
create policy workspaces_select_member on public.workspaces
  for select to authenticated
  using ((select private.is_workspace_member(id)));

create policy workspaces_insert_creator on public.workspaces
  for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy workspaces_update_owner on public.workspaces
  for update to authenticated
  using ((select private.has_workspace_role(id, array['owner','admin'])))
  with check ((select private.has_workspace_role(id, array['owner','admin'])));

create policy workspaces_delete_owner on public.workspaces
  for delete to authenticated
  using ((select private.has_workspace_role(id, array['owner'])));

-- memberships
create policy memberships_select_member on public.memberships
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy memberships_insert_admin on public.memberships
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

create policy memberships_update_admin on public.memberships
  for update to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])))
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

create policy memberships_delete_admin on public.memberships
  for delete to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- subscriptions (read-only for workspace members; mutations server-side)
create policy subscriptions_select_member on public.subscriptions
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

-- credit_ledger (read-only for workspace members; mutations server-side)
create policy credit_ledger_select_member on public.credit_ledger
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

-- projects
create policy projects_select_member on public.projects
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy projects_insert_editor on public.projects
  for insert to authenticated
  with check (created_by = (select auth.uid()) and (select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

create policy projects_update_editor on public.projects
  for update to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

create policy projects_delete_admin on public.projects
  for delete to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- project_versions
create policy project_versions_select_member on public.project_versions
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy project_versions_insert_editor on public.project_versions
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

-- cards
create policy cards_select_member on public.cards
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy cards_insert_editor on public.cards
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

create policy cards_update_editor on public.cards
  for update to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])))
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

create policy cards_delete_editor on public.cards
  for delete to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

-- assets
create policy assets_select_member on public.assets
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy assets_insert_editor on public.assets
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

create policy assets_delete_admin on public.assets
  for delete to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- generation_jobs
create policy generation_jobs_select_member on public.generation_jobs
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy generation_jobs_insert_editor on public.generation_jobs
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

-- job_steps
create policy job_steps_select_member on public.job_steps
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

-- ai_usage_logs (read-only for admins/owners)
create policy ai_usage_logs_select_admin on public.ai_usage_logs
  for select to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- exports
create policy exports_select_member on public.exports
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy exports_insert_editor on public.exports
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin','editor'])));

-- publications
create policy publications_select_member on public.publications
  for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy publications_select_public_unlisted on public.publications
  for select to anon
  using (visibility = 'unlisted_link' and revoked_at is null);

create policy publications_insert_admin on public.publications
  for insert to authenticated
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

create policy publications_update_admin on public.publications
  for update to authenticated
  using ((select private.has_workspace_role(workspace_id, array['owner','admin'])))
  with check ((select private.has_workspace_role(workspace_id, array['owner','admin'])));

-- audit_logs (read-only for owners/admins)
create policy audit_logs_select_admin on public.audit_logs
  for select to authenticated
  using (workspace_id is not null and (select private.has_workspace_role(workspace_id, array['owner','admin'])));
