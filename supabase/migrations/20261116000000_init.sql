-- G-TEC HRMS storage on Supabase Postgres.
-- Every business record is a JSON document in `records`; the model registry (lib/server/models.js)
-- gives it shape, and the server engine enforces access. Browsers never query these tables directly:
-- RLS is on with no policies, so only the service role (used by Next.js route handlers) can read or write.

create sequence if not exists hrms_ids;        -- record ids (allocated in blocks by the app)
create sequence if not exists hrms_seq;        -- change counter: every write gets the next value

create table if not exists records (
  id      bigint primary key,
  model   text   not null,
  data    jsonb  not null,
  seq     bigint not null,
  deleted boolean not null default false
);
create index if not exists records_seq on records (seq);
create index if not exists records_model on records (model) where not deleted;

create table if not exists audit (
  id     bigint generated always as identity primary key,
  at     text, user_id bigint, uname text, action text, model text, record bigint, detail text
);
create index if not exists audit_record on audit (model, record);

-- NFR-03: the audit log is append-only, even for the service role.
create or replace function audit_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit log is immutable'; end $$;
drop trigger if exists audit_no_change on audit;
create trigger audit_no_change before update or delete on audit for each row execute function audit_immutable();

alter table records enable row level security;
alter table audit enable row level security;

-- Allocate n record ids.
create or replace function hrms_ids(n int) returns setof bigint language sql as
$$ select nextval('hrms_ids') from generate_series(1, n) $$;

-- Everything changed after `since` (0 = full load). One JSON value, so API row limits do not apply.
create or replace function hrms_pull(since bigint) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'seq',  coalesce((select max(seq) from records), 0),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'model', model, 'data', data, 'seq', seq, 'deleted', deleted))
                      from records where seq > since and (since > 0 or not deleted)), '[]'::jsonb))
$$;

-- Apply one request's writes atomically. Each write: {op: 'i'|'u'|'d', id, model, data, seq}.
-- Updates and deletes carry the seq the server last saw; a mismatch means another server instance
-- changed the row first, so the whole batch is rejected and the caller reloads and retries.
-- Returns {id: new seq} for the rows written.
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

-- Wipe (used by `npm run seed -- --reset` only).
create or replace function hrms_wipe() returns void language sql as $$ truncate records; $$;  -- audit is kept

revoke all on function hrms_ids(int), hrms_pull(bigint), hrms_push(jsonb, jsonb), hrms_wipe() from public, anon, authenticated;
grant execute on function hrms_ids(int), hrms_pull(bigint), hrms_push(jsonb, jsonb), hrms_wipe() to service_role;

-- Private bucket for employee documents, receipts and resumes; served only through the app.
insert into storage.buckets (id, name, public) values ('hrms-files', 'hrms-files', false) on conflict (id) do nothing;
