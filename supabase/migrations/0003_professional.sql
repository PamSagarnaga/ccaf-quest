-- ============================================================
--  CCAF Quest — Migration 0003
--  Claude Certified Architect – Professional (CCAR-P) module.
--
--  Additive and fully separate from the Foundations tables: every
--  object here is prefixed pro_, nothing existing is altered, and
--  nothing here references a Foundations table. (Foundations
--  constrains domain to 1..5; Professional has 7 domains.)
-- ============================================================

create table if not exists pro_domains (
  number  smallint primary key check (number between 1 and 7),
  name    text     not null,
  weight  smallint not null,             -- percent of exam
  color   text
);

create table if not exists pro_tasks (
  code       text     primary key,       -- '1.1' .. '7.3'
  domain     smallint not null references pro_domains(number) on delete cascade,
  statement  text     not null,
  sort       integer  not null
);

create table if not exists pro_questions (
  id          uuid primary key,
  task_code   text references pro_tasks(code) on delete set null,
  domain      smallint not null references pro_domains(number) on delete cascade,
  stem        text not null,
  type        text not null default 'single' check (type in ('single', 'multi')),
  difficulty  smallint default 2 check (difficulty between 1 and 3),
  created_at  timestamptz default now()
);

create table if not exists pro_question_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references pro_questions(id) on delete cascade,
  label       text not null,
  body        text not null,
  is_correct  boolean not null default false,
  rationale   text,
  sort        integer not null
);

create index if not exists idx_pro_options_question on pro_question_options(question_id);
create index if not exists idx_pro_questions_domain on pro_questions(domain);
create index if not exists idx_pro_questions_task   on pro_questions(task_code);

-- World-readable reference + content; writes only via the service-role key
-- (the seed script), which bypasses RLS. Per-user results live in the existing
-- user_state table under ccarp_* keys, so no new per-user table is needed.
alter table pro_domains          enable row level security;
alter table pro_tasks            enable row level security;
alter table pro_questions        enable row level security;
alter table pro_question_options enable row level security;

do $$
declare t text;
begin
  foreach t in array array['pro_domains','pro_tasks','pro_questions','pro_question_options']
  loop
    execute format(
      'drop policy if exists "public read" on %I; create policy "public read" on %I for select using (true);',
      t, t
    );
  end loop;
end $$;
