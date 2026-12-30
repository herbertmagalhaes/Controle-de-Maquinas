-- Execute este SQL no Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.maquinas (
  id uuid primary key default gen_random_uuid(),
  categoria text not null check (categoria in ('litio','chumbo','polidora','outras')),
  tecnico text,
  codigo text,
  cliente text,
  loja text,
  endereco text,
  equipamento text,
  numero_serie text,
  observacao text,
  horimetro text,
  preventiva text,
  agua_baterias boolean default false,
  data_agua date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.maquinas enable row level security;

drop policy if exists "maquinas_select_authenticated" on public.maquinas;
drop policy if exists "maquinas_insert_authenticated" on public.maquinas;
drop policy if exists "maquinas_update_authenticated" on public.maquinas;
drop policy if exists "maquinas_delete_authenticated" on public.maquinas;
drop policy if exists "maquinas_select_public" on public.maquinas;
drop policy if exists "maquinas_insert_public" on public.maquinas;
drop policy if exists "maquinas_update_public" on public.maquinas;
drop policy if exists "maquinas_delete_public" on public.maquinas;

-- Todos os usuários autenticados compartilham a mesma tabela.
create policy "maquinas_select_authenticated" on public.maquinas for select to authenticated using (true);
create policy "maquinas_insert_authenticated" on public.maquinas for insert to authenticated with check (true);
create policy "maquinas_update_authenticated" on public.maquinas for update to authenticated using (true) with check (true);
create policy "maquinas_delete_authenticated" on public.maquinas for delete to authenticated using (true);

create index if not exists maquinas_categoria_idx on public.maquinas(categoria);
create index if not exists maquinas_loja_idx on public.maquinas(loja);
create index if not exists maquinas_cliente_idx on public.maquinas(cliente);

alter table public.maquinas replica identity full;

-- Depois de executar o SQL, ative a tabela public.maquinas em
-- Database > Publications > supabase_realtime, se quiser atualizações em tempo real.

-- AUTENTICAÇÃO
-- No Supabase: Authentication > Providers > Email deve estar habilitado.
-- Para facilitar o primeiro acesso durante o teste, você pode desativar temporariamente
-- "Confirm email". Em produção, é recomendado manter a confirmação de e-mail.

alter table public.maquinas add column if not exists data_preventiva date;
