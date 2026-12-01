-- ResolveAI — Supabase PostgreSQL Schema
-- Grievance Root-Cause Intelligence & Repeat-Complaint Prevention

create extension if not exists "pgcrypto";

-- 1. Root Cause Clusters (created first because complaints references it)
create table if not exists public.root_causes (
    id uuid primary key default gen_random_uuid(),
    issue_title text not null,
    department text not null,
    location text,
    complaint_count integer not null default 1,
    avg_similarity numeric(5,2) not null default 0,
    severity text not null default 'high' check (severity in ('low', 'medium', 'high', 'critical')),
    possible_root_cause text not null,
    causal_chain jsonb not null default '[]'::jsonb,
    recommended_action text not null,
    evidence_summary text,
    status text not null default 'active' check (status in ('active', 'mitigating', 'resolved')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 2. Complaints / Grievances
create table if not exists public.complaints (
    id uuid primary key default gen_random_uuid(),
    tracking_code text unique not null,
    title text not null,
    description text not null,
    department text not null,
    location text not null,
    status text not null default 'pending' check (status in ('pending', 'in_progress', 'resolved', 'escalated')),
    severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
    is_repeat boolean not null default false,
    repeat_count integer not null default 1,
    similarity_score numeric(5,2),
    root_cause_id uuid references public.root_causes(id) on delete set null,
    ai_summary text,
    ai_category text,
    ai_recommended_action text,
    ai_confidence numeric(5,2),
    reporter_name text,
    reporter_email text,
    resolved_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 3. Prevention Center CAPA Recommendations
create table if not exists public.prevention_actions (
    id uuid primary key default gen_random_uuid(),
    root_cause_id uuid references public.root_causes(id) on delete set null,
    problem_identified text,
    underlying_cause text,
    title text not null,
    department text not null,
    owner text not null,
    priority text not null default 'high' check (priority in ('low', 'medium', 'high', 'critical')),
    status text not null default 'pending' check (status in ('pending', 'under_review', 'approved', 'implemented')),
    target_date date,
    expected_reduction_pct integer not null default 40,
    actual_reduction_pct integer not null default 0,
    expected_impact text,
    rationale text not null,
    checklist jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- Idempotent column upgrades if upgrading from an earlier schema version
alter table public.prevention_actions add column if not exists problem_identified text;
alter table public.prevention_actions add column if not exists underlying_cause text;
alter table public.prevention_actions add column if not exists expected_impact text;

-- 4. Gemini AI Intelligence Audit Log
create table if not exists public.ai_intelligence_logs (
    id uuid primary key default gen_random_uuid(),
    interaction_type text not null,
    prompt_or_query text not null,
    model text not null,
    response_summary text not null,
    structured_payload jsonb not null default '{}'::jsonb,
    tokens_used integer not null default 0,
    created_at timestamptz not null default now()
);

-- Indexes for fast filtering & analytics
create index if not exists idx_complaints_department on public.complaints(department);
create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_created_at on public.complaints(created_at desc);
create index if not exists idx_complaints_root_cause_id on public.complaints(root_cause_id);
create index if not exists idx_root_causes_department on public.root_causes(department);
create index if not exists idx_prevention_status on public.prevention_actions(status);
create index if not exists idx_ai_logs_created_at on public.ai_intelligence_logs(created_at desc);

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

drop trigger if exists trg_root_causes_updated_at on public.root_causes;
create trigger trg_root_causes_updated_at
    before update on public.root_causes
    for each row execute function public.set_updated_at();

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
    before update on public.complaints
    for each row execute function public.set_updated_at();

drop trigger if exists trg_prevention_actions_updated_at on public.prevention_actions;
create trigger trg_prevention_actions_updated_at
    before update on public.prevention_actions
    for each row execute function public.set_updated_at();
