// Information architecture (PRD 7.1): apps, their menus and each menu's default view.
// A menu is either a generic action over a model (views, filters, group-bys) or a custom screen.
const HR = ['hh', 'ho'], PAY = ['pf', 'hh'], REC = ['rc', 'hh'], ADMIN = ['sa', 'hh'];
const mine = [['employee', '=', '$me']];
const F = (key, label, domain) => ({ key, label, domain });

export const APPS = [
  { key: 'employees', label: 'Employees', icon: 'users', color: '#004282', menus: [
    { key: 'employees', label: 'Employees', model: 'employee', views: ['kanban', 'list', 'activity', 'graph', 'pivot'], panel: true, order: 'name asc',
      cols: ['employee_code', 'name', 'job_title', 'department', 'manager', 'location', 'work_email', 'joining'], groups: ['department', 'manager', 'location', 'job', 'employee_type'],
      filters: [F('team', 'My team', [['manager', '=', '$me']]), F('probation', 'On probation', [['state', '=', 'probation']]), F('notice', 'In notice', [['state', '=', 'notice']]), F('pre', 'Pre-joining', [['state', '=', 'pre_joining']]), F('joined', 'Joined this month', [['joining', '>=', '$month']]), F('separated', 'Separated', [['state', '=', 'separated']])],
      base: [['state', 'not in', ['separated', 'withdrawn']]], baseUnless: ['separated'] },
    { key: 'departments', label: 'Departments', screen: 'departments' },
    { key: 'org', label: 'Org Chart', screen: 'orgchart' },
    { key: 'separations', label: 'Separations', model: 'separation', roles: [...HR, 'pf', 'dm'], cols: ['employee', 'reason', 'resigned_on', 'lwd', 'ff_due', 'ff_amount'], filters: [F('open', 'In progress', [['state', 'not in', ['ff_paid', 'withdrawn']]])], defaults: { f: 'open' } },
    { key: 'resign', label: 'My Resignation', model: 'separation', base: mine, cols: ['reason', 'resigned_on', 'lwd'] },
    { key: 'reporting', label: 'Reporting', model: 'employee', views: ['pivot', 'graph'], roles: [...HR, 'mg'], groups: ['department', 'location', 'employee_type', 'manager'], defaults: { g: 'department' } },
    { key: 'exit', label: 'Exit Trends', screen: 'exittrends', roles: [...HR, 'mg', 'dm'], group: 'Exit' },
    { key: 'exitfb', label: 'Exit Feedback', model: 'exit_feedback', group: 'Exit', cols: ['employee', 'reason', 'role', 'management', 'compensation', 'growth', 'interview'] },
    { key: 'documents', label: 'Documents', model: 'document', group: 'Configuration', roles: HR, cols: ['name', 'employee', 'category', 'status', 'expiry', 'version'], groups: ['category', 'status', 'employee'], filters: [F('pending', 'To verify', [['status', '=', 'pending']]), F('expiring', 'Has expiry', [['expiry', 'set', true]])] },
    { key: 'changes', label: 'Scheduled Changes', model: 'change', group: 'Configuration', roles: HR, cols: ['employee', 'summary', 'effective', 'reason'] },
    { key: 'plans', label: 'Activity Plans', model: 'plan', group: 'Configuration', roles: HR, cols: ['name', 'kind'] },
    { key: 'benefits', label: 'Benefits', model: 'benefit', group: 'Configuration', roles: [...HR, 'pf'], cols: ['employee', 'plan', 'dependants', 'renewal', 'premium'] },
  ] },
  { key: 'timeoff', label: 'Time Off', icon: 'plane', color: '#2F7EE6', menus: [
    { key: 'mine', label: 'My Time', screen: 'mytime' },
    { key: 'requests', label: 'Management', model: 'leave', roles: [...HR, 'dm', 'pf'], views: ['list', 'calendar', 'pivot'], cols: ['employee', 'type', 'from', 'to', 'days', 'reason'], groups: ['employee', 'type', 'state'], dateField: 'from', dateEnd: 'to',
      filters: [F('wait', 'To approve', [['state', 'in', ['to_approve', 'second']]]), F('approved', 'Approved', [['state', '=', 'approved']]), F('team', 'My team', [['employee', 'in', '$team']])], defaults: { f: 'wait' } },
    { key: 'timeline', label: 'Team Timeline', screen: 'teamleave', roles: [...HR, 'dm'] },
    { key: 'alloc', label: 'Allocations', model: 'leave_alloc', roles: [...HR, 'dm', 'pf'], cols: ['employee', 'type', 'days', 'year', 'kind', 'expires', 'note'], groups: ['type', 'employee', 'kind'], actions: ['bulkAllocate'] },
    { key: 'overview', label: 'Overview', model: 'leave', views: ['calendar', 'list'], roles: [...HR, 'dm', 'mg'], base: [['state', '=', 'approved']], dateField: 'from', dateEnd: 'to', cols: ['employee', 'type', 'from', 'to', 'days'] },
    { key: 'reporting', label: 'Reporting', model: 'leave', views: ['pivot', 'graph'], roles: [...HR, 'mg'], groups: ['type', 'employee', 'state'], measure: 'days', defaults: { g: 'type' }, base: [['state', '=', 'approved']] },
    { key: 'types', label: 'Leave Types', model: 'leave_type', group: 'Configuration', roles: HR, cols: ['name', 'code', 'unit', 'annual_days', 'accrual_per_month', 'sandwich', 'paid'] },
    { key: 'holidays', label: 'Holidays', model: 'holiday', group: 'Configuration', views: ['list', 'calendar'], dateField: 'date', cols: ['name', 'date', 'location', 'optional'], order: 'date asc' },
    { key: 'yearend', label: 'Year-end Processing', screen: 'yearend', group: 'Configuration', roles: HR },
  ] },
  { key: 'attendance', label: 'Attendance', icon: 'clock', color: '#0E8A8A', menus: [
    { key: 'day', label: 'Day View', screen: 'dayview' },
    { key: 'exceptions', label: 'Exceptions', screen: 'exceptions' },
    { key: 'corrections', label: 'Corrections', model: 'regularization', cols: ['employee', 'date', 'kind', 'in_time', 'out_time', 'reason'], filters: [F('mine', 'Mine', mine), F('open', 'Waiting', [['state', 'in', ['submitted', 'needs_info']]])] },
    { key: 'overtime', label: 'Overtime', model: 'overtime', cols: ['employee', 'date', 'hours', 'reason'] },
    { key: 'devices', label: 'Devices', model: 'device', roles: [...ADMIN, 'ho'], cols: ['name', 'location', 'point', 'serial', '_online', 'last_sync', '_events'] },
    { key: 'kiosk', label: 'Kiosk', screen: 'kiosk', roles: ['rs', 'sa', ...HR] },
    { key: 'reporting', label: 'Reporting', screen: 'attreport', roles: [...HR, 'dm', 'pf', 'mg'] },
    { key: 'shifts', label: 'Shifts', model: 'shift', group: 'Configuration', roles: HR, cols: ['name', 'start', 'end', 'grace_min', 'break_min', 'weekly_off'] },
    { key: 'locks', label: 'Period Locks', model: 'period_lock', group: 'Configuration', roles: [...HR, 'pf'], cols: ['period', 'kind', 'by', 'at'], readonly: true, actions: ['lockAttendance'] },
  ] },
  { key: 'payroll', label: 'Payroll', icon: 'rupee', color: '#1A9E5C', menus: [
    { key: 'runs', label: 'Payroll Runs', model: 'payroll_run', roles: PAY, cols: ['name', 'period', 'pay_group', 'kind', 'maker', 'checker'], groups: ['period', 'state'], order: 'period desc' },
    { key: 'payslips', label: 'Payslips', model: 'payslip', cols: ['employee', 'period', 'days_paid', 'lwp', 'gross', 'deductions', 'net', 'published'], groups: ['period', 'employee'], views: ['list', 'pivot'], measure: 'net', order: 'period desc', readonly: true, open: r => `/payslip/${r.id}` },
    { key: 'structures', label: 'Salary Structures', model: 'structure', roles: PAY, cols: ['name', 'grade', '_wage_share', '_wage_ok'] },
    { key: 'statutory', label: 'Statutory', screen: 'statutory', roles: PAY },
    { key: 'loans', label: 'Loans', model: 'loan', cols: ['employee', 'kind', 'amount', 'emi', 'balance', 'disbursed'], filters: [F('active', 'Active', [['state', '=', 'active']])] },
    { key: 'tax', label: 'Tax', screen: 'tax' },
    { key: 'ff', label: 'F&F Due', screen: 'ffdue', roles: [...PAY, 'ho'] },
    { key: 'adjustments', label: 'Adjustments', model: 'adjustment', group: 'Configuration', roles: PAY, cols: ['employee', 'period', 'kind', 'amount', 'note', 'run'] },
    { key: 'declarations', label: 'Declarations', model: 'declaration', group: 'Configuration', cols: ['employee', 'tax_year', 'regime', 'section_80c', 'other'] },
    { key: 'reporting', label: 'Cost Reporting', model: 'payslip', group: 'Configuration', views: ['pivot', 'graph'], roles: PAY, groups: ['period', 'employee'], measure: 'gross', defaults: { g: 'period' } },
  ] },
  { key: 'recruitment', label: 'Recruitment', icon: 'brief', color: '#8E5BD6', roles: [...REC, 'ho', 'dm', 'pf'], menus: [
    { key: 'applications', label: 'Applications', model: 'candidate', views: ['kanban', 'list', 'calendar', 'pivot'], stage: 'stage', stages: ['new', 'screening', 'interview', 'offer', 'joined'], dateField: 'interview_at', cols: ['name', 'job', 'stage', 'rating', 'source', 'recruiter', 'stage_since'], groups: ['job', 'stage', 'source', 'recruiter'],
      filters: [F('progress', 'In progress', [['stage', 'not in', ['joined', 'refused']]]), F('refused', 'Refused', [['stage', '=', 'refused']]), F('pool', 'Talent pool', [['talent_pool', '=', true]])], facetField: 'job' },
    { key: 'jobs', label: 'Job Positions', model: 'job', views: ['kanban', 'list'], cols: ['name', 'department', 'location', 'budgeted', '_filled', 'recruiting', '_new'], filters: [F('open', 'Open for hiring', [['recruiting', '=', true]])] },
    { key: 'requisitions', label: 'Requisitions', model: 'requisition', cols: ['name', 'job', 'count', 'kind', 'priority', 'budget', 'hiring_manager'] },
    { key: 'offers', label: 'Offers', model: 'offer', roles: [...REC, 'pf', 'ho'], cols: ['number', 'version', 'candidate', 'designation', 'ctc', 'joining', 'expiry'], groups: ['state', 'job'] },
    { key: 'reporting', label: 'Reporting', model: 'candidate', views: ['graph', 'pivot'], roles: REC, groups: ['stage', 'source', 'job'], defaults: { g: 'source' } },
    { key: 'templates', label: 'Offer Templates', model: 'template', group: 'Configuration', roles: REC, base: [['kind', '=', 'offer']], cols: ['name', 'kind', 'version'] },
  ] },
  { key: 'onboarding', label: 'Onboarding', icon: 'door', color: '#C2410C', roles: [...HR, 'rc'], menus: [
    { key: 'joiners', label: 'Joiners', model: 'onboarding', views: ['kanban', 'list'], stage: 'stage', stages: ['invited', 'details', 'documents', 'verified', 'joined'], cols: ['name', 'joining', 'stage', '_progress', '_docs', '_overdue'], readonlyStage: true },
    { key: 'plans', label: 'Plans', model: 'plan', cols: ['name', 'kind'] },
    { key: 'settings', label: 'Portal Settings', screen: 'settings:core' },
  ] },
  { key: 'appraisals', label: 'Appraisals', icon: 'star', color: '#E8A317', menus: [
    { key: 'mine', label: 'My Appraisals', model: 'appraisal', base: mine, cols: ['campaign', 'kind', 'self_rating', 'final_rating'] },
    { key: 'team', label: 'Team', model: 'appraisal', roles: [...HR, 'dm'], cols: ['employee', 'campaign', 'self_rating', 'manager_rating', 'potential', 'final_rating'], groups: ['state', 'campaign', 'manager'], views: ['list', 'kanban', 'pivot'], stage: 'state', readonlyStage: true },
    { key: 'campaigns', label: 'Campaigns', model: 'campaign', roles: [...HR, 'dm'], cols: ['name', 'period', 'self_deadline', 'manager_deadline', '_total', '_self_done', '_manager_done', '_done'] },
    { key: 'goals', label: 'Goals', model: 'goal', cols: ['name', 'employee', 'kpi', 'progress', 'due'], groups: ['employee'] },
    { key: 'skills', label: 'Skills', screen: 'skills' },
    { key: 'ninebox', label: '9-Box', screen: 'ninebox', roles: ['hh', 'dm'] },
    { key: 'training', label: 'Training', model: 'course', group: 'Development', cols: ['name', 'kind', 'date', 'provider', 'budget'] },
    { key: 'enrolments', label: 'Enrolments', model: 'enrolment', group: 'Development', cols: ['employee', 'course', 'status', 'completed', 'expires'], groups: ['course', 'status'] },
    { key: 'pip', label: 'Improvement Plans', model: 'pip', group: 'Development', roles: ['hh', 'dm'], cols: ['employee', 'reason', 'review_date'] },
    { key: 'catalogue', label: 'Skill Catalogue', model: 'skill', group: 'Development', roles: HR, cols: ['name', 'type'], groups: ['type'] },
  ] },
  { key: 'approvals', label: 'Approvals', icon: 'check', color: '#004282', menus: [
    { key: 'inbox', label: 'To Approve', screen: 'inbox' },
    { key: 'mine', label: 'My Requests', screen: 'myrequests' },
    { key: 'delegations', label: 'Delegations', model: 'delegation', cols: ['from', 'to', 'start', 'end', 'note'] },
    { key: 'reporting', label: 'Reporting', model: 'approval', views: ['pivot', 'graph', 'list'], roles: ['hh'], groups: ['type', 'state', 'department'], cols: ['type', 'summary', 'requester', 'submitted', 'decided'], defaults: { g: 'type' }, readonly: true, open: r => `/r/${r.model}/${r.record}` },
    { key: 'overrides', label: 'Overrides', screen: 'overrides', roles: ADMIN },
  ] },
  { key: 'travel', label: 'Travel & Expenses', icon: 'truck', color: '#0E8A8A', menus: [
    { key: 'trips', label: 'My Trips', model: 'trip', views: ['kanban', 'list'], base: mine, cols: ['name', 'destination', 'from', 'to', 'estimate', 'advance'], card: 'wallet' },
    { key: 'expenses', label: 'My Expenses', model: 'expense', base: mine, cols: ['date', 'name', 'kind', 'amount', 'trip', 'receipt', 'flags'], groups: ['trip', 'kind', 'state'], sum: 'amount' },
    { key: 'all', label: 'All Trips', model: 'trip', roles: ['pf', 'dm', 'hh'], cols: ['name', 'employee', 'destination', 'from', 'to', 'estimate', 'advance'], groups: ['employee', 'state', 'region'], filters: [F('claims', 'Claims to verify', [['state', '=', 'submitted']]), F('active', 'In progress', [['state', '=', 'in_progress']])] },
    { key: 'claims', label: 'All Expenses', model: 'expense', roles: ['pf', 'dm', 'hh'], views: ['list', 'pivot', 'graph'], cols: ['date', 'employee', 'name', 'kind', 'amount', 'trip', 'flags'], groups: ['employee', 'kind', 'trip', 'state'], measure: 'amount', sum: 'amount', filters: [F('flagged', 'Flagged', [['flags', 'set', true]])] },
    { key: 'regions', label: 'Regions', model: 'region', cols: ['employee', 'region', 'purpose', 'manager', 'from', 'to'] },
    { key: 'settings', label: 'Policy Limits', screen: 'settings:travel', group: 'Configuration', roles: PAY },
  ] },
  { key: 'helpdesk', label: 'Helpdesk', icon: 'help', color: '#BE185D', menus: [
    { key: 'mine', label: 'My Tickets', model: 'ticket', base: mine, cols: ['name', 'category', 'priority', 'assignee', 'sla_due'] },
    { key: 'queue', label: 'Team Queue', model: 'ticket', roles: HR, views: ['kanban', 'list'], stage: 'state', readonlyStage: true, cols: ['name', 'employee', 'category', 'priority', 'assignee', 'sla_due', '_sla'], groups: ['category', 'assignee', 'priority'] },
    { key: 'kb', label: 'Knowledge Base', model: 'article', views: ['kanban', 'list'], cols: ['name', 'category'] },
    { key: 'reporting', label: 'Reporting', model: 'ticket', views: ['graph', 'pivot'], roles: HR, groups: ['category', 'state', 'priority'], defaults: { g: 'category' } },
  ] },
  { key: 'visitors', label: 'Visitors', icon: 'shield', color: '#4D7C0F', menus: [
    { key: 'today', label: 'Today', screen: 'visitors' },
    { key: 'pre', label: 'Pre-registrations', model: 'visit', views: ['list', 'calendar'], dateField: 'date', base: [['date', '>=', '$today'], ['state', '=', 'expected']], cols: ['name', 'organisation', 'host', 'purpose', 'date', 'expected_in', 'expected_out'] },
    { key: 'contractors', label: 'Contractors', model: 'contractor', roles: ['rs', 'sa', 'dm', ...HR], cols: ['name', 'purpose', 'contact', 'valid_from', 'valid_to', 'areas', 'induction'] },
    { key: 'history', label: 'History', model: 'visit', cols: ['date', 'name', 'organisation', 'host', 'purpose', 'checkin', 'checkout', 'pass_code'], groups: ['date', 'host', 'state'], order: 'date desc' },
  ] },
  { key: 'assets', label: 'Assets', icon: 'box', color: '#6B7686', menus: [
    { key: 'assets', label: 'Assets', model: 'asset', roles: [...HR, 'sa'], cols: ['name', 'category', 'serial', 'employee', 'condition', 'issued', 'warranty', 'acknowledged'], groups: ['category', 'state', 'employee'], defaults: { g: 'category' } },
    { key: 'mine', label: 'My Assets', model: 'asset', base: mine, cols: ['name', 'category', 'serial', 'issued', 'acknowledged'], readonly: true },
  ] },
  { key: 'compliance', label: 'Compliance', icon: 'file', color: '#004282', menus: [
    { key: 'calendar', label: 'Calendar', model: 'compliance', roles: [...PAY, 'mg', 'ho'], views: ['calendar', 'list'], dateField: 'due', cols: ['name', 'kind', 'due', 'owner', 'challan'], filters: [F('pending', 'Pending', [['state', '=', 'pending']])] },
    { key: 'policies', label: 'Policies', screen: 'policies' },
    { key: 'announcements', label: 'Announcements', model: 'announcement', roles: HR, cols: ['name', 'publish', 'expiry', 'department', 'location', 'ack_required'] },
    { key: 'letters', label: 'Letters', model: 'letter', cols: ['number', 'employee', 'kind', 'issued'], readonly: true },
    { key: 'cases', label: 'Cases', model: 'case', cols: ['name', 'kind', 'category', 'confidentiality'], lock: true },
    { key: 'privacy', label: 'Privacy', screen: 'privacy' },
    { key: 'library', label: 'Policy Library', model: 'policy', group: 'Configuration', roles: ['hh'], cols: ['name', 'category', 'version', 'review', 'ack_required'] },
    { key: 'templates', label: 'Letter Templates', model: 'template', group: 'Configuration', roles: HR, cols: ['name', 'kind', 'version'] },
    { key: 'committee', label: 'Internal Committee', model: 'committee', group: 'Configuration', cols: ['name', 'location', 'presiding', 'members', 'external', 'term_to'] },
    { key: 'suggestions', label: 'Suggestions', model: 'suggestion', group: 'Configuration', cols: ['name', 'category', 'employee'] },
  ] },
  { key: 'recognition', label: 'Recognition', icon: 'award', color: '#E8A317', menus: [
    { key: 'wall', label: 'Wall', screen: 'wall' },
    { key: 'nominations', label: 'Nominations', model: 'nomination', cols: ['nominee', 'nominator', 'category', 'period', 'points', 'reason'], groups: ['category', 'state'] },
  ] },
  { key: 'budget', label: 'Budget', icon: 'wallet', color: '#1A9E5C', roles: ['hh', 'pf', 'mg', 'rc', 'dm'], menus: [
    { key: 'budgets', label: 'Budgets', model: 'budget', views: ['list', 'graph'], cols: ['name', 'year', 'category', 'department', 'amount', '_actual', '_variance', '_pct'], groups: ['category', 'year', 'department'], measure: 'amount', sum: 'amount' },
  ] },
  { key: 'dashboards', label: 'Dashboards', icon: 'chart', color: '#2F7EE6', menus: [
    { key: 'management', label: 'Management', screen: 'dash:management', roles: ['mg', 'hh'] }, { key: 'hr', label: 'HR', screen: 'dash:hr', roles: HR },
    { key: 'payroll', label: 'Payroll', screen: 'dash:payroll', roles: PAY }, { key: 'recruitment', label: 'Recruitment', screen: 'dash:recruitment', roles: REC }, { key: 'team', label: 'Team', screen: 'dash:team', roles: ['dm'] },
  ] },
  { key: 'settings', label: 'Settings', icon: 'gear', color: '#47515f', roles: [...ADMIN, 'pf'], menus: [
    { key: 'general', label: 'General', screen: 'settings' },
    { key: 'users', label: 'Users and Roles', screen: 'users', roles: ['sa'] },
    { key: 'workflows', label: 'Workflows', model: 'workflow', cols: ['name', 'type', 'mode', 'sla_hours'] },
    { key: 'integrations', label: 'Integrations', screen: 'integrations' },
    { key: 'import', label: 'Import', screen: 'import', roles: [...ADMIN, 'ho'] },
    { key: 'audit', label: 'Audit Log', screen: 'audit', roles: ADMIN },
    { key: 'entities', label: 'Legal Entities', model: 'entity', group: 'Organisation', cols: ['name', 'pan', 'tan', 'id_pattern', 'next_no'] },
    { key: 'locations', label: 'Locations', model: 'location', group: 'Organisation', cols: ['name', 'entity', 'type', 'state', 'geofence_m'] },
    { key: 'departments', label: 'Departments', model: 'department', group: 'Organisation', cols: ['name', 'parent', 'manager', 'cost_centre'] },
    { key: 'retention', label: 'Retention Rules', model: 'retention', group: 'Organisation', roles: ['hh', 'sa'], cols: ['name', 'model', 'months', 'action', 'last_run', 'last_count'] },
  ] },
];

