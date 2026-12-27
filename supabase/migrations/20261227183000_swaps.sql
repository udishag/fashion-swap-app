begin;
create schema moss_swap;
revoke all on schema moss_swap from public, anon, authenticated;
create table moss_swap.wallet(
 member uuid primary key references auth.users(id) on delete cascade,
 balance numeric not null default 0 check(balance>=0 and balance<1000000000)
);
create function moss_swap.welcome() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into moss_swap.wallet values(new.id,3) on conflict do nothing;
 return new;
end $$;
create trigger moss_welcome after insert on auth.users for each row execute function moss_swap.welcome();
create table moss_swap.requests(
 id uuid primary key default gen_random_uuid(), piece text not null,
 owner_id uuid not null, buyer uuid not null check(buyer<>owner_id),
 title text not null, cost numeric not null check(cost>0 and cost<=100),
 state text not null default 'pending' check(state in ('pending','accepted','held','completed','declined','cancelled')),
 changed timestamptz not null default now()
);
create unique index one_reservation on moss_swap.requests(piece) where state in ('accepted','held','completed');
create unique index one_request on moss_swap.requests(piece,buyer) where state='pending';
create index incoming on moss_swap.requests(owner_id,changed);
create index outgoing on moss_swap.requests(buyer,changed);
create table moss_swap.chat(
 seq bigint generated always as identity primary key,
 thread uuid references moss_swap.requests(id) not null, author uuid not null,
 body text not null check(length(trim(body)) between 1 and 800), sent timestamptz default now()
);
create index thread_messages on moss_swap.chat(thread,seq);
create function moss_swap.before_delete() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from moss_swap.requests where old.id in (buyer,owner_id) and state in ('accepted','held')) then raise exception 'Cancel active swaps first'; end if;
 update moss_swap.requests set state='cancelled' where old.id in (buyer,owner_id) and state='pending'; return old;
end $$;
create trigger moss_leave before delete on auth.users for each row execute function moss_swap.before_delete();
create table moss_swap.blocks(member uuid, target uuid, primary key(member,target));
create table moss_swap.reports(thread uuid references moss_swap.requests(id), reporter uuid, reported_at timestamptz default now(),primary key(thread,reporter));

-- Lock listings before requests in every writer, including ordinary listing deletion.
create function moss_swap.guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from moss_swap.requests where piece=old.id::text and state in ('accepted','held','completed')) then
   raise exception 'Reserved or exchanged listing';
 end if;
 update moss_swap.requests set state='cancelled',changed=now() where piece=old.id::text and state='pending';
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
create trigger moss_guard before delete or update of id,uploaded_by,credits,title on public.items
for each row execute function moss_swap.guard();

create function public.moss_swaps(op text, target text default '', msg text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); r moss_swap.requests; item public.items; other_id uuid; result uuid;
begin
 if me is null then raise exception 'Sign in first'; end if;
 if op='unavailable' then
   return (select coalesce(jsonb_agg(piece),'[]') from moss_swap.requests where state in ('accepted','held','completed'));
 elsif op='inbox' then
   return jsonb_build_object('balance',coalesce((select balance from moss_swap.wallet where member=me),0),
    'rows',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'title',title,'cost',cost,
    'incoming',owner_id=me,'state',state,'changed',changed,'piece',piece) order by changed desc),'[]')
    from moss_swap.requests where me in (buyer,owner_id)));
 end if;
 if op='request' then
   select * into item from public.items where id::text=target for update;
   if not found or item.uploaded_by is null or item.uploaded_by::uuid=me or item.credits is null
     or item.credits::numeric is distinct from msg::numeric or exists(select from moss_swap.requests
     where piece=target and state in ('accepted','held','completed')) then raise exception 'Listing unavailable or changed'; end if;
   other_id:=item.uploaded_by::uuid;
   perform pg_advisory_xact_lock(hashtext(least(me,other_id)::text),hashtext(greatest(me,other_id)::text));
   if exists(select from moss_swap.blocks b where (b.member,b.target) in ((me,other_id),(other_id,me))) then raise exception 'Unavailable'; end if;
   insert into moss_swap.requests(piece,owner_id,buyer,title,cost) values(target,other_id,me,left(coalesce(item.title,'Piece'),120),item.credits::numeric) returning id into result;
   return to_jsonb(result);
 end if;
 select * into r from moss_swap.requests where id=target::uuid and me in (buyer,owner_id);
 if not found then raise exception 'Unavailable'; end if;
 if op='read' then
  return (select coalesce(jsonb_agg(jsonb_build_object('mine',author=me,'body',body,'sent',sent,'seq',seq) order by seq),'[]')
  from (select * from moss_swap.chat where thread=r.id order by seq desc limit 100) recent);
 end if;
 perform 1 from public.items where id::text=r.piece for update;
 select * into r from moss_swap.requests where id=target::uuid for update;
 other_id:=case when me=r.buyer then r.owner_id else r.buyer end;
 if op in ('block','report') then
   perform pg_advisory_xact_lock(hashtext(least(me,other_id)::text),hashtext(greatest(me,other_id)::text));
   insert into moss_swap.blocks values(me,other_id) on conflict do nothing;
   if op='report' then insert into moss_swap.reports(thread,reporter) values(r.id,me) on conflict do nothing; end if;
   op:='cancel';
   if r.state not in ('pending','accepted','held') then return 'true'; end if;
 end if;
 if op not in ('cancel','decline') and exists(select from moss_swap.blocks b where (b.member,b.target) in ((me,other_id),(other_id,me))) then raise exception 'Unavailable'; end if;
 if op='accept' and me=r.owner_id and r.state='pending' then
   update moss_swap.requests set state='declined',changed=now() where piece=r.piece and state='pending' and id<>r.id;
   r.state:='accepted';
 elsif op='decline' and me=r.owner_id and r.state='pending' then r.state:='declined';
 elsif op='cancel' and r.state in ('pending','accepted','held') then
   if r.state='held' then update moss_swap.wallet set balance=balance+r.cost where member=r.buyer; end if;
   r.state:='cancelled';
 elsif op='send' and r.state in ('accepted','held') then
   insert into moss_swap.chat(thread,author,body) values(r.id,me,trim(msg));
 elsif op='reserve' and me=r.buyer and r.state='accepted' then
   update moss_swap.wallet set balance=balance-r.cost where member=me and balance>=r.cost;
   if not found then raise exception 'Insufficient credits'; end if;
   r.state:='held';
 elsif op='receive' and me=r.buyer and r.state='held' then
   insert into moss_swap.wallet values(r.owner_id,r.cost) on conflict(member) do update set balance=moss_swap.wallet.balance+excluded.balance;
   r.state:='completed';
 else raise exception 'Action unavailable'; end if;
 update moss_swap.requests set state=r.state,changed=now() where id=r.id;
 return 'true';
end $$;
revoke all on function public.moss_swaps(text,text,text) from public,anon;
grant execute on function public.moss_swaps(text,text,text) to authenticated;
commit;
