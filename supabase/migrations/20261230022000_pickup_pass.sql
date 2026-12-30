-- Private, short-lived handoff. Never return the PIN in inbox/chat payloads.
create table moss_swap.pickup (
  thread uuid primary key references moss_swap.requests(id) on delete cascade,
  pin text not null unique check (pin ~ '^[0-9]{6}$'),
  expires timestamptz not null,
  failures integer not null default 0 check (failures between 0 and 5)
);
revoke all on moss_swap.pickup from public,anon,authenticated;
alter table moss_swap.pickup enable row level security;

create or replace function public.moss_swaps(op text, target text default '', msg text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 pass moss_swap.pickup; candidate text;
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
   delete from moss_swap.pickup where thread=r.id;
   r.state:='cancelled';
 elsif op='send' and r.state in ('accepted','held') then
   insert into moss_swap.chat(thread,author,body) values(r.id,me,trim(msg));
 elsif op='reserve' and me=r.buyer and r.state='accepted' then
   update moss_swap.wallet set balance=balance-r.cost where member=me and balance>=r.cost;
   if not found then raise exception 'Insufficient credits'; end if;
   r.state:='held';
 elsif op='pickup_code' and me=r.buyer and r.state='held' then
   perform pg_advisory_xact_lock(2815182027::bigint);
   -- Reopening a code cannot reset the attempt budget or extend its lifetime.
   select * into pass from moss_swap.pickup where thread=r.id for update;
   if not found or pass.expires<=clock_timestamp() then
     delete from moss_swap.pickup where expires<=clock_timestamp();
     for i in 1..16 loop
       candidate:=lpad(((('x'||left(gen_random_uuid()::text,8))::bit(32)::bigint)%1000000)::text,6,'0');
       if candidate is distinct from pass.pin then
         insert into moss_swap.pickup(thread,pin,expires)
         values(r.id,candidate,clock_timestamp()+interval '5 minutes')
         on conflict do nothing returning * into pass;
         exit when found;
       end if;
     end loop;
     if pass.thread is null or pass.expires<=clock_timestamp() then raise exception 'Try again'; end if;
   end if;
   if pass.failures>=5 then return jsonb_build_object('error','locked'); end if;
   return jsonb_build_object('pin',pass.pin,'seconds',floor(extract(epoch from pass.expires-clock_timestamp())));
 elsif op='verify_pickup' and me=r.owner_id and r.state='held' then
   select * into pass from moss_swap.pickup where thread=r.id for update;
   if not found or pass.expires<=clock_timestamp() then return jsonb_build_object('error','expired'); end if;
   if pass.failures>=5 then return jsonb_build_object('error','locked'); end if;
   if msg is distinct from pass.pin then
     -- Return, rather than raise, so failed attempts commit.
     update moss_swap.pickup set failures=failures+1 where thread=r.id;
     return jsonb_build_object('error',case when pass.failures=4 then 'locked' else 'wrong' end);
   end if;
   delete from moss_swap.pickup where thread=r.id;
   insert into moss_swap.wallet values(r.owner_id,r.cost) on conflict(member) do update set balance=moss_swap.wallet.balance+excluded.balance;
   r.state:='completed';
 else raise exception 'Action unavailable'; end if;
 update moss_swap.requests set state=r.state,changed=now() where id=r.id;
 return 'true';
end $$;
revoke all on function public.moss_swaps(text,text,text) from public,anon;
grant execute on function public.moss_swaps(text,text,text) to authenticated;
