-- The shuffle moves to the server (lib/draw.ts, Fisher–Yates over crypto.randomInt).
-- draw_names now stores the loop it is given, after checking it covers exactly this
-- group's members once each and breaks no house rule. ids[i] gifts ids[i % n + 1].
drop function draw_names(uuid);

create function draw_names(g uuid, ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform 1 from groups
   where id = g and owner_id = auth.uid() and status = 'open'
     for update;                                  -- blocks a double click
  if not found then raise exception 'Not allowed, or names are already drawn'; end if;

  select count(*) into n from members where group_id = g;
  if n < 3 then raise exception 'A draw needs at least 3 people'; end if;

  -- Same people, each once: catches a join or removal since the server read the group.
  if coalesce(cardinality(ids), 0) <> n
     or (select count(distinct x) from unnest(ids) x) <> n
     or exists (select x from unnest(ids) x except select id from members where group_id = g) then
    raise exception 'The group changed while drawing';
  end if;

  if exists (
    select 1
      from generate_series(1, n) i
      join exclusions e
        on e.group_id = g
       and e.member_a = least(ids[i], ids[i % n + 1])
       and e.member_b = greatest(ids[i], ids[i % n + 1])
  ) then
    raise exception 'The draw breaks a house rule';
  end if;

  insert into assignments (group_id, giver_id, receiver_id)
  select g, ids[i], ids[i % n + 1] from generate_series(1, n) i;

  update groups set status = 'drawn', drawn_at = now() where id = g;
end $$;

revoke execute on function draw_names from public, anon;
grant  execute on function draw_names to authenticated;
