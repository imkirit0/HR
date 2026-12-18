-- Six roles: Super Admin, HR, Department Manager, Area Coordinator, Reception, Employee.
-- Old roles map onto them so nobody loses access: HR Head / HR Operations / Recruitment / Payroll -> HR;
-- System Administrator / Management -> Super Admin. Every changed row gets a new seq so running servers reload it.

update records set seq = nextval('hrms_seq'), data = jsonb_set(data, '{roles}', (
  select coalesce(jsonb_agg(distinct m), '[]'::jsonb) from (
    select case r when 'hh' then 'hr' when 'ho' then 'hr' when 'rc' then 'hr' when 'pf' then 'hr'
                  when 'sa' then 'su' when 'mg' then 'su' else r end as m
    from jsonb_array_elements_text(data->'roles') as r) x))
where model = 'user' and not deleted and jsonb_typeof(data->'roles') = 'array'
  and data->'roles' ?| array['hh', 'ho', 'rc', 'pf', 'sa', 'mg'];

-- Approval steps: limit-based Finance steps (travel, offers) now go to the Super Admin; every other HR or Finance step goes to HR.
update records set seq = nextval('hrms_seq'), data = jsonb_set(data, '{steps}', (
  select coalesce(jsonb_agg(case
    when s->>'approver' = 'role:pf' and data->>'type' in ('travel', 'offer') then jsonb_set(s, '{approver}', '"role:mg"')
    when s->>'approver' in ('role:ho', 'role:pf', 'role:rc') then jsonb_set(s, '{approver}', '"role:hh"')
    else s end order by i), '[]'::jsonb)
  from jsonb_array_elements(data->'steps') with ordinality as t(s, i)))
where model = 'workflow' and not deleted and jsonb_typeof(data->'steps') = 'array'
  and exists (select 1 from jsonb_array_elements(data->'steps') s where s->>'approver' in ('role:ho', 'role:pf', 'role:rc'));

-- Workflow names follow the new approvers.
update records set seq = nextval('hrms_seq'), data = jsonb_set(data, '{name}', to_jsonb(
  replace(replace(replace(replace(data->>'name', 'Finance above', 'Super Admin above'), 'then Finance', 'then HR'), 'HR Head', 'HR'), 'Management', 'Super Admin')))
where model = 'workflow' and not deleted and data->>'name' ~ '(Finance|HR Head|Management)';
