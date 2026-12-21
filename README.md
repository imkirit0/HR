# G-TEC HRMS

Human Resource Management System built from `HRMS_PRD_v2.0_GTEC.docx` (text copy in `docs/prd/`, mockups in `docs/mockups/`).
Stack: **Next.js 16 (App Router) + Supabase** (Postgres, Auth, Storage).

## Run it locally

Needs Node 20.9+ and Docker (for the local Supabase stack).

```bash
npm install
npx supabase start -x realtime,edge-runtime,logflare,vector,imgproxy,supavisor   # local Postgres, Auth, Storage
npx supabase status -o env        # copy API_URL, PUBLISHABLE_KEY, SECRET_KEY into .env.local (see .env.example)
npm run seed -- --reset           # demo data + one Supabase Auth account per demo user
npm run dev                       # http://localhost:3000
npm test                          # 14 tests: PRD acceptance scenarios, role boundaries, all-roles smoke test
```

Demo accounts are listed on the sign-in page (set `NEXT_PUBLIC_DEMO_LOGINS=1`). Every demo password is `Gtec@2026`
(change with `SEED_PASSWORD`). All names and numbers are sample data.

| Sign in as | To see |
| --- | --- |
| neha@gteceducation.com (HR Executive) | Employees, onboarding, documents, letters, departure wizard |
| priya@ (Department Manager) | Approvals inbox, team presence, team timeline |
| rahul@ (Employee) | Check-in, Time Off, payslip, tickets (also the phone layout) |
| fathima@ (Area Coordinator) | Trips, trip wallet, expenses |
| sneha@ (HR, Payroll) then admin@ (Super Admin, checker) | Payroll run: exceptions, send to checker, approve, publish |
| meera@ (HR Head), divya@ (HR, Recruitment), anjali@ (Reception), anil@ (CEO, Department Manager), rajesh@ (Finance Head, Department Manager), deepak@ (IT Administrator, Employee), admin@ (Super Admin) | Offers, pipeline, visitors, dashboards, settings, audit log |

## Use a hosted Supabase project

