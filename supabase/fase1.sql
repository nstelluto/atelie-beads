-- Fase 1: perfil, imagem salva e galeria. Rode DEPOIS do schema.sql, uma vez.

alter table public.pecas
  add column etiquetas text[] not null default '{}',
  add column imagem text;

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 40),
  bio text not null default '' check (char_length(bio) <= 200)
);

create table public.publicacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  peca_id uuid not null unique references public.pecas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 80),
  etiquetas text[] not null default '{}',
  busca text not null check (char_length(busca) <= 400),
  bead text not null check (bead in ('2.6', '5')),
  largura int not null check (largura between 1 and 200),
  altura int not null check (altura between 1 and 250),
  maior_cm numeric not null,
  celulas jsonb not null check (jsonb_typeof(celulas) = 'array' and jsonb_array_length(celulas) <= 50000),
  total int not null,
  cores text[] not null,
  imagem text,
  oculta boolean not null default false,  -- só você muda, pelo painel (moderação)
  criado_em timestamptz not null default now()
);

create table public.denuncias (
  id uuid primary key default gen_random_uuid(),
  publicacao_id uuid not null references public.publicacoes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  motivo text not null check (char_length(motivo) between 3 and 300),
  criado_em timestamptz not null default now(),
  unique (publicacao_id, user_id)
);

alter table public.perfis enable row level security;
alter table public.publicacoes enable row level security;
alter table public.denuncias enable row level security;

-- perfis: todos leem, cada pessoa mexe no seu
create policy "ler" on public.perfis for select to anon, authenticated using (true);
create policy "criar" on public.perfis for insert to authenticated with check (id = (select auth.uid()));
create policy "mudar" on public.perfis for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- publicações: todos leem as não ocultas; só publica peça e imagem próprias
create policy "ler" on public.publicacoes for select to anon, authenticated
  using (not oculta or user_id = (select auth.uid()));
create policy "publicar" on public.publicacoes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.pecas p where p.id = peca_id and p.user_id = (select auth.uid()))
    and (imagem is null or starts_with(imagem, (select auth.uid())::text || '/'))
  );
create policy "despublicar" on public.publicacoes for delete to authenticated using (user_id = (select auth.uid()));

-- denúncias: a pessoa só envia; você lê pelo painel
create policy "denunciar" on public.denuncias for insert to authenticated with check (user_id = (select auth.uid()));

revoke all on public.perfis, public.publicacoes, public.denuncias from anon, authenticated;
grant select on public.perfis, public.publicacoes to anon, authenticated;
grant insert, update on public.perfis to authenticated;
grant insert (peca_id, user_id, titulo, etiquetas, busca, bead, largura, altura, maior_cm, celulas, total, cores, imagem), delete
  on public.publicacoes to authenticated;
grant insert on public.denuncias to authenticated;

-- imagens: depósito privado; cada pessoa tem a sua pasta
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagens', 'imagens', false, 1048576, array['image/jpeg']);

create policy "enviar na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'imagens' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "apagar da propria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'imagens' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ver propria ou publicada" on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'imagens' and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.publicacoes p where p.imagem = objects.name and not p.oculta)
    )
  );

-- exclusão de conta (LGPD): apaga o usuário; o resto vai junto em cascata
create function public.excluir_minha_conta() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;
