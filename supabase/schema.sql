-- Cole este arquivo no SQL Editor do Supabase e clique em Run (uma vez).
-- Cada linha pertence a quem criou; as regras (RLS) impedem ver ou mexer nas dos outros.

create table public.pecas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null,
  bead text not null check (bead in ('2.6', '5')),
  largura int not null check (largura between 1 and 200),
  altura int not null check (altura between 1 and 250),
  celulas jsonb not null,
  total int not null,
  preco numeric(10, 2) not null,
  criado_em timestamptz not null default now()
);

create table public.estoque (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  codigo text not null,
  bead text not null check (bead in ('2.6', '5')),
  quantidade int not null check (quantidade >= 0),
  criado_em timestamptz not null default now(),
  unique (user_id, codigo, bead)
);

alter table public.pecas enable row level security;
alter table public.estoque enable row level security;

create policy "dono" on public.pecas for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dono" on public.estoque for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.pecas, public.estoque to authenticated;