1. Create a project, then `npx supabase link --project-ref <ref>` and `npx supabase db push` (applies `supabase/migrations`).
2. Put the project URL, publishable key and secret key in `.env.local` (or your host's environment variables).
3. In Supabase Auth: turn **off** public sign-ups, and turn on MFA for HR, Payroll, Finance and admin users.
4. `npm run seed -- --reset` for demo data, or start empty: create the first user in Supabase Auth, then insert a matching
   `user` record with role `su` (the seed script shows the shape).
5. Schedule a daily call to `GET /api/cron` with `Authorization: Bearer $CRON_SECRET` (reminders also run opportunistically, at most hourly, while people use the app).

## Connect an eSSL X990-C fingerprint terminal

1. In the app, Super Admin: **Attendance > Devices > New**, enter the terminal's **serial number** exactly as shown on
   the device (Menu > System Info > Device Info), its location and whether it is an entry, exit or both-ways point.
2. For each employee, set **Biometric device user ID** (employee record > **HR Settings** tab) to the user ID they are enrolled under on the terminal.
3. On the terminal: **Menu > Comm. > Cloud Server Setting** (called ADMS on some firmware): server address = the
   app's host name or IP, port = the app's port (3000 locally, 443 with HTTPS when hosted), enable domain name if using a host name.
4. The terminal connects, appears **Online** under Devices, and every punch arrives within seconds. Punches whose user ID
   is not mapped to an employee are kept and flagged *unmapped*; fix the employee's ID and they count.

The terminal is identified only by its serial number (the ADMS protocol has no password), so keep it on the office
network or behind a VPN/firewall rule that only lets the terminal reach `/iclock`.

## How it is built

- `lib/server/models.js`: every record type declared once (fields, states, actions, access per role, PII category).
  The generic engine and the generic screens are driven by it, which is how one shell serves every module.
- `lib/server/engine.js`: access control from the PRD matrix, field security and masking, tracked changes, chatter,
  guarded state transitions, and the single approval engine (sequential / parallel / any-of, conditions, delegation,
  auto-approve, Super Admin override with reason).
- `lib/server/hr.js`, `payroll.js`, `ops.js`, `platform.js`: business rules per module. Statutory rates, slabs, limits
  and form names are effective-dated settings, never code.
- `lib/server/db.js` + `supabase/migrations`: records are JSON documents in one Postgres table. Browsers never touch
  the tables (RLS on, no policies); Next.js route handlers use the secret key. Each request's writes are saved in one
  transaction with optimistic version checks. The audit log is append-only (database trigger).
- `components/`: `views.js` (list, kanban, calendar, pivot, graph, activity, search bar), `form.js` (record page,
  status bar, approval path, chatter), `shell.js` (top bar, home, command palette), `screens*.js` (the mockup screens).
- `app/api/[...path]/route.js`: Supabase Auth session, 30-minute idle timeout, CSRF header check, uploads to a private
  Storage bucket, then the framework-free API in `lib/server/api.js`.

## What is in, by PRD module

Working end to end: Core HR and lifecycle (FR-01, 02), time off and attendance incl. kiosk, device push API and the
entry/exit timeline (FR-03, 18), payroll run with exceptions and maker-checker, payslips, loans, F&F (FR-04, 13, 27),
recruitment pipeline, Offer Letter Maker, candidate portal (FR-05, 19, 20), appraisals, goals, skills, 9-box (FR-06),
ESS / manager home, helpdesk (FR-07), dashboards and KPIs, pivot/graph on lists (FR-08), cases with restricted access,
POSH committee, anonymous suggestions (FR-09), expenses and Area Coordinator trips with trip wallet (FR-10, 22),
assets (FR-11), statutory calendar, policies with acknowledgement, letters from templates (FR-12, 29), approval engine
and unified inbox (FR-14), settings, users, audit log (FR-15), visitors and contractors (FR-16), budgets vs actuals
(FR-17), recognition wall (FR-21), exit feedback trends (FR-23), directory, org chart, presence (FR-24), chatter,
activities, notification centre (FR-25), search, filters, favourites, bulk actions, import/export, shortcuts (FR-26),
import with validation preview, test run and rollback (FR-28), privacy centre: notices, consents, data requests,
retention purge, breach register, data inventory (FR-30).

## Not built, or built as a seam

These need a decision, a provider or hardware that the PRD lists as open (Section 19):

- **Outbound channels**: email, WhatsApp, SMS and push are queued in an outbox (Settings, Integrations) but no provider
  is connected. In-app notifications work. Portal OTP login depends on the same providers; the portal uses an expiring link.
- **E-signature, GEMS ERP sync, bank status feedback, statutory portal filing, LMS, email-account provisioning**: not connected.
  The bank file is a generic CSV export.
- **Biometric devices**: eSSL / ZKTeco terminals (e.g. eSSL X990-C) push over ADMS to `/iclock/cdata`; other devices
  can use the generic JSON endpoint (`POST /api/device/push`). Server-to-device commands (adding users, fingerprints) are not built.
- **Payslip PDF**: payslips print to PDF from the browser; password-protected PDF generation is not built.
- **Statutory maths**: PF, ESI, PT, TDS and gratuity follow the seeded settings, which are *proposed* values. Have the
  payroll and legal advisers validate them (and run the two parallel payroll runs the PRD requires) before real use.
- **Offline**: check-ins and expense lines are queued in the browser and synced with their original time. Receipt
  photos need a connection, and there is no service worker, so the app must already be open.
- **Kiosk**: a full-screen mode inside a signed-in session; device binding (a dedicated kiosk credential) is not built.
- **Smaller P1/P2 items not built**: inline list editing, saved export templates, scheduled report emails, daily digest,
  shift roster and shift swaps, optional-holiday picking, pulse surveys, referral points, visitor kiosk with badge
  printing, GPS centre-visit check-in, one-tap approve from email, Malayalam labels, resume parsing, career site.
- **Scale**: each server instance keeps the dataset in memory and serialises requests. Fine for hundreds of staff;
  before the PRD's 10 million attendance events, move `punch`, `message` and `notification` to their own tables
  (see the note at the top of `lib/server/db.js`).
- **Fonts**: Nippo loads from Fontshare and Inter stands in for Aspekta. Self-host the licensed files for production.

## Knowledge graph of the PRD

`graphify-out/graph.html` (open in a browser), `GRAPH_REPORT.md` and `graph.json`: 257 concepts and 597 links across the
30 modules, roles, data model, business rules and releases.
