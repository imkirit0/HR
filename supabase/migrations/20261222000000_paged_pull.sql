-- Paged pull: a cold start no longer builds the whole table as one jsonb value (Postgres caps those at about 255 MB),
-- and a wipe is spotted by an epoch number instead of counting every row on every request.
-- The one-argument hrms_pull stays, so servers still running the previous release keep working during a deploy.
-- To revert: supabase/rollbacks/20261222000000_paged_pull.sql (after rolling the app back).

create table if not exists hrms_meta (one boolean primary key default true check (one), epoch bigint not null default 1);
insert into hrms_meta default values on conflict do nothing;
alter table hrms_meta enable row level security;

-- The next `lim` rows changed after `since`, oldest change first. The caller repeats from the last row's seq until a page is short.
create or replace function hrms_pull(since bigint, lim int) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'seq',   coalesce((select max(seq) from records), 0),
    'epoch', (select epoch from hrms_meta),
    'rows',  coalesce((select jsonb_agg(jsonb_build_object('id', id, 'model', model, 'data', data, 'seq', seq, 'deleted', deleted) order by seq)
                       from (select * from records where seq > since and (since > 0 or not deleted) order by seq limit lim) r), '[]'::jsonb))
$$;

create or replace function hrms_wipe() returns void language sql as $$
  truncate records;  -- audit is kept
  update hrms_meta set epoch = epoch + 1 where one;
$$;

-- Same as before, but collects the result in arrays: appending to one jsonb value was quadratic and took seconds on large imports.
create or replace function hrms_push(writes jsonb, audits jsonb) returns jsonb language plpgsql as $$
declare w jsonb; a jsonb; s bigint; ids text[] := '{}'; seqs text[] := '{}'; n int;
begin
  perform pg_advisory_xact_lock(7426001);  -- serialise pushes so seq order equals commit order
  for w in select * from jsonb_array_elements(writes) loop
    s := nextval('hrms_seq');
    if w->>'op' = 'i' then
      insert into records (id, model, data, seq) values ((w->>'id')::bigint, w->>'model', w->'data', s);
    else
      update records set data = coalesce(w->'data', data), deleted = (w->>'op' = 'd'), seq = s
       where id = (w->>'id')::bigint and seq = (w->>'seq')::bigint;
      get diagnostics n = row_count;
      if n = 0 then raise exception 'hrms_conflict on record %', w->>'id' using errcode = '40001'; end if;
    end if;
    ids := ids || (w->>'id'); seqs := seqs || s::text;
  end loop;
  for a in select * from jsonb_array_elements(audits) loop
    insert into audit (at, user_id, uname, action, model, record, detail)
    values (a->>'at', (a->>'user')::bigint, a->>'uname', a->>'action', a->>'model', (a->>'record')::bigint, a->>'detail');
  end loop;
  return jsonb_object(ids, seqs);
end $$;

revoke all on function hrms_pull(bigint, int) from public, anon, authenticated;
grant execute on function hrms_pull(bigint, int) to service_role;
revoke all on table hrms_meta from anon, authenticated;
grant select, update on table hrms_meta to service_role;
