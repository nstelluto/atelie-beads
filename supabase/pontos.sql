-- Rode depois de schema.sql e fase1.sql.
-- O app só LÊ o saldo. Quem muda os pontos são as funções abaixo, dentro do banco.

create table public.pontos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  saldo int not null check (saldo >= 0)
);
create table public.fotos_usadas (
  user_id uuid not null references auth.users (id) on delete cascade,
  foto text not null check (length(foto) between 8 and 128),
  criado_em timestamptz not null default now(),
  primary key (user_id, foto)
);
create table public.compras (
  pagamento text primary key, -- id do pagamento: o mesmo aviso não credita duas vezes
  user_id uuid not null references auth.users (id) on delete cascade,
  quantidade int not null check (quantidade > 0),
  criado_em timestamptz not null default now()
);

-- RLS ligado e sem políticas: ninguém lê nem escreve direto nas tabelas.
alter table public.pontos enable row level security;
alter table public.fotos_usadas enable row level security;
alter table public.compras enable row level security;
revoke all on public.pontos, public.fotos_usadas, public.compras from anon, authenticated;

/** Saldo de quem está logado. Na primeira vez, ganha 4 pontos. */
create function public.saldo_pontos() returns int
language plpgsql security definer set search_path = '' as $$
declare s int;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro.'; end if;
  insert into public.pontos (user_id, saldo) values (auth.uid(), 4) on conflict (user_id) do nothing;
  select saldo into s from public.pontos where user_id = auth.uid();
  return s;
end $$;

create function public.foto_liberada(foto text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fotos_usadas f where f.user_id = auth.uid() and f.foto = foto_liberada.foto)
$$;

create function public.usar_ponto(foto text) returns int
language plpgsql security definer set search_path = '' as $$
declare s int; novas int;
begin
  perform public.saldo_pontos();
  insert into public.fotos_usadas (user_id, foto) values (auth.uid(), usar_ponto.foto) on conflict do nothing;
  get diagnostics novas = row_count;
  if novas = 1 then
    update public.pontos set saldo = saldo - 1 where user_id = auth.uid() and saldo > 0;
    -- o erro desfaz também o registro da foto
    if not found then raise exception 'Seus pontos acabaram.'; end if;
  end if;
  select saldo into s from public.pontos where user_id = auth.uid();
  return s;
end $$;

/** Só o servidor de pagamento (chave secreta) pode chamar, depois que o pagamento for confirmado. */
create function public.creditar_pontos(usuario uuid, quantidade int, pagamento text) returns void
language plpgsql security definer set search_path = '' as $$
declare novas int;
begin
  insert into public.compras (pagamento, user_id, quantidade)
    values (creditar_pontos.pagamento, usuario, creditar_pontos.quantidade) on conflict do nothing;
  get diagnostics novas = row_count;
  if novas = 0 then return; end if;
  insert into public.pontos (user_id, saldo) values (usuario, 4 + creditar_pontos.quantidade)
    on conflict (user_id) do update set saldo = public.pontos.saldo + creditar_pontos.quantidade;
end $$;

revoke execute on function public.saldo_pontos(), public.foto_liberada(text), public.usar_ponto(text),
  public.creditar_pontos(uuid, int, text) from public, anon, authenticated;
grant execute on function public.saldo_pontos(), public.foto_liberada(text), public.usar_ponto(text) to authenticated;
grant execute on function public.creditar_pontos(uuid, int, text) to service_role;
