-- Reverts supabase/migrations/20261222000000_paged_pull.sql. No records are touched. Roll the app back first.
create or replace function hrms_wipe() returns void language sql as $$ truncate records; $$;  -- audit is kept
create or replace function hrms_push(writes jsonb, audits jsonb) returns jsonb language plpgsql as $$
declare w jsonb; a jsonb; s bigint; res jsonb := '{}'::jsonb; n int;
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
    res := res || jsonb_build_object(w->>'id', s);
  end loop;
  for a in select * from jsonb_array_elements(audits) loop
    insert into audit (at, user_id, uname, action, model, record, detail)
    values (a->>'at', (a->>'user')::bigint, a->>'uname', a->>'action', a->>'model', (a->>'record')::bigint, a->>'detail');
  end loop;
  return res;
end $$;
drop function if exists hrms_pull(bigint, int);
drop table if exists hrms_meta;
