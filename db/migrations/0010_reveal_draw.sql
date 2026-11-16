-- The organiser can show the whole draw to the group. assignments RLS is unchanged:
-- the full list only comes out of draw_pairs, and only after reveal_draw.
alter table groups add column revealed_at timestamptz,
  add constraint revealed_after_draw check (revealed_at is null or status = 'drawn');

-- Organiser only, once the names are drawn. Safe to call again.
create function reveal_draw(g uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update groups set revealed_at = coalesce(revealed_at, now())
   where id = g and owner_id = auth.uid() and status = 'drawn';
  if not found then raise exception 'Only the organiser can reveal the draw, once names are drawn'; end if;
end $$;

-- Every pair, for members of a revealed group. Nothing before the reveal.
create function draw_pairs(g uuid)
returns table (giver_id uuid, giver_name text, receiver_id uuid, receiver_name text)
language sql stable security definer set search_path = public as $$
  select gm.id, gm.display_name, rm.id, rm.display_name
    from assignments a
    join groups  gr on gr.id = a.group_id
    join members gm on gm.id = a.giver_id
    join members rm on rm.id = a.receiver_id
   where a.group_id = g and gr.revealed_at is not null and is_member(g)
   order by gm.joined_at, gm.id;
$$;

revoke execute on function reveal_draw, draw_pairs from public, anon;
grant  execute on function reveal_draw, draw_pairs to authenticated;

-- Everyone's lobby refreshes when the draw is revealed.
create trigger lobby_revealed after update of revealed_at on groups
  for each row when (old.revealed_at is distinct from new.revealed_at)
  execute function bump_lobby_group();
