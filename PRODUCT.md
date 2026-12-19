# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
G-TEC Education's own employees across its legal entities and locations (franchise centre staff out of scope).
Personas from PRD 4.2, against which UI decisions are tested:
- Neha, HR Executive (Kochi HQ): desktop all day; creates employees, verifies documents, runs onboarding, generates letters.
- Priya, Department Manager: phone between classes, laptop evenings; approves leave and overtime, watches team presence.
- Rahul, Faculty / Employee: phone; checks in/out, applies for leave, downloads payslips, raises tickets.
- Fathima, Area Coordinator: travels to centres on low-coverage networks; trips, expenses, advances.
Other roles: HR Head, Recruitment, Payroll/Finance, Reception/Security, Management, System Admin, Super Admin.

## Product Purpose
One governed HRMS for the whole employee lifecycle: records, attendance, leave, payroll, recruitment, onboarding,
performance, self-service, compliance, assets, expenses, visitors and reporting. Success: HR staff learn it in a day,
employees use it without training, and routine requests move to self-service.

## Positioning
Built for G-TEC's own operations: Area Coordinator travel with trip wallet, biometric entry/exit monitoring,
visitor and contractor registration, offer-letter generation, and a single approval engine across modules.

## Operating Context
- Home screen: the employee's day (check-in, balances, payslip, tasks, announcements) plus every app the role can open,
  each with a pending-items badge. Inside an app, a navy top bar lists its menus.
- Mobile under 768 px uses a bottom tab bar (Home, Attendance, Leave, Approvals, More). Offline check-in is queued and synced.
- Interaction model follows Odoo HR apps: multiple views per list, search bar with facets, record forms with status bar and chatter.

## Capabilities and Constraints
- Next.js 16 App Router + Supabase; plain CSS in `app/globals.css`; custom inline SVG icon set in `components/core.js`.
- Access is role-filtered on the server; the UI only shows apps and actions the role allows.
- Geofenced check-in for some sites; acknowledgement of announcements and policies is recorded and audited.

## Brand Commitments
- G-TEC navy #004282 carries the brand; G-TEC red #ED1C24 for badges, critical alerts and active states, never large fills (PRD 7.14).
- Logo: full-colour on navy backdrop with clear space; circular G/TEC icon only for app icon, favicon, small avatars.
- PRD 7.14 names Nippo (headings) and Aspekta (body), fallback Inter.

## Evidence on Hand
- PRD: `docs/prd/HRMS_PRD_v2.0.md`. Mid-fidelity mockups: `docs/mockups/fig1..fig8`. Logo: `public/logo.png`.
- All names and numbers in the app are seed/sample data. No real usage metrics, testimonials or attendance history exist.

## Product Principles
1. Everyday tasks first: check in, apply for leave, see balances and payslip, act on approvals, without searching.
2. Show only real data; never invent working hours, priorities or history the server does not provide.
3. Status never by colour alone; text or icon always accompanies it.
4. One shell for every module, so new apps slot in without new patterns.

## Accessibility & Inclusion
WCAG 2.1 AA (PRD 7.16): 4.5:1 text contrast, visible focus on every control, full keyboard operation,
labels on all inputs, 44 px touch targets on mobile, reduced-motion respected.