const allowed = (me, x) => me.roles.includes('su') || ((!x.roles || x.roles.some(r => me.roles.includes(r))) && !(x.hideFor && x.hideFor.some(r => me.roles.includes(r))));
// Not rolled out yet: hidden from everyone's menus, nothing is deleted. Take a key out of this list to bring its app back.
export const OFF = ['recruitment', 'onboarding', 'appraisals', 'travel', 'helpdesk', 'visitors', 'assets', 'compliance', 'recognition', 'budget'];
export function appsFor(me, can, meta) {
  return APPS.filter(a => !OFF.includes(a.key) && allowed(me, a)).map(a => ({ ...a, menus: a.menus.filter(m => allowed(me, m) && (!m.model || me.roles.includes('su') || Object.keys(meta.models[m.model]?.access || {}).some(r => me.roles.includes(r)))) })).filter(a => a.menus.length);
}
export const findMenu = (apps, appKey, menuKey) => { const app = apps.find(a => a.key === appKey); return { app, menu: app?.menus.find(m => m.key === menuKey) || app?.menus[0] }; };
// Header workspaces: each groups the apps a role can open. An app not listed here falls into "More".
export const WORKSPACES = [
  { key: 'mywork', label: 'My work', apps: ['timeoff', 'attendance', 'approvals', 'travel', 'helpdesk'] },
  { key: 'people', label: 'People', apps: ['employees', 'recruitment', 'onboarding', 'appraisals', 'recognition'] },
  { key: 'operations', label: 'Operations', apps: ['payroll', 'visitors', 'assets', 'compliance', 'budget'] },
  { key: 'insights', label: 'Insights', apps: ['dashboards', 'settings'] },
];
export function workspacesFor(apps) {
  const byKey = new Map(apps.map(a => [a.key, a])); const used = new Set();
  const out = WORKSPACES.map(w => ({ ...w, apps: w.apps.map(k => byKey.get(k)).filter(Boolean) })).filter(w => w.apps.length);
  out.forEach(w => w.apps.forEach(a => used.add(a.key)));
  const rest = apps.filter(a => !used.has(a.key));
  return rest.length ? [...out, { key: 'more', label: 'More', apps: rest }] : out;
}
/** Which menu lists a model best (for breadcrumbs and smart-button links). */
export function menuFor(apps, model) { for (const a of apps) for (const m of a.menus) if (m.model === model && !m.base) return { app: a, menu: m }; for (const a of apps) for (const m of a.menus) if (m.model === model) return { app: a, menu: m }; return {}; }
