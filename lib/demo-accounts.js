// Demo sign-ins shown on the login page: [login name, display name, label, roles].
// roles must match lib/server/seed.js (tests/demo-accounts.test.mjs checks this).
export const DEMO = [
  ['admin', 'Admin', 'Super Admin', ['su']],
  ['meera', 'Meera', 'HR', ['hr']],
  ['anil', 'Anil', 'CEO (Department Manager)', ['dm']],
  ['fathima', 'Fathima', 'Area Coordinator', ['ac']],
  ['anjali', 'Anjali', 'Reception / Security', ['rs']],
  ['rahul', 'Rahul', 'Employee', []],
];
