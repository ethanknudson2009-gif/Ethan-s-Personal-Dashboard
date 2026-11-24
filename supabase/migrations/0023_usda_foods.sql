-- 0023: 13,000+ foods from USDA FoodData Central (public domain, CC0).
-- Food data from USDA FoodData Central (fdc.nal.usda.gov): SR Legacy (April 2018)
-- and FNDDS 2021-2023 survey foods. Loaded with scripts/usda/convert.py.
-- Numbers are per 100 g; portions are household sizes like ["1 cup", 140].

create extension if not exists pg_trgm;

create table if not exists public.usda_foods (
  id int primary key,                       -- the USDA FDC id
  source text not null check (source in ('sr', 'fndds')),
  name text not null,
  category text,
  kcal numeric(7,2) not null,
  protein numeric(6,2) not null default 0,
  carbs numeric(6,2) not null default 0,
  fat numeric(6,2) not null default 0,
  fiber numeric(6,2),
  sugar numeric(6,2),
  portions jsonb not null default '[]',
  search tsvector generated always as (to_tsvector('english', name)) stored
);
create index if not exists usda_foods_search on public.usda_foods using gin (search);
create index if not exists usda_foods_trgm on public.usda_foods using gin (name gin_trgm_ops);

-- Everyone signed in can read it; only the loader (admin) writes.
alter table public.usda_foods enable row level security;
create policy "read for signed-in" on public.usda_foods for select to authenticated using (true);

-- Search: every word must start a word in the name ("chick bre" finds
-- "Chicken, broilers or fryers, breast"); "as eaten" foods and short names first.
create or replace function public.search_usda(q text, lim int default 20)
returns setof public.usda_foods
language sql stable
set search_path = public
as $$
  with words as (
    select array_agg(w || ':*') as w
    from regexp_split_to_table(regexp_replace(lower(coalesce(q, '')), '[^a-z0-9 ]', ' ', 'g'), '\s+') as w
    where w <> ''
  ), query as (
    select to_tsquery('simple', array_to_string(w, ' & ')) as tq from words where w is not null
  )
  select f.*
  from public.usda_foods f, query
  where f.search @@ query.tq or to_tsvector('simple', f.name) @@ query.tq
  order by
    ts_rank(to_tsvector('simple', f.name), query.tq) desc,
    (f.source = 'fndds') desc,
    length(f.name) asc
  limit least(greatest(lim, 1), 50);
$$;
grant execute on function public.search_usda(text, int) to authenticated;
