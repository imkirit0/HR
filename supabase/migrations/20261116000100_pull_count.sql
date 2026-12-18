-- hrms_pull also returns the live row count, so a server instance can tell when its in-memory copy
-- has drifted (for example after a wipe and reseed) and reload in full.
create or replace function hrms_pull(since bigint) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'seq',  coalesce((select max(seq) from records), 0),
    'n',    (select count(*) from records where not deleted),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'model', model, 'data', data, 'seq', seq, 'deleted', deleted))
                      from records where seq > since and (since > 0 or not deleted)), '[]'::jsonb))
$$;
