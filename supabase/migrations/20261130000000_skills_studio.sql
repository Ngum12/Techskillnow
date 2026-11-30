-- TechSkillNow AI Skills Studio: custom skill requests, quotations, payments, updates and files.
-- Same rule as the rest of the app: RLS on, no policies; only the service role (server routes) touches these tables.

create table public.studio_requests (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique,
  -- Secret half of the customer's private link. The reference alone never opens a request.
  access_token    text not null,
  name            text not null,
  email           text not null,
  whatsapp        text not null,
  category        text not null,
  platform        text not null,
  goal            text not null,
  problem         text not null,
  examples        text not null default '',
  status          text not null default 'submitted' check (status in (
                    'submitted', 'under_review', 'awaiting_approval', 'awaiting_deposit', 'confirmed',
                    'in_development', 'testing', 'preview_ready', 'awaiting_final_payment',
                    'delivered', 'completed', 'declined')),
  -- Team assessment and quotation
  feasibility     text,
  scope           text,
  target_platform text,
  quote_amount    integer check (quote_amount is null or quote_amount > 0),
  deposit_amount  integer check (deposit_amount is null or deposit_amount > 0),
  balance_amount  integer check (balance_amount is null or balance_amount >= 0),
  delivery_date   date,
  quote_sent_at   timestamptz,
  approved_at     timestamptz,
  deposit_paid_at timestamptz,
  balance_paid_at timestamptz,
  released_at     timestamptz,
  test_notes      text,
  ip_hash         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index studio_requests_status_idx on public.studio_requests (status, created_at desc);
create index studio_requests_ip_idx on public.studio_requests (ip_hash, created_at desc);

-- Messages from the team (shown to the customer) and internal notes (team only).
create table public.studio_updates (
  id          bigint generated always as identity primary key,
  request_id  uuid not null references public.studio_requests (id) on delete cascade,
  body        text not null,
  internal    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index studio_updates_request_idx on public.studio_updates (request_id, created_at);

-- Files in the private "studio" storage bucket: the customer's attachments, previews and the final package.
create table public.studio_files (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references public.studio_requests (id) on delete cascade,
  kind        text not null check (kind in ('attachment', 'preview', 'final')),
  path        text not null unique,
  name        text not null,
  size        bigint not null default 0,
  created_at  timestamptz not null default now()
);
create index studio_files_request_idx on public.studio_files (request_id, kind);

-- Deposit and balance payments. Online ones are confirmed with Fapshi on the server; manual ones by the team.
create table public.studio_payments (
  id              uuid primary key default gen_random_uuid(),
  request_id      uuid not null references public.studio_requests (id) on delete cascade,
  stage           text not null check (stage in ('deposit', 'balance')),
  amount          integer not null check (amount > 0),
  method          text not null check (method in ('fapshi', 'manual')),
  trans_id        text unique,
  status          text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'expired')),
  note            text,
  last_checked_at timestamptz,
  created_at      timestamptz not null default now(),
  paid_at         timestamptz
);
create index studio_payments_request_idx on public.studio_payments (request_id, stage);

alter table public.studio_requests enable row level security;
alter table public.studio_updates  enable row level security;
alter table public.studio_files    enable row level security;
alter table public.studio_payments enable row level security;

revoke all on public.studio_requests, public.studio_updates, public.studio_files, public.studio_payments
  from anon, authenticated;

-- Marks a payment paid exactly once and records it on the request.
-- A deposit moves an "awaiting deposit" request to "confirmed". Returns true only for the call that made the change.
create or replace function public.mark_studio_payment_paid(p_payment uuid)
returns boolean
language plpgsql
as $$
declare
  v_pay public.studio_payments%rowtype;
begin
  update public.studio_payments set status = 'paid', paid_at = now()
  where id = p_payment and status = 'pending'
  returning * into v_pay;
  if not found then
    return false;
  end if;

  if v_pay.stage = 'deposit' then
    update public.studio_requests
    set deposit_paid_at = coalesce(deposit_paid_at, now()),
        status = case when status = 'awaiting_deposit' then 'confirmed' else status end,
        updated_at = now()
    where id = v_pay.request_id;
  else
    update public.studio_requests
    set balance_paid_at = coalesce(balance_paid_at, now()), updated_at = now()
    where id = v_pay.request_id;
  end if;
  return true;
end;
$$;

revoke execute on function public.mark_studio_payment_paid(uuid) from public, anon, authenticated;
grant execute on function public.mark_studio_payment_paid(uuid) to service_role;

-- Private bucket for studio files. 50 MB per file; nothing in it is public.
insert into storage.buckets (id, name, public, file_size_limit)
values ('studio', 'studio', false, 52428800)
on conflict (id) do nothing;
