-- CouponDS V5: isolated cloud tables. No existing demo data is removed.
begin;
create schema if not exists couponds_private;
revoke all on schema couponds_private from public, anon, authenticated;
grant usage on schema couponds_private to authenticated;
create table public.couponds_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table public.couponds_offers (
 code text primary key check (code ~ '^[A-Z0-9_-]{3,32}$'),
 title text not null check (char_length(title) between 1 and 120),
 discount integer not null check (discount between 1 and 100),
 min_order_cents bigint not null default 0 check (min_order_cents between 0 and 1000000000),
 usage_limit integer not null check (usage_limit between 1 and 1000000),
 used_count integer not null default 0 check (used_count between 0 and usage_limit),
 active boolean not null default true,
 expires_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.couponds_redemptions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete restrict,
 code text not null references public.couponds_offers(code) on delete restrict,
 discount integer not null check(discount between 1 and 100),
 order_cents bigint not null check(order_cents between 1 and 1000000000),
 savings_cents bigint not null check(savings_cents between 0 and order_cents),
 created_at timestamptz not null default now(),
 unique(user_id,code)
);
create index couponds_redemptions_created_idx on public.couponds_redemptions(created_at desc);
alter table public.couponds_admins enable row level security;
alter table public.couponds_offers enable row level security;
alter table public.couponds_redemptions enable row level security;
revoke all on public.couponds_admins, public.couponds_offers, public.couponds_redemptions from public, anon, authenticated;
grant select on public.couponds_admins, public.couponds_offers, public.couponds_redemptions to authenticated;
grant insert(code,title,discount,min_order_cents,usage_limit,active,expires_at) on public.couponds_offers to authenticated;
grant update(title,discount,min_order_cents,usage_limit,active,expires_at) on public.couponds_offers to authenticated;
create policy couponds_own_admin on public.couponds_admins for select to authenticated using(user_id=(select auth.uid()));
create policy couponds_visible_offers on public.couponds_offers for select to authenticated using((active and (expires_at is null or expires_at>now())) or exists(select 1 from public.couponds_admins a where a.user_id=(select auth.uid())));
create policy couponds_admin_insert on public.couponds_offers for insert to authenticated with check(exists(select 1 from public.couponds_admins a where a.user_id=(select auth.uid())));
create policy couponds_admin_update on public.couponds_offers for update to authenticated using(exists(select 1 from public.couponds_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.couponds_admins a where a.user_id=(select auth.uid())));
create policy couponds_history_scope on public.couponds_redemptions for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.couponds_admins a where a.user_id=(select auth.uid())));
-- Atomic educational redemption: lock offer, check server-side rules, insert history, update counter.
create function couponds_private.redeem(p_code text,p_order_cents bigint)
returns public.couponds_redemptions language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 offer public.couponds_offers%rowtype;
 receipt public.couponds_redemptions%rowtype;
begin
 if uid is null or coalesce(auth.jwt()->>'is_anonymous','false')='true' then raise exception 'Sign in with a registered account'; end if;
 if p_order_cents is null or p_order_cents<1 or p_order_cents>1000000000 then raise exception 'Invalid order amount'; end if;
 select * into offer from public.couponds_offers where code=upper(trim(p_code)) for update;
 if not found or not offer.active or (offer.expires_at is not null and offer.expires_at<=now()) then raise exception 'Coupon unavailable'; end if;
 if offer.used_count>=offer.usage_limit then raise exception 'Usage limit reached'; end if;
 if p_order_cents<offer.min_order_cents then raise exception 'Minimum order not met'; end if;
 if exists(select 1 from public.couponds_redemptions where user_id=uid and code=offer.code) then raise exception 'Coupon already redeemed'; end if;
 insert into public.couponds_redemptions(user_id,code,discount,order_cents,savings_cents)
 values(uid,offer.code,offer.discount,p_order_cents,round(p_order_cents::numeric*offer.discount/100)::bigint)
 returning * into receipt;
 update public.couponds_offers set used_count=used_count+1 where code=offer.code;
 return receipt;
end;
$$;
revoke all on function couponds_private.redeem(text,bigint) from public,anon,authenticated;
grant execute on function couponds_private.redeem(text,bigint) to authenticated;
create function public.couponds_redeem(p_code text,p_order_cents bigint)
returns public.couponds_redemptions language sql security invoker set search_path='' as $$ select couponds_private.redeem(p_code,p_order_cents); $$;
revoke all on function public.couponds_redeem(text,bigint) from public,anon,authenticated;
grant execute on function public.couponds_redeem(text,bigint) to authenticated;
commit;
