
HRMS
Product Requirements Document
Human Resource Management System, with UI/UX specification
Version 2.0  |  16 November 2026  |  Draft for stakeholder review
 | 
What this document is
This PRD defines what the G-TEC HRMS must do, who uses it, how each screen behaves and how delivery will be accepted. Version 2.0 keeps every requirement from version 1.0, closes the gaps found in review, and adds a complete UI/UX specification modelled on the interaction patterns of Odoo's Employees, Time Off, Attendance, Recruitment and Payroll apps, presented in the G-TEC brand.
Audience: management, HR, Finance, Operations, product owner, UX/UI design, engineering, QA and implementation teams.
 | 
Item
 | Details
 | Product
 | G-TEC HRMS (Human Resource Management System)
 | Version
 | 2.0 (supersedes 1.0)
 | Status
 | Draft for stakeholder review
 | Prepared by
 | Anaswer, G-TEC core development team
 | Basis
 | HRMS Development Blueprint (30 slides), PRD v1.0, eight requested capabilities, gap review, Odoo HR interaction patterns, current Indian labour, tax and data-protection changes
 | 
Contents
0	Document Control
1	Purpose and Conventions
2	Product Overview
3	Scope, Assumptions and Constraints
4	Users, Personas and Permissions
5	Product and UX Principles
6	Functional Requirements (FR-01 to FR-30)
7	UI/UX Specification
8	Key Workflows and State Machines
9	Business Rules and Data Handling
10	Data Model
11	Notification Matrix
12	Dashboards, Reports and KPIs
13	Non-Functional Requirements
14	Integrations and Dependencies
15	Regulatory Considerations (India)
16	Acceptance Criteria
17	Release Plan
18	Risks and Mitigations
19	Open Questions and Decisions
20	Requirements Traceability
21	Glossary
22	Approval and Sign-Off

Figures: 1 Employees kanban, 2 Employee form, 3 Time Off, 4 Approvals inbox, 5 Entry/Exit timeline, 6 Payroll run, 7 Recruitment pipeline, 8 Mobile self-service.

0. Document Control
0.1 Revision history
Version
 | Date
 | Summary
 | 1.0
 | 2026
 | Functional baseline from the 30-slide HRMS blueprint plus eight requested additions (FR-01 to FR-23).
 | 2.0
 | 16 Nov 2026
 | Adds UI/UX specification (Section 7) with screen mockups, personas, RBAC matrix, data model, state machines, notification matrix, KPI definitions, quantified NFR targets, Indian regulatory update, seven new modules (FR-24 to FR-30), priorities on every requirement, renumbered open questions with owners, and a glossary.
 | 0.2 What changed in version 2.0
Gaps found in v1.0 and how v2.0 closes them:
Gap in v1.0
 | Resolution in v2.0
 | No UI/UX direction; NFR-08 only said "responsive interfaces".
 | Section 7: app shell, view types, search and filters, form anatomy, chatter, employee screens, mobile, kiosk, design tokens, accessibility, shortcuts, screen inventory and eight annotated mockups.
 | Requirements had no priority, so release scope could not be negotiated.
 | Every requirement now has an ID (FR-xx.n) and a priority: P0, P1 or P2 (Section 1.3).
 | Roles listed but no permission matrix.
 | Section 4.3: role by module access matrix (create, read, update, approve, configure, none).
 | Users described only as job titles.
 | Section 4.2: five personas with goals, frustrations and primary device.
 | No data model; entities implied across modules.
 | Section 10: 26 core entities with key fields and relationships.
 | Workflows described as one-line chains without states.
 | Section 8.2: state machines for nine records, with allowed transitions and actors.
 | Notifications mentioned but undefined.
 | Section 11: event, recipients, channel and timing matrix.
 | KPIs named but not defined.
 | Section 12.2: formulas and data sources for each KPI.
 | NFRs had no numbers.
 | Section 13: proposed measurable targets for performance, availability, recovery and capacity.
 | Regulatory references predate current law.
 | Section 15: Labour Codes in force since 21 Nov 2025, Income Tax Act 2025 in force since 1 Apr 2026 (Form 130 and Form 138), DPDP Rules 2025 timeline.
 | Missing modules: directory/org chart, activity and messaging layer, loans, data migration, announcements, privacy/consent centre, platform UX services.
 | New FR-24 to FR-30.
 | Open questions were numbered 14 to 25 (list numbering error) and had no owner.
 | Section 19: renumbered Q-01 onwards, with owner and the release that needs the answer.
 | 1. Purpose and Conventions
1.1 Purpose
This document describes what the HRMS must do, who will use it, how its screens behave, the business workflows it supports, and the conditions used to validate delivery. It converts the functional blueprint into product requirements suitable for design, planning, implementation and testing.
1.2 Requirement language
MUST: required for the defined scope or an essential control.
SHOULD: recommended; may be sequenced by delivery planning.
MAY: optional or a configurable extension.
Where a policy value, legal threshold, allowance amount, device interface or approval matrix has not been supplied, the PRD requires it to be configurable and lists it as an open question rather than inventing a value. Values marked "proposed" are starting points for stakeholder approval.
1.3 Priority levels
Priority
 | Meaning
 | Release rule
 | P0
 | Must have. The module cannot go live without it.
 | Ships in the module's first release.
 | P1
 | Should have. Material value or control, but a manual workaround exists.
 | Ships in the module's release or the next one.
 | P2
 | Could have. Enhancement or optimisation.
 | Scheduled after the core releases, by value.
 | Rows and headings marked NEW in red were added in version 2.0.
2. Product Overview
The HRMS is a modular web and mobile platform that manages the employee lifecycle and HR operations: core records, attendance, leave, payroll, recruitment, onboarding, performance, self-service, compliance, assets, expenses, budgets and reporting. It also covers G-TEC's specific needs: Area Coordinator travel and company-funded food and accommodation, fingerprint entry and exit monitoring, visitor and contractor registration, and offer-letter generation.
2.1 Product vision
A governed, configurable and employee-centred HRMS that removes manual administration, keeps one reliable employee record, standardises approvals and supports workforce decisions, with an interface that HR staff can learn in a day and employees can use without training.
2.2 Product objectives
Maintain one authoritative employee and organisation data source.
Manage the lifecycle from requisition and onboarding through employment and separation.
Improve accuracy and visibility of attendance, leave, payroll and biometric entry/exit records.
Move routine HR requests to employee and manager self-service.
Standardise recruitment, offers, onboarding, performance and development.
Control Area Coordinator travel, stay, food expenses, advances and settlements.
Track visitors and contractors on company premises.
Give HR budget visibility, workforce analytics and management reporting.
Protect personal, payroll, biometric and sensitive employee-relations data through controlled, audited access.
2.3 Success measures
Baselines are measured in the first month after go-live of each module. Targets are proposed for approval.
Measure
 | How it is evaluated
 | Proposed target (6 months after go-live)
 | Employee data quality
 | Profile completeness, duplicate rate, correction rate, master-data reconciliation
 | 98% of active profiles complete for mandatory fields; zero duplicate IDs
 | Workflow efficiency
 | Median approval turnaround, overdue workflow count
 | Leave approved within 1 working day (median); fewer than 5% of approvals overdue
 | Attendance reliability
 | Device sync success, missing-punch rate, correction rate
 | 99% of punches synced within 15 minutes; missing punches under 2% of employee-days
 | Payroll reliability
 | Exceptions per run, post-payroll corrections
 | Zero high-severity exceptions at approval; corrections under 0.5% of payslips
 | Recruitment and onboarding
 | Time-to-hire, offer turnaround, onboarding task completion
 | Offer issued within 2 working days of selection; 95% of onboarding tasks done by day 7
 | Expense control
 | Claim processing time, policy exceptions, budget variance
 | Claims settled within 7 working days; over-limit claims flagged 100%
 | Employee service
 | Helpdesk resolution time, self-service adoption, satisfaction
 | 80% of leave and attendance requests raised on mobile or ESS; ticket CSAT 4/5
 | System governance
 | Access reviews, audit coverage, restore tests
 | Quarterly access review completed; restore test passed every quarter
 | 3. Scope, Assumptions and Constraints
3.1 In scope
Core HR, employee database, organisation and position management, lifecycle.
Time, attendance, shifts, leave, regularisation, fingerprint entry/exit, kiosk attendance.
Payroll, compensation, Indian statutory configuration, loans and advances.
Recruitment, Offer Letter Maker, onboarding portal.
Performance, skills, learning, career, engagement, recognition and rewards.
Employee and manager self-service, HR helpdesk, mobile app.
Directory, org chart, presence, activities, messaging and notification centre.
Analytics, MIS, dashboards, HR budgets.
Grievance, employee relations, exit feedback.
Benefits, expenses, Area Coordinator travel, stay and expense management, welfare.
Assets, compliance, policies, documents, announcements.
Separation and offboarding.
Workflow and approval engine, integrations, administration, data migration, privacy and consent centre.
Visitor and contractor management.
3.2 Out of scope or dependent on confirmation
Replacing finance, ERP or banking platforms; the HRMS integrates with them.
Supplying or replacing biometric hardware; the HRMS integrates with supported devices.
A procurement or hotel-booking marketplace for Area Coordinators.
Automated legal interpretation or statutory filing without validated rules and approved integrations.
Choice of programming framework, cloud provider or database engine (technical design decision).
3.3 Assumptions
The HRMS serves G-TEC's own employees across its legal entities and locations. Franchise centre staff are out of scope unless Q-01 decides otherwise.
Employees have a smartphone or shared kiosk access for self-service; a desktop is not assumed.
English is the interface language at launch; Malayalam labels for employee-facing screens are a P2 option.
Biometric devices can push or export punch logs with device user ID, timestamp and device ID.
HR policies (leave, attendance, travel, expense) will be supplied in writing before the related module is configured.
3.4 Constraints
Statutory rules change frequently (Section 15); all statutory parameters must be effective-dated configuration, never code.
Biometric and identity data fall under the DPDP Act; collection must be minimised and consented (FR-30).
The HRMS must coexist with GEMS, the ERP being rebuilt, and share master data with it rather than duplicate it.
4. Users, Personas and Permissions
4.1 User groups
User group
 | Primary capabilities
 | CEO / Management
 | View authorised company-wide workforce KPIs, HR costs, attrition, hiring, budget and compliance summaries.
 | HR Head
 | Oversee HR operations, lifecycle, approvals, compliance, budgets, reports and policy configuration.
 | HR Operations
 | Maintain employee records, onboarding, documents, requests, letters, exits and workflow queues.
 | Recruitment Team
 | Manage requisitions, vacancies, candidates, interviews, offers and onboarding handover.
 | Payroll / Finance
 | Process payroll, statutory deductions, advances, claims, settlements, budgets and reconciliations.
 | Department Manager
 | Manage team attendance, leave, overtime, approvals, performance, probation, nominations and travel approvals.
 | Employee
 | Access own profile, attendance, leave, payslips, documents, tasks, recognition and permitted requests.
 | Area Coordinator
 | View region assignment, request travel, record stay, food and travel expenses, track advances and settlements.
 | Reception / Security
 | Register visitors and contractors, issue passes, record entry and exit; no access to HR or payroll data.
 | System Administrator
 | Manage users, roles, settings, integrations, devices, workflows and technical configuration.
 | Super Admin NEW 
 | Full configuration power and the ability to override a workflow rule, always with a mandatory reason that is audited (aligned with the role model planned for the new GEMS).
 | Candidate / New Joiner
 | Access onboarding tasks, submit details and documents, respond to the offer, track joining progress.
 | All access follows least privilege. Salary, bank details, identity documents, biometric records, exit feedback, grievance and investigation records are separately restricted.
4.2 Personas  NEW
Design decisions in Section 7 are tested against these five personas.
Persona
 | Goals
 | Frustrations today
 | Primary device
 | Top tasks
 | Neha, HR Executive (Kochi HQ)
 | Keep records accurate; close joiners and exits on time
 | Chasing documents on WhatsApp; data re-typed in several sheets
 | Desktop, all day
 | Create employee, verify documents, run onboarding plans, generate letters
 | Priya, Department Manager (Academics)
 | Keep batches staffed; approve fast
 | Leave requests arrive by phone; no view of who is out
 | Phone between classes, laptop evenings
 | Approve leave and overtime, see team presence, probation reviews
 | Rahul, Faculty / Employee
 | Apply for leave, see payslip, fix a missed punch
 | Has to call HR for every small request
 | Phone
 | Check in/out, apply leave, download payslip, raise ticket
 | Fathima, Area Coordinator
 | Travel to centres without paying out of pocket for long
 | Receipts lost; settlements take weeks
 | Phone, on the road, patchy network
 | Request trip, log expenses with photos, track advance balance
 | Sneha, Payroll Officer
 | Run payroll once, correctly
 | Late attendance changes; manual checks in Excel
 | Desktop
 | Lock inputs, review exceptions, send to checker, publish payslips
 | 4.3 Access matrix  NEW
Columns: MG Management, HH HR Head, HO HR Operations, RC Recruitment, PF Payroll/Finance, DM Department Manager, EM Employee, AC Area Coordinator, RS Reception/Security, SA System Administrator.
Legend: CT assigned case team only, F configure, A approve, C create and update, R read, T own team only, O own record only, Ag aggregated only, - no access. Field-level rules in FR-01.8 apply on top of this matrix.
Module / data
 | MG
 | HH
 | HO
 | RC
 | PF
 | DM
 | EM
 | AC
 | RS
 | SA
 | Employee directory (work fields)
 | R
 | R
 | C
 | R
 | R
 | R
 | R
 | R
 | -
 | R
 | Private info, IDs, bank
 | -
 | R
 | C
 | -
 | R
 | -
 | O
 | O
 | -
 | -
 | Salary, payslips, tax
 | Ag
 | R
 | -
 | -
 | C
 | -
 | O
 | O
 | -
 | -
 | Attendance and leave
 | Ag
 | A
 | C
 | -
 | R
 | T/A
 | O
 | O
 | -
 | -
 | Biometric entry/exit events
 | Ag
 | R
 | R
 | -
 | R
 | T
 | O
 | O
 | -
 | F
 | Recruitment, offers
 | Ag
 | A
 | R
 | C
 | R
 | T/A
 | -
 | -
 | -
 | -
 | Performance, PIP
 | Ag
 | A
 | R
 | -
 | -
 | T/A
 | O
 | O
 | -
 | -
 | Travel, expenses, advances
 | Ag
 | R
 | -
 | -
 | A
 | T/A
 | O
 | O
 | -
 | -
 | Visitors, contractors
 | -
 | R
 | R
 | -
 | -
 | C
 | C
 | -
 | C
 | F
 | Grievance, ER, POSH cases
 | -
 | CT
 | -
 | -
 | -
 | -
 | O
 | O
 | -
 | -
 | Exit feedback
 | Ag
 | R
 | R
 | -
 | -
 | Ag
 | O
 | O
 | -
 | -
 | HR budget
 | A
 | C
 | -
 | R
 | C
 | T
 | -
 | -
 | -
 | -
 | Reports and dashboards
 | R
 | R
 | R
 | R
 | R
 | T
 | O
 | O
 | R
 | -
 | Settings, workflows, roles
 | -
 | F
 | -
 | -
 | F
 | -
 | -
 | -
 | -
 | F
 | Segregation of duties: the payroll maker cannot be the checker; the person who raises an expense cannot approve it; an HR user cannot approve changes to their own record or salary.
5. Product and UX Principles
5.1 Product principles
Single source of truth: employee data is entered once and reused everywhere.
Modular delivery: modules can be released, maintained and extended independently.
Configurable rules: policies, payroll parameters, allowances and approvals are configuration, effective-dated, never hardcoded.
One workflow engine: a shared approval engine powers every HR process.
Security by design: least privilege, data minimisation, masked sensitive fields.
Auditability: every important change and decision is time-stamped, attributed and traceable.
API-first: external systems connect only through controlled interfaces.
Multi-entity and multi-location ready: calendars, policies and statutory rules vary by entity and location.
5.2 UX principles  NEW
Same patterns everywhere: every module uses the same shell, control panel, views, form layout and chatter, so learning one module teaches all of them (the Odoo model).
Record-centred work: each record (employee, leave, trip, payslip) has one page holding its data, status, related counts, conversation and history.
Status is always visible: a status bar shows where a record is in its lifecycle and which action moves it forward.
Act where you look: approvals, quick edits and next actions are available inline in lists, cards and notifications.
Show the consequence before commit: balance after leave, payroll variance, budget remaining, policy breach, shown before the user submits.
Mobile first for employees and managers, desktop first for HR and payroll.
Calm by default: colour is reserved for status and exceptions; G-TEC navy carries the brand, red is used sparingly for alerts and the primary brand accent.
6. Functional Requirements
Module identifiers are used for traceability during design, development and testing. Each requirement has an ID and priority (Section 1.3). UI behaviour for these requirements is specified in Section 7.
FR-01: Core HR and Employee Database
One authoritative employee record and organisation structure reused by every module.
ID
 | Requirement
 | Priority
 | FR-01.1
 | Maintain a unified employee profile: employee ID; personal, contact and emergency details; employment history; job title, department, grade, manager, coach and location; employee category, type and work arrangement; joining, confirmation, retirement and separation dates; qualifications, certifications, skills and languages; bank and statutory details.
 | P0
 | FR-01.2
 | Store employee documents (contracts, identity proofs, certificates) with category, verification status, expiry date, reminders, version history, access control and retention period.
 | P0
 | FR-01.3
 | Maintain legal entities, business units, branches, regions, locations, departments and sub-departments, cost centres, grades and bands, designations and job families, reporting lines and organisation charts.
 | P0
 | FR-01.4
 | Separate designation, grade, job title, position and employee; track budgeted versus actual positions, vacancies and headcount plans.
 | P1
 | FR-01.5
 | Maintain employee status lifecycle, record history, duplicate checks (name + date of birth + phone, PAN, Aadhaar reference), master-data ownership and audit trail.
 | P0
 | FR-01.6
 | NEW  Effective-dated changes: transfers, manager, grade, salary and shift changes can be scheduled for a future date, are applied automatically on that date, and show as an "Upcoming change" banner on the record until then.
 | P0
 | FR-01.7
 | NEW  Employee ID generated from a configurable pattern per legal entity (for example GT-EMP-00001); IDs are never reused.
 | P0
 | FR-01.8
 | NEW  Field-level security: Private Information and Payroll tabs visible only to permitted roles; bank account and identity numbers shown masked (last four digits) with a "Reveal" action that is logged.
 | P0
 | FR-01.9
 | NEW  Archive instead of delete: archived employees disappear from default views, remain searchable with the Archived filter and keep full history.
 | P0
 | FR-01.10
 | NEW  Additional roles: an employee can hold secondary responsibilities (for example faculty and centre in-charge) with one primary role for reporting lines.
 | P1
 | FR-01.11
 | NEW  Coloured tags (Trainer, Field, Probation and so on) for quick grouping and filtering.
 | P1
 | FR-01.12
 | NEW  Profile completeness score on each record and on the HR dashboard, with the list of missing mandatory fields and a one-click "Request from employee" action.
 | P1
 | 
FR-02: Employee Lifecycle Management
Every lifecycle event is a guarded transition that triggers tasks, documents and notifications.
ID
 | Requirement
 | Priority
 | FR-02.1
 | Support lifecycle states: applicant, pre-joining, probation, confirmed, notice period, on hold, separated, rehired (state machine in Section 8.2).
 | P0
 | FR-02.2
 | Support transitions from requisition through recruitment, offer, pre-joining, onboarding, probation, confirmation, mobility, separation, final settlement and alumni/rehire.
 | P0
 | FR-02.3
 | Trigger tasks, approvals, document generation, system updates and notifications when lifecycle events occur.
 | P0
 | FR-02.4
 | Record transition eligibility, effective dates, owner, completion status, exceptions and history.
 | P0
 | FR-02.5
 | NEW  Show the lifecycle as a status bar on the employee form; transitions happen only through action buttons (Confirm, Transfer/Promote, Separate) whose guards are enforced, for example Confirm is blocked before probation end unless HR overrides with a reason.
 | P0
 | FR-02.6
 | NEW  Activity plans: reusable templates (Onboarding, Confirmation, Transfer, Offboarding) made of tasks with an assignee role and due-date offset; launched from the employee form, progress shown as a bar.
 | P0
 | FR-02.7
 | NEW  Probation tracking with reminders to manager and HR at 30, 15 and 7 days before probation end; "Extend probation" action with reason and new end date.
 | P0
 | FR-02.8
 | NEW  Rehire: reactivate an archived employee keeping prior history, with a new joining date and a configurable rule for retaining or issuing a new employee ID.
 | P1
 | 
FR-03: Time, Attendance and Leave
Accurate time records and leave that flow cleanly into payroll.
ID
 | Requirement
 | Priority
 | FR-03.1
 | Capture attendance through biometric devices and approved mobile/web methods; geo-fencing for eligible field staff; QR attendance; multiple punches; device synchronisation.
 | P0
 | FR-03.2
 | Configure missed-punch, late/early, grace period, rounding, half/full-day, overnight shift, duplicate-punch and unusual-pattern rules.
 | P0
 | FR-03.3
 | Regularisation requests with reason, manager/HR approval, exception reporting, audit trail and attendance lock/reopen controls.
 | P0
 | FR-03.4
 | Fixed, rotating, night and split shifts; weekly offs; shift swaps with approval; holiday shifts; overtime eligibility and approval; rest-period checks; roster calendar and coverage planning.
 | P1
 | FR-03.5
 | Configure leave types, accrual, carry-forward, lapse, encashment, balance adjustment, cancellation, leave without pay and location holiday calendars.
 | P0
 | FR-03.6
 | Feed approved leave, LWP and approved overtime into payroll; attendance closing with employee, manager and HR validation.
 | P0
 | FR-03.7
 | Integrate fingerprint entry/exit events and calculate on-premises duration per FR-18.
 | P0
 | FR-03.8
 | NEW  Leave units: full day, half day (first/second half) and hours, configurable per leave type.
 | P0
 | FR-03.9
 | NEW  Sandwich rule: whether weekly offs and holidays between leave days count as leave, configurable per leave type and location.
 | P0
 | FR-03.10
 | NEW  Compensatory off earned from approved work on a weekly off or holiday, with configurable expiry.
 | P0
 | FR-03.11
 | NEW  Eligibility rules per leave type: allowed during probation or notice, minimum service, maximum consecutive days, minimum notice days, gender-specific types (maternity, paternity), supporting document required after N days.
 | P0
 | FR-03.12
 | NEW  At request time show balance after approval, team members already on leave the same days, and any policy breach before submit.
 | P0
 | FR-03.13
 | NEW  Accrual plans (for example 1.5 days per month, prorated for joiners) and bulk allocation by department, location or tag.
 | P0
 | FR-03.14
 | NEW  Year-end processing for carry-forward, lapse and encashment as a batch with preview and confirmation; reversible until payroll uses it.
 | P0
 | FR-03.15
 | NEW  Optional (restricted) holidays: employee picks N holidays from a published list.
 | P1
 | FR-03.16
 | NEW  Attendance kiosk mode on a shared tablet: employee scans badge/QR or enters PIN; screen confirms name, photo and check-in/out time.
 | P1
 | FR-03.17
 | NEW  After attendance is locked for a payroll period, approved corrections become arrears or recoveries in the next payroll instead of reopening the period.
 | P0
 | 
FR-04: Payroll and Compensation
Correct, controlled payroll that keeps pace with Indian statutory change.
ID
 | Requirement
 | Priority
 | FR-04.1
 | Configure salary templates and components: basic, HRA, allowances, variable pay, incentives, overtime, bonus, arrears, revisions, joining/exit proration, LWP, reimbursements, loans and advances, recovery schedules.
 | P0
 | FR-04.2
 | Configurable Indian statutory items: TDS, EPF, ESI, Professional Tax, Labour Welfare Fund, bonus, gratuity, and state, category and wage rules.
 | P0
 | FR-04.3
 | Input validation, variance analysis, prior-month comparison, duplicate-payment detection, negative-net-pay alert, component validation, preview, maker-checker, freeze/reopen authorisation, audit trail and reconciliation.
 | P0
 | FR-04.4
 | Generate bank payment files, payslips, annual salary statements, tax projections, investment declarations and proofs, tax-regime selection, annual TDS certificate and TDS reconciliation.
 | P0
 | FR-04.5
 | Increments, promotion revisions, benchmarking, grade bands, salary ranges, pay equity, variable compensation, budget allocation and approval matrix.
 | P1
 | FR-04.6
 | NEW  Wage-definition validator: warn when wages (basic, dearness allowance, retaining allowance) fall below 50% of total remuneration for a structure or employee, since this base drives PF, ESI, bonus and gratuity under the Labour Codes. Threshold and included components are configurable.
 | P0
 | FR-04.7
 | NEW  Income Tax Act 2025 readiness: use "tax year" terminology; issue Form 130 (replacing Form 16) and prepare Form 138 data (replacing Form 24Q) for tax years from 1 April 2026, while keeping Form 16 and 24Q for FY 2025-26 and earlier. Form mapping is configuration.
 | P0
 | FR-04.8
 | NEW  Gratuity rules configurable by employment type, including pro-rata gratuity for fixed-term employees after one year of continuous service.
 | P0
 | FR-04.9
 | NEW  Full-and-final settlement due-date tracking with a configurable target (Labour Codes expect payment within two working days of separation in most cases; legal to confirm), with overdue alerts.
 | P0
 | FR-04.10
 | NEW  Payroll run as a stepped flow (inputs locked, computed, review exceptions, checker approval, bank file, payslips published); high-severity exceptions block the checker step unless overridden with a reason.
 | P0
 | FR-04.11
 | NEW  Arrears computed automatically for back-dated revisions and post-lock attendance corrections.
 | P0
 | FR-04.12
 | NEW  Payslips published to ESS with password-protected PDF and a notification; payslip layout configurable per entity.
 | P0
 | FR-04.13
 | NEW  Off-cycle runs for full-and-final, bonus and corrections; multiple pay groups by entity or location.
 | P1
 | 
FR-05: Talent Acquisition and Onboarding
From approved requisition to an active employee record without retyping.
ID
 | Requirement
 | Priority
 | FR-05.1
 | Workforce budgets, replacement and new-position requisitions, hiring priority, hiring manager, recruitment budget, job description repository.
 | P0
 | FR-05.2
 | Career portal, job posting, resume upload and parsing, candidate database, source tracking, configurable pipeline, interview scheduling, scorecards, feedback, offer approval and candidate communication.
 | P0
 | FR-05.3
 | Candidate stages (applied, screening, interview, selection, offer, joined) with disposition (refusal) reasons.
 | P0
 | FR-05.4
 | Digital onboarding: pre-joining portal, document submission and verification, offer acceptance, contract generation, e-signature, employee ID, bank and statutory data, asset and IT tasks, orientation, policy acknowledgement, department tasks.
 | P0
 | FR-05.5
 | Background verification status, discrepancies, exceptions, consent and lawful handling.
 | P1
 | FR-05.6
 | Dedicated onboarding portal and Offer Letter Maker as defined in FR-19 and FR-20.
 | P0
 | FR-05.7
 | NEW  Pipeline kanban per job position with configurable stages; each column shows count and a progress bar; cards show rating, source and recruiter; drag a card to move stage, with optional stage email or WhatsApp template.
 | P0
 | FR-05.8
 | NEW  "Days in stage" indicator; cards idle beyond a configurable number of days are highlighted.
 | P1
 | FR-05.9
 | NEW  Duplicate candidate detection by phone and email on create and on import.
 | P0
 | FR-05.10
 | NEW  Interview scheduling against interviewer calendars with invite; stage-specific scorecard forms.
 | P1
 | FR-05.11
 | NEW  Employee referral tracking with optional referral points linked to FR-21.
 | P2
 | FR-05.12
 | NEW  Talent pool: refused or withdrawn candidates searchable by skill for future roles, subject to consent and retention.
 | P2
 | 
FR-06: Performance, Skills and Talent
Reviews, goals, skills and development in one connected record.
ID
 | Requirement
 | Priority
 | FR-06.1
 | Annual, probation and confirmation reviews; goals, KPI/KRA, OKRs, competencies, self, manager and peer assessment; rating scales; approval and history.
 | P0
 | FR-06.2
 | Performance Improvement Plans with reason, expectations, milestones, manager feedback, HR review, acknowledgement, closure or extension, documents.
 | P1
 | FR-06.3
 | Training needs, calendar, internal, external and mandatory courses, learning paths, skill matrix, certification, attendance, assessment, feedback, effectiveness, budget and expiry reminders.
 | P1
 | FR-06.4
 | Career paths, job families, competency framework, skill gaps, talent pools, high-potential identification, succession, critical roles, internal job posting, transfer, promotion eligibility, leadership development.
 | P2
 | FR-06.5
 | Engagement, recognition, pulse surveys, satisfaction tracking and action plans; recognition extended by FR-21.
 | P1
 | FR-06.6
 | NEW  Appraisal campaigns: HR launches a cycle for a population with deadlines for self-assessment, manager assessment and calibration; progress dashboard by department.
 | P0
 | FR-06.7
 | NEW  Appraisal form shows self and manager ratings side by side per goal and competency, with comments and evidence attachments.
 | P0
 | FR-06.8
 | NEW  Calibration view (9-box grid of performance by potential) for HR Head and department heads.
 | P2
 | FR-06.9
 | NEW  Skills catalogue by skill type (technical, teaching, language, soft) with levels; skill search across employees, for example "Python, Expert, Kochi".
 | P1
 | 
FR-07: Employee and Manager Self-Service
Employees and managers do routine HR work themselves, mostly on mobile.
ID
 | Requirement
 | Priority
 | FR-07.1
 | Employees can request personal, address, emergency and bank updates, upload documents, apply for leave, correct attendance, view shifts, download payslips, submit tax declarations and proofs, request letters, read policies, raise HR tickets and track request status.
 | P0
 | FR-07.2
 | Managers can see team directory and attendance, approve leave, overtime and regularisation, plan shifts, run performance, training, probation, confirmation, transfer and promotion steps, see headcount and permitted documents.
 | P0
 | FR-07.3
 | HR helpdesk with categories, priorities, assignment, SLA, escalation, resolution, feedback, knowledge base and FAQ.
 | P1
 | FR-07.4
 | Mobile access to attendance, leave, approvals, payslips, notifications, directory, helpdesk, policies and document submission.
 | P0
 | FR-07.5
 | Bank and other high-risk changes require validation and approval.
 | P0
 | FR-07.6
 | NEW  ESS home: check-in/out button, leave balances, latest payslip, pending tasks and announcements on one screen (Figure 8).
 | P0
 | FR-07.7
 | NEW  Profile change requests show the approver a before/after comparison of each changed field.
 | P0
 | FR-07.8
 | NEW  Manager home: who is in, out or on leave today, pending approvals, probation ends and contract expiries in the next 30 days.
 | P1
 | FR-07.9
 | NEW  Approval delegation while the approver is on leave, with start and end dates and audit.
 | P0
 | FR-07.10
 | NEW  WhatsApp as an optional notification channel using G-TEC's existing WhatsApp Business API, for reminders and approval alerts (no sensitive data in message body).
 | P1
 | 
FR-08: HR Analytics, MIS and Management Reporting
Trusted numbers for every audience, from the same transactions.
ID
 | Requirement
 | Priority
 | FR-08.1
 | Dashboards for headcount, active employees, joiners, resignations, attrition, department and location headcount, vacancies, attendance, absenteeism, leave, overtime, payroll, training and review completion.
 | P0
 | FR-08.2
 | HR KPIs as defined in Section 12.2.
 | P0
 | FR-08.3
 | HR, recruitment, training, payroll and benefits budgets; headcount budget; actual versus budget; workforce cost; hiring and vacancy cost forecasts.
 | P1
 | FR-08.4
 | Monthly, quarterly and annual HR, headcount, attrition, attendance, payroll, recruitment, training, performance and compliance reports.
 | P0
 | FR-08.5
 | Role-specific report access and permission-controlled Excel, PDF and CSV exports.
 | P0
 | FR-08.6
 | NEW  Pivot and graph views on every list (Section 7.3) so users build their own breakdowns without developer help; saved as favourites.
 | P1
 | FR-08.7
 | NEW  Scheduled reports emailed on a set day to a set list of recipients, respecting the recipient's permissions.
 | P2
 | 
FR-09: Employee Engagement and Grievance
Safe channels for voice, complaint and case handling.
ID
 | Requirement
 | Priority
 | FR-09.1
 | Engagement and pulse surveys, satisfaction analysis, action plans, recognition and suggestions.
 | P1
 | FR-09.2
 | Grievance submission, confidential handling, category, owner, resolution, escalation, closure acknowledgement and history.
 | P0
 | FR-09.3
 | Employee relations cases: disciplinary proceedings, show-cause notices, warning letters, inquiry documents, status and resolution.
 | P1
 | FR-09.4
 | Restricted confidential area for harassment complaints and investigations, with strict access segregation, evidence handling and retention controls.
 | P0
 | FR-09.5
 | Industrial-relations case tracking and process documentation.
 | P2
 | FR-09.6
 | NEW  POSH Internal Committee configuration per location (members, presiding officer, external member, term dates) and annual report data extraction.
 | P0
 | FR-09.7
 | NEW  Anonymous suggestion and survey mode where the submitter identity is never stored.
 | P1
 | 
FR-10: Benefits, Expenses and Employee Welfare
Benefits administration and general expense claims.
ID
 | Requirement
 | Priority
 | FR-10.1
 | Medical, personal accident and term insurance eligibility, dependants, enrolment, renewal, claims tracking, communication and cost reporting.
 | P1
 | FR-10.2
 | Travel requests and approvals, advances, receipts, expense claims, mileage, local conveyance, policy validation, settlement and payroll or accounts-payable integration.
 | P0
 | FR-10.3
 | Welfare programmes, emergency assistance, welfare funds, events and benefits-utilisation reports.
 | P2
 | FR-10.4
 | Policy rules, evidence requirements, approval authority, audit and expense status tracking.
 | P0
 | FR-10.5
 | Specialised Area Coordinator workflow in FR-22.
 | P0
 | FR-10.6
 | NEW  Receipt capture by phone camera with automatic attachment to the expense line; offline capture synced when connectivity returns.
 | P0
 | 
FR-11: Asset and Inventory Management
Every company asset is traceable to a person and a state.
ID
 | Requirement
 | Priority
 | FR-11.1
 | Track laptops, desktops, mobiles, ID cards, uniforms, tools and equipment with serial number, condition, warranty, issue and return dates and acknowledgement.
 | P1
 | FR-11.2
 | Issue, transfer, repair, replacement, recovery and asset history per employee.
 | P1
 | FR-11.3
 | Create allocation tasks during onboarding; reassignment on transfer; recovery on offboarding; notify IT.
 | P1
 | FR-11.4
 | Track acknowledgement, condition, outstanding items and clearance status.
 | P1
 | FR-11.5
 | NEW  Assets smart button on the employee form shows count and opens the list of items held.
 | P1
 | 
FR-12: HR Compliance, Policies and Documents
Statutory calendar, policy library and letters from approved templates.
ID
 | Requirement
 | Priority
 | FR-12.1
 | Statutory due dates, owner, filing, challan and return status, inspection records, documents, exceptions, reminders and audit reports.
 | P0
 | FR-12.2
 | Policy repository: leave, attendance, payroll, conduct, grievance, POSH, travel and expense, recruitment, performance, disciplinary, remote work, information security, separation.
 | P0
 | FR-12.3
 | Policy version control, approval, publication, acknowledgement, review and expiry dates, history and applicability by location and category.
 | P0
 | FR-12.4
 | Generate appointment, confirmation, promotion, transfer, salary revision, experience, relieving, employment verification, warning and show-cause letters from approved templates with numbering.
 | P0
 | FR-12.5
 | Data handling, access, retention and disposal, data-principal requests, security and privacy controls (detailed in FR-30).
 | P0
 | FR-12.6
 | NEW  Template editor with merge fields, locked clauses, letterhead per entity and preview against a real employee before publishing a template version.
 | P1
 | 
FR-13: Employee Separation and Offboarding
A controlled exit that ends with access revoked and dues settled.
ID
 | Requirement
 | Priority
 | FR-13.1
 | Resignation submission, acknowledgement, manager approval, notice calculation, waiver or buyout, approved last working day.
 | P0
 | FR-13.2
 | Exit interview, knowledge transfer, department, Finance and IT clearance, asset recovery and access revocation.
 | P0
 | FR-13.3
 | Leave encashment, final payroll, gratuity and full-and-final settlement with approval and payment status.
 | P0
 | FR-13.4
 | Relieving letter, experience certificate, exit reason and rehire eligibility.
 | P0
 | FR-13.5
 | Access revoked on the approved separation date; immediate revocation for urgent cases.
 | P0
 | FR-13.6
 | Structured exit feedback through FR-23.
 | P1
 | FR-13.7
 | NEW  Departure wizard launched from the employee form: departure reason, last working day, notice waiver, offboarding plan, assets to recover, and whether to archive the user account on the last day.
 | P0
 | 
FR-14: Workflow Automation and Approval Engine
One configurable engine for every approval.
ID
 | Requirement
 | Priority
 | FR-14.1
 | Approval levels by department, location, grade, employee, amount and reporting manager; HR, Finance, functional head and management approvals.
 | P0
 | FR-14.2
 | Delegation, reminders, escalation, rejection and resubmission, history, SLA and exception handling.
 | P0
 | FR-14.3
 | Reused for leave, attendance correction, overtime, requisition, offer, salary revision, promotion, transfer, training, expense, travel, grievance, resignation and settlement.
 | P0
 | FR-14.4
 | Maker-checker separation and conflicting-role prevention.
 | P0
 | FR-14.5
 | Authorised administrators configure workflow rules without developer changes.
 | P0
 | FR-14.6
 | NEW  Unified approvals inbox across all request types with bulk approve/refuse and a context panel (Figure 4).
 | P0
 | FR-14.7
 | NEW  Rule types: sequential, parallel (all must approve) and any-of (first approver wins); conditional steps (for example add Finance when amount exceeds a limit); auto-approve rules for low-risk cases.
 | P0
 | FR-14.8
 | NEW  Super Admin override of a rule or step with mandatory reason, shown in the record history and in a weekly override report.
 | P0
 | FR-14.9
 | NEW  Secure one-tap approve or refuse from email or WhatsApp link with expiring token, for low-risk request types only.
 | P2
 | 
FR-15: IT Integration and System Administration
Reliable connections and administrable configuration.
ID
 | Requirement
 | Priority
 | FR-15.1
 | Integrate biometric, accounting, ERP, banking, email, SMS, WhatsApp, e-signature, recruitment, identity, LMS and compliance services.
 | P0
 | FR-15.2
 | APIs, credentials, synchronisation, import/export, error logs, retry, duplicate prevention, validation, status monitoring and audit trail.
 | P0
 | FR-15.3
 | Administer users and roles, settings, workflows, salary components, leave and attendance policies, notifications, imports and exports, logs, backup monitoring, disaster recovery and version management.
 | P0
 | FR-15.4
 | Shared API layer, authentication and RBAC, modular services, central HR database, workflow engine, audit and security.
 | P0
 | FR-15.5
 | Multiple locations, entities, calendars, currencies, policies and statutory rules.
 | P0
 | FR-15.6
 | NEW  GEMS integration: share employee, centre, branch and cost-centre master data with the new GEMS ERP and its CRM entry point, with one system designated as master per field (Q-03).
 | P0
 | FR-15.7
 | NEW  Settings page grouped by module with a search box and plain-language toggles; every setting shows who changed it and when.
 | P1
 | FR-15.8
 | NEW  Optional provisioning of email accounts (Google Workspace or Zoho) on onboarding and suspension on exit.
 | P2
 | 
FR-16: Visitor and Contractor Management
Know who is on the premises and why.
ID
 | Requirement
 | Priority
 | FR-16.1
 | Employee or department pre-registration and walk-in registration by reception or security.
 | P0
 | FR-16.2
 | Capture visitor name, organisation, contact, host, purpose and date.
 | P0
 | FR-16.3
 | Host approval, unique pass or QR code, check-in and check-out timestamps and visit status.
 | P0
 | FR-16.4
 | Register contractor company, purpose, validity, internal contact, worker list and permitted areas.
 | P1
 | FR-16.5
 | Capture authorisation documents, safety induction acknowledgement and work permits.
 | P1
 | FR-16.6
 | Alert on expired contractor access, overdue visitors and visits outside approved time.
 | P0
 | FR-16.7
 | Searchable history and reports with restricted reception access.
 | P0
 | FR-16.8
 | Keep visitor and contractor records separate from employee attendance and payroll.
 | P0
 | FR-16.9
 | NEW  Host notified in app and by WhatsApp when the visitor checks in.
 | P0
 | FR-16.10
 | NEW  Visitor kiosk self check-in with photo capture and badge printing.
 | P2
 | 
FR-17: HR Budget Management
Budgets that compare against real transactions automatically.
ID
 | Requirement
 | Priority
 | FR-17.1
 | Annual and monthly HR budgets.
 | P1
 | FR-17.2
 | Categories such as recruitment, salaries and benefits, training, travel, engagement, welfare, rewards and administration.
 | P1
 | FR-17.3
 | Allocation by department, location and cost centre.
 | P1
 | FR-17.4
 | Submission, review and approval workflow.
 | P1
 | FR-17.5
 | Actuals captured from connected modules to avoid double entry.
 | P1
 | FR-17.6
 | Budget versus actual amount and percentage variance.
 | P1
 | FR-17.7
 | Alerts at configured thresholds and on overspend.
 | P1
 | FR-17.8
 | Forecasts, revisions, supplementary budgets, carry-forward and period and category reports.
 | P2
 | FR-17.9
 | NEW  Budget check shown at request time: travel requests, requisitions and training show remaining budget and warn before submit.
 | P1
 | 
FR-18: Fingerprint Entry and Exit Monitoring
Factual premises time, kept separate from payable working time.
ID
 | Requirement
 | Priority
 | FR-18.1
 | Integrate fingerprint devices at entry and exit points through supported interfaces.
 | P0
 | FR-18.2
 | Map device user identifier to HRMS employee ID.
 | P0
 | FR-18.3
 | Capture punch date, time, device and entry/exit point.
 | P0
 | FR-18.4
 | Show first entry, paired exits, last exit and total on-premises duration for a day.
 | P0
 | FR-18.5
 | Employee-wise history and a current-inside view from valid unmatched entries.
 | P0
 | FR-18.6
 | Multiple entry and exit events per day.
 | P0
 | FR-18.7
 | Flag missing, duplicate, inconsistent or failed-sync events for review.
 | P0
 | FR-18.8
 | Correction requests with reason, approval and audit.
 | P0
 | FR-18.9
 | Reports for on-premises duration, first-in/last-out, daily presence and exceptions.
 | P0
 | FR-18.10
 | Premises duration is not automatically payable working time.
 | P0
 | FR-18.11
 | NEW  Day timeline view per location (Figure 5) showing paired intervals, open entries, approved field duty and exceptions against a "now" marker.
 | P0
 | FR-18.12
 | NEW  Device health screen: last sync time, events today, offline alert after a configurable gap (proposed 30 minutes).
 | P0
 | FR-18.13
 | NEW  Data minimisation: fingerprint templates stay on the device; the HRMS stores only the device user ID and punch events.
 | P0
 | 
FR-19: Offer Letter Maker
Offers only from approved templates and approved numbers.
ID
 | Requirement
 | Priority
 | FR-19.1
 | Approved templates by legal entity, location, department, job level and employment type.
 | P0
 | FR-19.2
 | Populate candidate, designation, department, manager, location, joining date and approved fields from recruitment.
 | P0
 | FR-19.3
 | Populate compensation from the approved salary structure.
 | P0
 | FR-19.4
 | Configurable probation, terms, conditions, benefits and approved clauses.
 | P0
 | FR-19.5
 | Draft preview and approval workflow across Recruitment, HR, Finance or management.
 | P0
 | FR-19.6
 | Offer number, version history and PDF output.
 | P0
 | FR-19.7
 | Delivery through the onboarding portal or email.
 | P0
 | FR-19.8
 | Track acceptance, rejection or change request; optional e-signature.
 | P0
 | FR-19.9
 | Store the final offer in the candidate and employee document record.
 | P0
 | FR-19.10
 | NEW  Offer expiry date with reminder to candidate and recruiter; expired offers move to "Expired" automatically.
 | P0
 | FR-19.11
 | NEW  Side-by-side comparison when an offer is revised (compensation and clause differences highlighted).
 | P1
 | 
FR-20: Employee Onboarding Portal
A joining experience that finishes paperwork before day one.
ID
 | Requirement
 | Priority
 | FR-20.1
 | Secure, time-limited candidate access or onboarding account.
 | P0
 | FR-20.2
 | Submit personal, contact, emergency and employment information.
 | P0
 | FR-20.3
 | Upload identity, address, education, experience and other documents.
 | P0
 | FR-20.4
 | Show verification status and allow resubmission.
 | P0
 | FR-20.5
 | Show offer and appointment documents for review and acceptance.
 | P0
 | FR-20.6
 | Joining checklist and tasks for HR, IT, administration and the department.
 | P0
 | FR-20.7
 | Track progress and overdue tasks; send reminders.
 | P0
 | FR-20.8
 | Transfer verified data into Core HR without re-entry.
 | P0
 | FR-20.9
 | NEW  Mobile-first portal with OTP login, progress bar by section, save-and-resume, and camera upload for documents.
 | P0
 | FR-20.10
 | NEW  Joiner consent capture for data processing and background verification (FR-30) before documents are collected.
 | P0
 | 
FR-21: Employee Recognition and Rewards
Visible appreciation with governance.
ID
 | Requirement
 | Priority
 | FR-21.1
 | Employee of the Month or Quarter and configurable award programmes.
 | P1
 | FR-21.2
 | Peer appreciation and manager or department nominations.
 | P1
 | FR-21.3
 | Award categories, eligibility, nomination limits and approval rules.
 | P1
 | FR-21.4
 | Recognition history on the employee profile, subject to permissions.
 | P1
 | FR-21.5
 | Optional points, certificates, badges and non-cash rewards.
 | P2
 | FR-21.6
 | Announcements, notifications and award reports.
 | P1
 | FR-21.7
 | No monetary reward posts to payroll unless explicitly approved and configured.
 | P0
 | FR-21.8
 | NEW  Recognition wall: a company feed of approved awards and appreciation, filterable by location.
 | P2
 | 
FR-22: Travel, Stay and Expense Management (Area Coordinators)
Field travel funded and settled without out-of-pocket delays.
ID
 | Requirement
 | Priority
 | FR-22.1
 | Region assignment, purpose, reporting manager and assignment dates.
 | P0
 | FR-22.2
 | Travel requests with destination, dates, purpose, mode and estimated cost.
 | P0
 | FR-22.3
 | Company-funded food and accommodation limits by role, region, duration or policy.
 | P0
 | FR-22.4
 | Accommodation name, address, check-in and check-out dates, nights and bills.
 | P0
 | FR-22.5
 | Food, transport, local conveyance and other permitted expenses with receipts.
 | P0
 | FR-22.6
 | Advances, expenses, remaining balance and amounts to return or reimburse.
 | P0
 | FR-22.7
 | Itemised claims, manager and Finance verification, approval and settlement.
 | P0
 | FR-22.8
 | Flag over-limit, missing-receipt, duplicate and out-of-date expenses.
 | P0
 | FR-22.9
 | Trip status, history and budget-versus-actual by coordinator, region and period.
 | P0
 | FR-22.10
 | NEW  Trip wallet on mobile: advance received, spent, balance and amount due back, updated as each expense is logged.
 | P0
 | FR-22.11
 | NEW  Per-diem option as an alternative to itemised food claims, configurable per region.
 | P1
 | FR-22.12
 | NEW  Mileage calculator for own-vehicle travel using configured rate per km.
 | P1
 | FR-22.13
 | NEW  Centre visit check-in with GPS location to evidence the visit (with consent).
 | P2
 | 
FR-23: Employee Exit Feedback Analysis
Learn why people leave and act on it.
ID
 | Requirement
 | Priority
 | FR-23.1
 | Configurable exit questionnaire: role, management, environment, compensation, growth, workload, culture, reason for leaving.
 | P1
 | FR-23.2
 | Ratings and optional comments; interview scheduling and status.
 | P1
 | FR-23.3
 | Categorise exit reasons; trend by department, designation, location, tenure and period.
 | P1
 | FR-23.4
 | Dashboard of common reasons and trends.
 | P1
 | FR-23.5
 | Improvement actions assigned to HR or leadership and tracked.
 | P1
 | FR-23.6
 | Identifiable feedback restricted to authorised HR; aggregated reporting elsewhere.
 | P0
 | 
FR-24: Employee Directory, Org Chart and Presence  NEW
Find anyone, see the structure, know who is in.
ID
 | Requirement
 | Priority
 | FR-24.1
 | Directory of all active employees in kanban and list views with photo, name, job title, department, work email and phone, location and tags; visible to all employees with work fields only.
 | P0
 | FR-24.2
 | Search panel on the left grouping by department and location with live counts (Figure 1).
 | P0
 | FR-24.3
 | Presence indicator on cards and forms: green present (open entry or check-in today), amber away (exited, expected back), grey not in, aeroplane icon on approved leave. Derived from FR-03 and FR-18 events.
 | P0
 | FR-24.4
 | Interactive org chart: expand and collapse levels, show manager chain and direct reports on every employee form; HR can re-assign a manager by drag and drop, which creates an effective-dated change after confirmation.
 | P1
 | FR-24.5
 | Department kanban: one card per department with headcount, open positions, absent today, pending approvals and the manager.
 | P1
 | FR-24.6
 | Birthdays and work anniversaries widget, opt-in per employee.
 | P2
 | 
FR-25: Activities, Chatter and Notification Centre  NEW
One conversation and task layer on every record, replacing side channels.
ID
 | Requirement
 | Priority
 | FR-25.1
 | Chatter on every business record: send message (notifies followers), log internal note (not visible to the employee), @mentions, attachments, followers list.
 | P0
 | FR-25.2
 | Automatic tracking of key field changes in chatter (old value, new value, who, when), for example department, manager, salary band, status.
 | P0
 | FR-25.3
 | Scheduled activities with type (to-do, call, email, upload document, approval, meeting), assignee, due date and note; colour states: red overdue, amber due today, green planned.
 | P0
 | FR-25.4
 | "My activities" menu in the top bar grouped by record type with counts, and an activity view per module (rows records, columns activity types).
 | P0
 | FR-25.5
 | Notification centre with unread count; per-user channel preferences (in-app, email, WhatsApp, mobile push) by event type, within limits set by HR.
 | P0
 | FR-25.6
 | Daily digest email option instead of individual emails.
 | P2
 | 
FR-26: Platform UX Services  NEW
Shared interface capabilities every module inherits.
ID
 | Requirement
 | Priority
 | FR-26.1
 | Global search and command palette (Ctrl+K) to jump to any menu, record or action the user is allowed to see.
 | P0
 | FR-26.2
 | Search bar with facets, predefined filters, group by, custom filter builder and saved favourites (personal or shared) on every list, kanban, calendar, pivot and graph view.
 | P0
 | FR-26.3
 | Bulk actions on selected records: approve, assign, tag, archive, export, print, edit a field.
 | P0
 | FR-26.4
 | Inline editing in list views for permitted fields, with validation.
 | P1
 | FR-26.5
 | Import wizard with template download, column mapping, validation preview, test run and error file (used by FR-28).
 | P0
 | FR-26.6
 | Export dialog with field picker and saved export templates; exports respect permissions and are logged.
 | P0
 | FR-26.7
 | Personalisation: show/hide list columns, density (comfortable or compact), default view per menu.
 | P1
 | FR-26.8
 | Keyboard shortcuts (Section 7.15).
 | P1
 | 
FR-27: Loans and Salary Advances  NEW
Previously only mentioned inside payroll; now a governed module.
ID
 | Requirement
 | Priority
 | FR-27.1
 | Employee request for salary advance or loan with amount, reason and proposed EMI.
 | P1
 | FR-27.2
 | Eligibility rules: minimum service, maximum multiple of monthly wages, one active loan at a time, not in notice period.
 | P1
 | FR-27.3
 | Approval through FR-14, disbursement through payroll or bank transfer.
 | P1
 | FR-27.4
 | Recovery schedule deducted in payroll; foreclosure; balance recovered in full-and-final.
 | P1
 | FR-27.5
 | Interest-free or interest-bearing configuration, with perquisite handling flagged for payroll review.
 | P2
 | 
FR-28: Data Migration and Bulk Import  NEW
Go live with clean, complete data.
ID
 | Requirement
 | Priority
 | FR-28.1
 | Import templates for employees, organisation, leave balances, salary structures, year-to-date payroll, loans, assets and historical attendance.
 | P0
 | FR-28.2
 | Validation preview before commit: mandatory fields, formats, duplicates, invalid references, with an error file to fix and re-upload.
 | P0
 | FR-28.3
 | Dry run and batch rollback within a configurable window.
 | P0
 | FR-28.4
 | Migration from GEMS and existing spreadsheets, with a reconciliation report (counts and totals by entity) signed off by HR and Payroll.
 | P0
 | 
FR-29: Announcements, Calendar and Policy Acknowledgement  NEW
Reach every employee and prove they saw it.
ID
 | Requirement
 | Priority
 | FR-29.1
 | Announcements targeted by entity, location, department or tag, with publish and expiry dates.
 | P1
 | FR-29.2
 | Mandatory acknowledgement for selected announcements and policies, with reminders and an acknowledgement report.
 | P0
 | FR-29.3
 | Company calendar of holidays (by location), events and deadlines, shown in ESS and the Time Off calendar.
 | P1
 | 
FR-30: Privacy and Consent Centre  NEW
DPDP Act readiness built into the product.
ID
 | Requirement
 | Priority
 | FR-30.1
 | Versioned privacy notices for employees, candidates and visitors in clear language, with acknowledgement captured and stored.
 | P0
 | FR-30.2
 | Consent capture and withdrawal for processing that needs it (for example biometric attendance alternatives, background verification, GPS check-in, WhatsApp messages).
 | P0
 | FR-30.3
 | Data-principal request handling: access, correction, erasure where lawful, grievance, with due dates and audit.
 | P0
 | FR-30.4
 | Retention schedules per data category with automated purge or anonymisation jobs and a purge log.
 | P0
 | FR-30.5
 | Personal-data breach register with assessment, notification steps and timeline.
 | P1
 | FR-30.6
 | Data inventory: which modules hold which personal data categories, purpose and retention (exportable).
 | P1
 | Why now
The DPDP Rules were notified on 13 November 2025 with an 18-month transition, so the core consent, notice and data-fiduciary obligations apply from 13 May 2027. Building these controls into the HRMS avoids retrofitting later. See Section 15.
 | 
7. UI/UX Specification [[NEW]]
This section defines how the HRMS looks and behaves. It adopts the interaction model of Odoo's HR apps (Employees, Time Off, Attendances, Recruitment, Payroll), which is proven with HR teams: a consistent app shell, multiple views of the same data, a powerful search bar, record forms with a status bar and smart buttons, and a chatter for conversation and history on every record. The visual layer uses the G-TEC brand (navy #004282, red #ED1C24, white) and stays consistent with the GEMS Omnix interface.
About the mockups
Figures 1 to 8 are mid-fidelity mockups to fix layout, hierarchy and behaviour. All names and numbers are sample data. Red numbered markers refer to the table under each figure. Final visual design follows the design tokens in Section 7.14.
 | 7.1 Information architecture
The HRMS opens on a home screen of app tiles (one tile per module the user can access, with a badge for pending items). Inside an app, a top navigation bar lists that app's menus. Employees and managers on mobile use a bottom tab bar instead (Section 7.13).
App
 | Top menus
 | Default view on open
 | Employees
 | Employees, Departments, Org Chart, Reporting, Configuration
 | Employee kanban with department search panel
 | Time Off
 | My Time, Management (to approve, allocations), Overview, Reporting, Configuration
 | My Time Off: balance cards and month calendar
 | Attendance
 | Day View, Exceptions, Devices, Kiosk, Reporting, Configuration
 | Entry/Exit day timeline for user's location
 | Payroll
 | Payroll Runs, Payslips, Salary Structures, Statutory, Loans, Reporting, Configuration
 | Payroll runs list grouped by period
 | Recruitment
 | Applications, Job Positions, Requisitions, Offers, Reporting, Configuration
 | Job positions kanban (open roles with new-application counts)
 | Onboarding
 | Joiners, Plans, Portal Settings
 | Joiners kanban by stage with progress bars
 | Appraisals
 | My Appraisals, Team, Campaigns, Goals, Skills, Reporting
 | My Appraisals list
 | Approvals
 | To Approve, My Requests, Delegations, Reporting
 | To Approve list, waiting for me
 | Travel and Expenses
 | My Trips, My Expenses, To Approve, Advances, Reporting, Configuration
 | My Trips kanban with trip wallet
 | Helpdesk
 | My Tickets, Team Queue, Knowledge Base, Reporting
 | Ticket kanban by stage
 | Visitors
 | Today, Pre-registrations, Contractors, History, Kiosk
 | Today: expected, inside, overdue
 | Assets
 | Assets, Requests, Maintenance, Reporting
 | Assets list grouped by category
 | Compliance
 | Calendar, Policies, Letters, Cases (restricted), Privacy
 | Statutory calendar month view
 | Dashboards
 | Management, HR, Payroll, Recruitment, Team
 | Role-default dashboard
 | Settings
 | General, Users and Roles, Workflows, Integrations, Devices, Audit Log
 | General settings (searchable)
 | 7.2 App shell
Top bar (navy): app-grid icon to return to home, app name, app menus (active menu underlined in red), then on the right a global search icon, chat/messages with unread badge, activities with count badge, company and location switcher (for users with multi-entity access), and the user avatar menu (profile, preferences, shortcuts, sign out).
Control panel (white, under the top bar): primary action button ("New") on the left, breadcrumb trail, record actions menu (gear), the search bar in the centre, then pager ("1-58 / 58") and view switcher on the right.
Content area: the active view. On forms, the chatter sits to the right on screens 1440 px and wider, and below the form on narrower screens.
Breadcrumbs keep the path when drilling down (Employees / Rahul Menon / Time Off). Clicking any crumb returns to that level with its filters intact.
7.3 Views
Every list of records can be shown in several views; the view switcher remembers the user's last choice per menu.
View
 | Used for
 | Key behaviours
 | Kanban
 | Employees, departments, recruitment pipeline, joiners, trips, tickets
 | Cards with avatar, key fields, tags, status and activity icon; drag between columns where the grouping is a stage; column header shows count and progress bar; quick-create at top of column.
 | List
 | Any record type, approvals, payslips, assets
 | Sortable columns, group by with collapsible groups and subtotals, multi-select checkboxes, bulk actions, optional inline edit, column picker.
 | Form
 | Single record
 | Status bar, action buttons, smart buttons, title block, tabs (notebook), chatter. See 7.5.
 | Calendar
 | Time off, shifts, interviews, statutory due dates, events
 | Day, week, month, year; colour by type or employee; click-drag to create; filter side panel.
 | Timeline (Gantt)
 | Entry/exit day view, shift roster, leave planning by team
 | Rows per employee, bars per interval, now marker, drag to move or resize where allowed.
 | Pivot
 | Headcount, payroll cost, leave taken, attrition
 | Drag dimensions to rows and columns, measures (count, sum, average), expand and collapse, download to Excel.
 | Graph
 | Trends and comparisons
 | Bar, line and pie; stacked option; click a bar to open the underlying list.
 | Activity
 | Follow-ups across records
 | Rows are records, columns are activity types, cells coloured by due state.
 | Org chart
 | Reporting structure
 | Expandable tree with photos and headcount per node.
 | Dashboard
 | Role dashboards
 | KPI tiles with trend, charts and lists; every tile drills down to the filtered list.
 | 7.4 Search, filters, group by and favourites
Typing in the search bar shows suggestions: "Search Employee for: ram", "Search Department for: ram", "Search Job Position for: ram", and so on; choosing one adds a facet chip.
Facets of the same field combine with OR; different fields combine with AND. Each facet has an x to remove it.
The dropdown at the right of the search bar has three columns: Filters (predefined, for example My Team, Active, Archived, On Probation, Joined This Month, Missing Documents), Group By (Department, Manager, Location, Job Position, Employee Type, custom field) and Favourites (save current search, optionally shared and set as default).
"Add custom filter" opens a rule builder (field, operator, value) with AND/OR groups.
The full search state is kept in the URL so a filtered list can be shared with a colleague who has the same permissions.
A left search panel appears where a hierarchy helps navigation (department tree on Employees, category on Assets) with live counts (Figure 1, marker 3).
7.5 Form anatomy
Zone
 | Content
 | Rules
 | Action buttons
 | Lifecycle actions for the current state (for example Confirm, Transfer/Promote, Letter, Separate)
 | Primary action is navy filled; destructive action is red outlined; only actions valid for the state and role appear.
 | Status bar
 | Lifecycle stages as a chevron strip
 | Current stage navy; earlier stages muted; clicking a stage is allowed only where the configuration permits manual moves.
 | Smart buttons
 | Related counts: Attendance hours, Time Off balance, Payslips, Contracts, Documents, Assets, Appraisal, Expenses
 | Each opens the related list filtered to this employee; hidden if the user lacks access; warning colour if action needed (for example documents 9 / 11).
 | Title block
 | Photo, name, job title, presence indicator, tags, key work fields in two columns
 | Linked fields (department, manager) are clickable; presence chip shows live status.
 | Notebook tabs
 | Grouped details (7.6)
 | Restricted tabs show a lock icon to permitted users and are absent for others.
 | Chatter
 | Messages, notes, activities, attachments, followers, field-change log
 | See 7.7.
 | Editing model. Forms are always editable for users with write access (no separate edit mode). When a field changes, an "Unsaved changes" chip appears with Save and Discard buttons; leaving the record autosaves if validation passes, otherwise the user is kept on the record with the invalid fields highlighted. Save is also Ctrl+S.
7.6 Employee screens
Employees kanban

Figure 1. Employees kanban with department search panel, presence and activity indicators
#
 | Element
 | Behaviour
 | 1
 | Search facets
 | Department and Active facets applied; removing a facet updates the cards and counts instantly.
 | 2
 | View switcher
 | Kanban, list, activity, org chart and graph views of the same filtered set.
 | 3
 | Search panel
 | Department tree and location list with counts; clicking a node filters; sub-departments indent.
 | 4
 | Presence dot
 | Green present, amber away, grey not in; on leave shows an aeroplane label instead (Sneha). Tooltip gives time of last event.
 | 5
 | Activity icon
 | Clock ring coloured by the most urgent activity: red overdue, amber today, green planned, grey none. Click opens the activity popover.
 | Employee form

Figure 2. Employee form with action buttons, status bar, smart buttons, tabs and chatter
#
 | Element
 | Behaviour
 | 1
 | Action buttons
 | Valid actions only. "Separate" opens the departure wizard (FR-13.7).
 | 2
 | Status bar
 | Pre-joining, Probation, Confirmed, Notice, Separated.
 | 3
 | Smart buttons
 | Live counts; Documents 9 / 11 signals two missing mandatory documents.
 | 4
 | Notebook tabs
 | Private Information and Payroll are locked tabs visible only to permitted roles.
 | 5
 | Chatter actions
 | Send message (notifies followers, including the employee), Log note (internal), Activities (schedule).
 | 6
 | Activities and history
 | Planned activities with due-state chips, then the timeline of messages and tracked field changes with effective dates.
 | Employee form tabs and fields
Tab
 | Fields
 | Visible to
 | Header
 | Photo, name, job title, tags, employee ID, work email, work mobile, department, job position, manager, coach/buddy, grade/band, presence
 | All with access to the record
 | Resume
 | Experience and education timeline, certifications with expiry
 | Employee, manager, HR
 | Work Information
 | Entity, location, work address, cost centre, employee type (permanent, fixed-term, probation, intern, consultant), work arrangement, shift and working schedule, time-off and expense approvers, timezone, joining date, confirmation date, probation end, notice period days
 | Employee, manager, HR
 | Private Information
 | Private address, personal email and phone, emergency contacts, date of birth, gender, marital status, dependants, nationality, PAN (masked), Aadhaar reference (masked), UAN, ESIC number, passport and visa, bank account (masked), education
 | Employee (own), HR, Payroll (bank and statutory only)
 | Payroll
 | Pay group, salary structure, CTC, effective-dated revisions, tax regime, PF and ESI applicability, loans, payslip history
 | Employee (own, read), Payroll, HR Head
 | Skills
 | Skill type, skill, level, last assessed
 | All employees (read), employee and manager (edit)
 | HR Settings
 | Related user account, kiosk PIN, badge ID, biometric device user ID, lifecycle dates, rehire eligibility, retention category
 | HR, System Administrator
 | Documents
 | Category, file, verification status, verified by, expiry, version
 | Employee (own), HR
 | Departments and org chart
Departments kanban: one card per department showing manager, headcount, open positions, absent today and pending approvals; each number is a link to the filtered list.
Org chart: centred on the selected employee with manager chain above and direct reports below; nodes show photo, name, title and team size; HR can drag a node onto a new manager, which opens a confirmation dialog asking for the effective date.
7.7 Chatter and activities
Chatter appears on every business record: employee, leave, trip, expense, payslip run, candidate, offer, ticket, asset, case (restricted cases have a separate restricted note stream).
Send message emails or notifies all followers; Log note is internal and shown with a tinted background; @mention notifies one person and adds them as a follower.
Tracked fields write an entry automatically: "Department: Product Wing to Academics, effective 01 Dec 2026".
Schedule activity dialog: type, due date (with shortcuts Today, Tomorrow, Next week), assignee, summary, note. Marking done asks for optional feedback and offers "Done and schedule next".
Attachments panel lists files on the record; dropping a file onto the chatter uploads it.
7.8 Time off

Figure 3. My Time Off: balance cards and calendar
#
 | Element
 | Behaviour
 | 1
 | Primary actions
 | New Time Off and Allocation Request open a side sheet; dragging across calendar days also starts a request with those dates.
 | 2
 | Balance cards
 | One card per leave type the employee is eligible for: remaining, entitlement, pending count, accrual or expiry note. Clicking a card filters the calendar to that type.
 | 3
 | Calendar
 | Approved leave solid; waiting approval dashed; public holidays from the employee's location calendar tinted red.
 | 4
 | Context panel
 | Team members on leave this week and a policy hint relevant to the selected type.
 | Request side sheet. Fields: type, dates, duration unit (full day, half day, hours), reason, attachment (required when the policy says so). A live summary line shows days counted (after sandwich rule), balance after approval and the approver. Submit is disabled with an inline explanation when a hard policy rule fails; soft rules show a warning and still allow submit.
Manager view (Management menu): list of requests to approve with bulk actions, plus a team timeline (rows employees, bars leave) for the next four weeks so overlaps are obvious.
7.9 Approvals inbox

Figure 4. Unified approvals inbox with bulk actions and context panel
#
 | Element
 | Behaviour
 | 1
 | Bulk actions
 | Appear when rows are selected; Refuse selected asks for one shared reason; Delegate opens the delegation dialog.
 | 2
 | Selection
 | Checkbox per row and a select-all in the header; selection count shown as a chip.
 | 3
 | Inline actions
 | Approve and Refuse on each row; Refuse requires remarks.
 | 4
 | Context panel
 | Shows consequences (balance after approval, team overlap, batch impact), the full approval path and remarks box for the selected row.
 | Left panel filters by request type with counts. SLA chip colours: green within SLA, amber due today, red overdue. Approving the last pending item shows an empty state ("All caught up").
7.10 Attendance and premises

Figure 5. Entry/Exit day timeline with KPIs and exceptions
#
 | Element
 | Behaviour
 | 1
 | Scope
 | Location and department facets; defaults to the user's own location.
 | 2
 | KPI tiles
 | Expected, inside now, exited, on leave, exceptions, devices online; Exceptions and an offline device turn red; every tile opens the filtered list.
 | 3
 | Now marker
 | Red vertical line at current time; open entries (inside now) are hatched green up to the marker.
 | 4
 | Exception notes
 | Missing exit, no punches while not on leave, approved field duty shown dashed so premises time is not mistaken for absence.
 | Clicking a bar opens the employee's day: raw punches with device and point, pairing result, and a "Request correction" or "Resolve" action for HR.
Kiosk mode (full-screen on a tablet at reception): large clock, "Scan badge or enter PIN", then a confirmation card with photo, name, "Checked in at 09:12" and auto-return after 5 seconds. Kiosk sessions are bound to a device and location and cannot open any other screen.
7.11 Payroll run

Figure 6. Payroll run stepper, totals, exceptions and controls
#
 | Element
 | Behaviour
 | 1
 | Stepper
 | Inputs locked, Computed, Review exceptions, Checker approval, Bank file, Payslips published. Completed steps show a tick; the current step is navy.
 | 2
 | Totals
 | Headcount, gross, deductions, net, employer contributions and change versus last period; each opens a breakdown pivot.
 | 3
 | Exceptions
 | Severity, check, scope and detail with Open and Resolve; resolving requires a note.
 | 4
 | Controls
 | Who locked inputs, maker, checker (must differ), bank format; a blocking banner explains why the next step is disabled.
 | 7.12 Recruitment pipeline

Figure 7. Recruitment pipeline kanban for one job position
#
 | Element
 | Behaviour
 | 1
 | Stage header
 | Count and progress bar (green on track, amber idle beyond the threshold); folding a column hides it.
 | 2
 | Candidate card
 | Name, applied role, rating stars, source tag, recruiter avatar; drag to the next stage.
 | 3
 | Offer stage
 | Moving to Offer opens the Offer Letter Maker with fields pre-filled (FR-19); moving to Joined triggers the onboarding portal invite (FR-20).
 | 7.13 Mobile and responsive

Figure 8. Mobile self-service: home with check-out, leave request and approvals
#
 | Element
 | Behaviour
 | 1
 | Check-in/out
 | One large button; shows shift, time since check-in and geofence status; disabled with explanation outside the geofence for staff who require it.
 | 2
 | Leave request
 | Native date pickers, half-day chips, live summary of days, balance after and approver before submit.
 | 3
 | Approvals
 | Cards with Approve and Refuse; swipe right to approve, left to refuse (with remarks sheet).
 | Breakpoint
 | Width
 | Layout
 | Mobile
 | under 768 px
 | Bottom tab bar (Home, Attendance, Leave, Approvals, More); lists become cards; forms single column; chatter as a tab; filters in a bottom sheet.
 | Tablet
 | 768 to 1279 px
 | Top bar with menus in an overflow; forms two columns; chatter below the form; kiosk mode supported.
 | Desktop
 | 1280 to 1439 px
 | Full shell; chatter below form.
 | Wide
 | 1440 px and above
 | Chatter beside the form (Figure 2); search panel always visible.
 | The mobile app (or installable web app) must support offline capture for expenses, receipts and check-in, syncing when connectivity returns, because Area Coordinators often travel through low-coverage areas.
7.14 Design system and tokens
Token
 | Value
 | Use
 | Brand navy
 | #004282
 | Top bar, primary buttons, active states, headings accents
 | Brand red
 | #ED1C24
 | Active-menu underline, notification badges, critical alerts; never for large fills
 | White
 | #FFFFFF
 | Surfaces, text on navy
 | Surface / background
 | #FFFFFF / #F3F5F9
 | Cards and page background
 | Border
 | #E2E7EF
 | Card and table borders
 | Text / muted text
 | #1F2A37 / #6B7686
 | Body text and secondary labels (both pass WCAG AA on white)
 | Success
 | #1A9E5C
 | Approved, present, on track
 | Warning
 | #E8A317
 | Due today, away, idle
 | Danger
 | #D64545
 | Overdue, exception, refuse
 | Info
 | #2F7EE6
 | Leave, informational chips
 | Typography
 | Nippo Variable (headings), Aspekta (body and UI); fallback Inter, Segoe UI, Arial
 | Body 14 px, table 13 px, page title 20 px, record title 26 px
 | Spacing
 | 4 px base grid: 4, 8, 12, 16, 24, 32
 | Padding and gaps
 | Radius
 | 6 px controls, 8 px cards, 50% avatars
 | Consistent corners
 | Elevation
 | Flat cards with 1 px border; shadow only for menus, dialogs and side sheets
 | Calm surfaces
 | Density
 | Comfortable (default) and compact for list views
 | User preference
 | Logo usage follows the G-TEC brand guidelines: full-colour logo on the approved navy backdrop with clear space on all sides, minimum 200 px wide on screen; the circular G/TEC icon only for the app icon, favicon and small avatars.
Status colour map
Record
 | Neutral (grey)
 | Info (blue)
 | Warning (amber)
 | Success (green)
 | Danger (red)
 | Leave request
 | Draft
 | To approve
 | Second approval
 | Approved
 | Refused
 | Attendance day
 | Weekly off
 | Leave
 | Late / short
 | Present
 | Absent / exception
 | Expense claim
 | Draft
 | Submitted
 | Needs info
 | Settled
 | Refused / over limit
 | Payroll run
 | Draft
 | Computed
 | In review
 | Paid
 | Blocked
 | Offer
 | Draft
 | Sent
 | Change requested
 | Accepted
 | Declined / expired
 | 7.15 Interaction standards
Dialogs, side sheets and wizards
Quick creates (leave request, expense line, activity) open in a right-side sheet so the list stays visible.
Multi-step actions (departure, payroll run, year-end leave processing, bulk allocation, import) use a wizard with numbered steps, Back and Next, and a final review screen before commit.
Destructive or irreversible actions use a confirmation dialog that names the object and consequence ("Archive Rahul Menon? He will lose access on 30 Nov 2026.") and, where configured, requires typing a reason.
Feedback states
State
 | Pattern
 | Example copy
 | Empty
 | Illustration-free message with one primary action
 | "No pending approvals. You're all caught up."
 | First use
 | Short explanation plus action
 | "No leave types yet. Create one or import your policy."
 | Loading
 | Skeleton rows or cards; never a blank screen
 | -
 | Success
 | Toast at bottom right for 4 seconds, with Undo for reversible actions
 | "Leave approved. Undo"
 | Validation
 | Inline under the field, red border, focus moves to first error
 | "Joining date cannot be before offer acceptance date."
 | System error
 | Banner with plain explanation and reference ID
 | "Payslips could not be generated. Reference PR-2611-07. Try again or contact the administrator."
 | Keyboard shortcuts
Shortcut
 | Action
 | Ctrl + K
 | Command palette: go to menu, record or action
 | /
 | Focus the search bar
 | Alt + N
 | New record
 | Ctrl + S / Alt + D
 | Save / discard changes
 | Alt + Left / Alt + Right
 | Previous / next record in the current list
 | Alt + A / Alt + R
 | Approve / refuse the open request
 | Shift + ?
 | Show all shortcuts
 | 7.16 Accessibility and localisation
Meet WCAG 2.1 AA: text contrast at least 4.5:1, focus indicators visible on every control, full keyboard operation, labels on all inputs, status never shown by colour alone (icons and text accompany colour).
Touch targets at least 44 by 44 px on mobile.
Respect reduced-motion settings; no animation longer than 200 ms in core flows.
Indian number formatting with lakh grouping (₹71,48,360.00); dates shown as 16 Nov 2026 and stored in ISO format; 24-hour time option; timezone per employee.
Interface text externalised for translation; Malayalam for employee-facing mobile screens is P2.
7.17 Screen inventory
Screens required for design and build, with the default view, the other views available and the release (Section 17).
Module
 | Screen
 | Default view
 | Other views
 | Primary roles
 | Rel.
 | Home
 | App home, role dashboard
 | Tiles / dashboard
 | -
 | All
 | R1
 | Employees
 | Employees
 | Kanban
 | List, activity, org chart, graph, pivot
 | HR, managers
 | R1
 | Employees
 | Employee form
 | Form
 | -
 | HR, managers, employee
 | R1
 | Employees
 | Departments
 | Kanban
 | List, org chart
 | HR
 | R1
 | Employees
 | Departure wizard, activity plans
 | Wizard / list
 | -
 | HR
 | R1
 | Time Off
 | My Time Off, request sheet
 | Calendar + cards
 | List
 | Employee
 | R2
 | Time Off
 | To approve, allocations, team timeline
 | List
 | Timeline, calendar, pivot
 | Manager, HR
 | R2
 | Attendance
 | Entry/Exit day view, exceptions, devices
 | Timeline
 | List, pivot
 | HR, manager
 | R2
 | Attendance
 | Kiosk
 | Full screen
 | -
 | All staff
 | R2
 | Attendance
 | Shifts and roster
 | Timeline
 | Calendar, list
 | Manager, HR
 | R2
 | Payroll
 | Payroll runs, run detail
 | List / stepper
 | Pivot
 | Payroll, Finance
 | R3
 | Payroll
 | Salary structures, components, statutory settings
 | List / form
 | -
 | Payroll
 | R3
 | Payroll
 | Payslips, declarations, Form 130
 | List
 | Pivot
 | Payroll, employee
 | R3
 | Approvals
 | To approve, my requests, delegations
 | List
 | Kanban
 | All approvers
 | R4
 | Helpdesk
 | Tickets, knowledge base
 | Kanban
 | List
 | Employee, HR
 | R4
 | Recruitment
 | Job positions, pipeline, requisitions
 | Kanban
 | List, calendar, pivot
 | Recruitment, managers
 | R5
 | Recruitment
 | Offer Letter Maker, offer compare
 | Form
 | List
 | Recruitment, HR, Finance
 | R5
 | Onboarding
 | Joiners, candidate portal
 | Kanban / portal
 | List
 | HR, candidate
 | R5
 | Visitors
 | Today, pre-registration, contractors, kiosk
 | List
 | Calendar
 | Reception, hosts
 | R6
 | Travel
 | Trips, trip wallet, expenses, advances
 | Kanban
 | List, pivot, map (P2)
 | Area Coordinator, Finance
 | R6
 | Budget
 | Budgets, budget vs actual
 | List
 | Pivot, graph
 | HR Head, Finance
 | R7
 | Recognition
 | Nominations, awards, wall
 | Kanban
 | List, feed
 | All
 | R7
 | Exit
 | Exit questionnaire, trends
 | Form / dashboard
 | Pivot
 | HR
 | R7
 | Appraisals
 | Campaigns, appraisal form, 9-box
 | List / form
 | Kanban, pivot
 | HR, managers, employee
 | R8
 | Settings
 | Users and roles, workflows, integrations, audit log, privacy centre
 | Form / list
 | -
 | Admin, Super Admin
 | R1
 | 8. Key Workflows and State Machines
8.1 End-to-end workflows
Workflow
 | Sequence
 | Recruitment to onboarding
 | Requisition, approval, job posting and pipeline, interviews and scorecards, selection, approved offer, candidate acceptance, onboarding portal, document verification, joining tasks, employee activation.
 | Attendance to payroll
 | Biometric, kiosk, mobile or web capture, validation, attendance and shift calculation, exceptions and regularisation, manager and HR validation, attendance lock, payroll input, payroll review and reconciliation.
 | Fingerprint entry/exit
 | Fingerprint event, device and employee mapping, event validation, pairing, on-premises duration, missing-event handling, reporting.
 | Area Coordinator travel
 | Region assignment or travel request, approval, advance, travel and stay recording, expense submission with receipts, verification, approval, settlement, budget update.
 | Visitor and contractor
 | Pre-registration or walk-in, detail capture, host or security authorisation, pass issue, check-in, host notified, check-out, closure.
 | Recognition
 | Nomination, eligibility check, manager and HR review, approval, announcement, reward issue, recognition history.
 | Exit and feedback
 | Resignation, notice and exit workflow, exit questionnaire, clearance and asset recovery, final settlement, access revocation, feedback analysis and improvement action.
 | Probation to confirmation NEW 
 | Probation end reminder (30, 15, 7 days), probation review by manager, HR review, Confirm (or Extend), confirmation letter generated, status Confirmed.
 | Transfer or promotion NEW 
 | Request with effective date, approvals, letter, scheduled change, change applied on date, payroll and reporting lines updated, chatter entry.
 | 8.2 State machines  NEW
Only the listed transitions are allowed. Every transition records user, timestamp and remarks in the chatter.
Employee
State
 | Meaning
 | Next states
 | Moved by
 | Pre-joining
 | Offer accepted, not yet joined
 | Probation, Withdrawn
 | HR (on joining)
 | Probation
 | Joined, under probation
 | Confirmed, Probation (extended), Notice, Separated
 | HR after manager review
 | Confirmed
 | Regular employee
 | Notice, On hold, Separated
 | HR
 | On hold
 | Suspension or long absence
 | Confirmed, Notice, Separated
 | HR Head
 | Notice
 | Resignation accepted or termination notice
 | Separated, Confirmed (withdrawn)
 | HR with manager
 | Separated
 | Last working day passed, F&F pending or done
 | Rehired (as new period)
 | System on LWD, HR
 | Leave request
State
 | Meaning
 | Next states
 | Moved by
 | Draft
 | Saved, not submitted
 | To approve, Cancelled
 | Employee
 | To approve
 | Waiting first approver
 | Second approval, Approved, Refused
 | Approver 1
 | Second approval
 | Waiting HR or second approver
 | Approved, Refused
 | Approver 2
 | Approved
 | Counts against balance
 | Cancel requested, Cancelled
 | System / employee
 | Refused
 | Not granted
 | Draft (edit and resubmit)
 | Employee
 | Cancelled
 | Withdrawn; balance restored
 | -
 | Employee before start; HR after start
 | Attendance regularisation
State
 | Meaning
 | Next states
 | Moved by
 | Submitted
 | Correction requested with reason
 | Approved, Refused, Needs info
 | Manager
 | Needs info
 | Approver asked a question
 | Submitted
 | Employee
 | Approved
 | Applied to the day; if period locked, flows as arrears
 | -
 | System
 | Refused
 | Original record stands
 | -
 | -
 | Payroll run
State
 | Meaning
 | Next states
 | Moved by
 | Draft
 | Period and pay group created
 | Inputs locked
 | Payroll
 | Inputs locked
 | Attendance, leave, variable inputs frozen
 | Computed, Draft (unlock with reason)
 | Payroll / HR
 | Computed
 | Payslips calculated
 | In review
 | System
 | In review
 | Exceptions being cleared
 | Awaiting checker, Computed (recompute)
 | Payroll (maker)
 | Awaiting checker
 | Sent for approval
 | Approved, In review (returned)
 | Checker
 | Approved
 | Locked for payment
 | Paid
 | Finance
 | Paid
 | Bank file confirmed; payslips published
 | Reopened (exceptional, Super Admin)
 | Finance
 | Trip and expense claim
State
 | Meaning
 | Next states
 | Moved by
 | Requested
 | Trip requested with estimate
 | Approved, Refused
 | Manager
 | Approved
 | Trip can start; advance may be issued
 | In progress, Cancelled
 | Finance (advance)
 | In progress
 | Expenses being logged
 | Submitted
 | Area Coordinator
 | Submitted
 | Claim with receipts
 | Verified, Needs info
 | Manager, Finance
 | Verified
 | Policy checks passed or justified
 | Settled
 | Finance
 | Settled
 | Balance paid or recovered
 | -
 | Finance
 | Offer letter
State
 | Meaning
 | Next states
 | Moved by
 | Draft
 | Generated from template
 | In approval
 | Recruitment
 | In approval
 | Routed to HR, Finance, management
 | Approved, Draft (returned)
 | Approvers
 | Approved
 | Ready to send
 | Sent
 | Recruitment
 | Sent
 | Candidate notified
 | Accepted, Declined, Change requested, Expired
 | Candidate / system
 | Change requested
 | Candidate asked for change
 | Draft (new version), Withdrawn
 | Recruitment
 | Accepted
 | Signed or accepted
 | -
 | Triggers onboarding
 | Visitor visit
State
 | Meaning
 | Next states
 | Moved by
 | Expected
 | Pre-registered
 | Checked in, No-show
 | Reception
 | Awaiting host
 | Walk-in waiting for host approval
 | Checked in, Denied
 | Host
 | Checked in
 | On premises with pass
 | Checked out, Overdue
 | Reception / system
 | Overdue
 | Past approved time
 | Checked out
 | Reception
 | Checked out
 | Visit closed
 | -
 | -
 | Helpdesk ticket
State
 | Meaning
 | Next states
 | Moved by
 | New
 | Raised by employee
 | In progress
 | HR agent
 | In progress
 | Being worked
 | Waiting on employee, Resolved
 | HR agent
 | Waiting on employee
 | Info requested; SLA paused
 | In progress, Closed (auto after 7 days)
 | Employee / system
 | Resolved
 | Answer given
 | Closed, In progress (reopened)
 | Employee
 | Separation
State
 | Meaning
 | Next states
 | Moved by
 | Resignation submitted
 | Employee resigned
 | Accepted, Withdrawn
 | Manager, HR
 | Accepted
 | LWD agreed; notice running
 | Clearance
 | HR
 | Clearance
 | Department, IT, Finance, asset clearances
 | F&F computed
 | Clearance owners
 | F&F computed
 | Settlement ready
 | F&F paid
 | Payroll, Finance
 | F&F paid
 | Letters issued; access revoked
 | -
 | System
 | 9. Business Rules and Data Handling
Rule
 | Statement
 | BR-01 Employee master
 | Employee ID is the unique reference. Modules reuse the central record; no duplicate profiles.
 | BR-02 Effective dating
 | Changes to department, manager, grade, location, salary, shift and policy assignment keep effective dates and history.
 | BR-03 Approval governance
 | Paths configurable by process, role, department, location, amount and hierarchy. High-risk transactions need maker-checker.
 | BR-04 Attendance calculation
 | On-premises time comes from paired entry/exit events. Missing or inconsistent events are exceptions; time is never silently inferred.
 | BR-05 Working vs premises time
 | Premises duration is not automatically payable time. Breaks, field duty, remote work and overtime follow policy.
 | BR-06 Expense evidence
 | Claims follow limits, evidence rules and authority. Advances and reimbursements are tracked separately.
 | BR-07 Budget integrity
 | Budget and actuals trace to source transactions; the same expense is never counted twice.
 | BR-08 Offer control
 | Only approved templates and approved compensation and terms may be issued.
 | BR-09 Sensitive exit feedback
 | Identifiable feedback and confidential cases are restricted; others see aggregates.
 | BR-10 Visitor separation
 | Visitor and contractor movements are never employee attendance.
 | BR-11 Auditability
 | Manual corrections, approvals, policy changes, sensitive access and document versions are traceable.
 | BR-12 Retention
 | Retention and disposal periods are configured per approved policy and law (FR-30).
 | BR-13 Wage base NEW 
 | Statutory computations (PF, ESI, bonus, gratuity) use the configured wage definition; structures below the configured 50% threshold are flagged before payroll.
 | BR-14 Period lock NEW 
 | After attendance or payroll lock, changes create arrears or recoveries in the next run; locked periods reopen only through Super Admin with reason.
 | BR-15 Separation of duties NEW 
 | Maker and checker must be different users; requester cannot approve own request; HR cannot approve own changes.
 | BR-16 Override NEW 
 | Any rule override requires a reason, is visible in chatter and appears in the weekly override report.
 | BR-17 Masking NEW 
 | Identity and bank numbers are masked everywhere except where full value is needed for processing; reveals are logged.
 | BR-18 Minimum data for biometrics NEW 
 | Fingerprint templates are not stored in the HRMS; only device user ID and events.
 | BR-19 Leave counting NEW 
 | Days counted follow the leave type's unit and sandwich rule for the employee's location calendar on the leave dates.
 | BR-20 Archive, not delete NEW 
 | Records with history are archived; hard delete only through the retention purge job.
 | BR-21 Notification content NEW 
 | WhatsApp, SMS and email notifications never contain salary, bank, health or case details; they link to the app.
 | BR-22 F&F timeliness NEW 
 | Each separation has an F&F due date computed from the configured rule; overdue items alert Payroll and HR Head daily.
 | 10. Data Model [[NEW]]
Logical model for design and estimation. Physical design is a technical decision. Every entity carries created/updated by and at, entity (legal entity) and, where relevant, location, plus chatter and attachments.
Entity
 | Key fields
 | Relationships
 | Legal entity
 | Name, PAN, TAN, PF/ESI codes, address, letterhead
 | Has locations, pay groups
 | Location / branch
 | Name, type (HQ, centre), state, geofence, holiday calendar
 | Belongs to entity; has devices, employees
 | Department
 | Name, parent, manager, cost centre
 | Tree; has employees, positions
 | Job position
 | Title, job family, grade band, budgeted count
 | Belongs to department; has employees, requisitions
 | Employee
 | Employee ID, names, status, work fields, private fields (restricted), tags, presence
 | Belongs to department, position, manager (employee), location; has all HR records
 | Employment period
 | Joining date, type, probation end, confirmation, LWD, reason
 | Belongs to employee; supports rehire
 | Effective-dated change
 | Field, old value, new value, effective date, status
 | Belongs to employee
 | Contract / salary assignment
 | Structure, CTC, components, effective from/to, tax regime
 | Belongs to employee; drives payslips
 | Document
 | Category, file, verification, expiry, version, retention category
 | Belongs to employee or candidate
 | Skill line
 | Skill type, skill, level, assessed date
 | Belongs to employee
 | Device
 | Serial, model, location, point (entry/exit), last sync, status
 | Has attendance events
 | Attendance event
 | Device user ID, timestamp, device, point, source (biometric, kiosk, mobile), sync batch
 | Mapped to employee
 | Attendance day
 | Date, first in, last out, premises minutes, worked minutes, status, exceptions
 | Derived per employee per day
 | Shift / schedule
 | Name, timings, breaks, grace, weekly off
 | Assigned to employees (effective-dated)
 | Leave type / allocation / request
 | Type rules; allocation days and validity; request dates, unit, state
 | Belong to employee; request uses approval
 | Payroll run / payslip / payslip line
 | Period, pay group, state; employee, gross, net; component, amount
 | Run has payslips; payslip has lines
 | Loan
 | Amount, EMI, schedule, balance, state
 | Belongs to employee; deducted in payslips
 | Requisition / job opening
 | Position, count, budget, priority, state
 | Leads to candidates
 | Candidate / application
 | Contact, source, stage, rating, resume, consent
 | Belongs to job opening; may become employee
 | Offer
 | Number, version, template, compensation, expiry, state
 | Belongs to application
 | Trip / expense / advance
 | Region, dates, estimate; line type, amount, receipt; advance amount, balance
 | Belong to employee; link to budget
 | Approval request / step
 | Type, record link, level, approver, state, SLA, remarks
 | Generic link to any record
 | Activity / message / follower
 | Type, due date, assignee; body, type (message, note, tracking); partner
 | Generic link to any record
 | Visitor visit / contractor
 | Visitor details, host, times, pass; company, workers, validity
 | Belong to location
 | Case (grievance, ER, POSH)
 | Category, confidentiality level, parties, state, evidence
 | Restricted access list
 | Consent / privacy request
 | Data principal, purpose, notice version, given/withdrawn; request type, due date, state
 | Belongs to employee, candidate or visitor
 | 11. Notification Matrix [[NEW]]
Channels: A in-app, E email, W WhatsApp, M mobile push. Users can turn off non-mandatory channels in preferences.
Event
 | Recipients
 | Channels
 | Timing
 | Leave submitted
 | Approver(s)
 | A, M, W
 | Immediate
 | Leave approved or refused
 | Employee
 | A, M
 | Immediate
 | Approval pending past SLA
 | Approver; escalation manager after 2nd reminder
 | A, E, W
 | SLA breach, then daily
 | Missing punch or attendance exception
 | Employee; manager in daily summary
 | A, M
 | Next morning 09:00
 | Device offline
 | System Administrator, HR
 | A, E
 | After 30 min without sync
 | Probation end approaching
 | Manager, HR
 | A, E
 | 30, 15, 7 days before
 | Document expiring
 | Employee, HR
 | A, E
 | 60 and 15 days before
 | Payslip published
 | Employee
 | A, M, E
 | On publish
 | Payroll sent to checker
 | Checker
 | A, E
 | Immediate
 | Offer sent / expiring
 | Candidate; recruiter
 | E, W
 | On send; 2 days before expiry
 | Onboarding task overdue
 | Task owner, HR
 | A, E
 | Daily while overdue
 | Visitor checked in
 | Host
 | A, M, W
 | Immediate
 | Contractor access expiring
 | Internal contact, Security
 | A, E
 | 7 days and 1 day before
 | Expense over policy limit
 | Approver (flag on claim)
 | A
 | On submit
 | Budget threshold reached
 | Budget owner, HR Head, Finance
 | A, E
 | At 80% and 100%
 | Announcement needing acknowledgement
 | Target audience
 | A, M, E
 | On publish; reminder after 3 days
 | Statutory due date
 | Compliance owner
 | A, E
 | 7 days and 1 day before
 | F&F overdue
 | Payroll, HR Head
 | A, E
 | Daily from due date
 | Data-principal request received
 | Privacy owner
 | A, E
 | Immediate; reminder before due date
 | 12. Dashboards, Reports and KPIs
12.1 Dashboards by audience
Audience
 | Information displayed
 | CEO / Management
 | Headcount, workforce cost, attrition, hiring, HR KPIs, HR budget and compliance summaries.
 | HR Head
 | Operating metrics, workforce risks, pending approvals, compliance, budget, overrides, module performance.
 | HR Operations
 | Records, profile completeness, onboarding, requests, documents, workflow queues, exits.
 | Payroll / Finance
 | Run status, exceptions, statutory deductions, reconciliation, payments, advances, claims, budget, F&F due.
 | Recruitment
 | Vacancies, pipeline by stage, interviews, offers, time-to-hire, cost-per-hire.
 | Department Manager
 | Team presence today, leave, overtime, performance, vacancies, probation, approvals.
 | Employee
 | Own attendance, balances, payslips, requests, notifications, documents, recognition.
 | Area Coordinator
 | Region assignment, active trips, trip wallet, expenses, claims and settlement status.
 | Reception / Security
 | Expected, checked-in and overdue visitors, contractor access validity, history.
 | 12.2 KPI definitions  NEW
KPI
 | Formula
 | Source
 | Headcount
 | Active employees on the last day of the period
 | Employee
 | Attrition rate (monthly)
 | Separations in month / average headcount of month x 100
 | Employee, separation
 | Voluntary attrition
 | Resignations / average headcount x 100
 | Separation reason
 | Time-to-hire
 | Days from requisition approval to offer acceptance (median)
 | Requisition, offer
 | Cost-per-hire
 | (Recruitment spend in period) / hires in period
 | Budget actuals, offers
 | Absenteeism
 | Unplanned absence days / scheduled working days x 100
 | Attendance day, leave
 | Overtime cost
 | Sum of approved overtime pay in period
 | Payslip lines
 | Payroll cost per employee
 | Gross + employer contributions / headcount
 | Payroll run
 | Approval turnaround
 | Median hours from submission to final decision
 | Approval request
 | Probation confirmation rate
 | Confirmed on time / probations ending in period x 100
 | Employment period
 | Training completion
 | Completed mandatory courses / assigned mandatory courses x 100
 | Learning
 | Ticket resolution time
 | Median hours from New to Resolved, excluding waiting time
 | Helpdesk
 | Self-service adoption
 | Requests raised by employees in ESS or mobile / all requests x 100
 | Approval request source
 | 12.3 Operational reports
First-entry, last-exit and on-premises duration.
Missing punches, device sync failures and attendance exceptions.
Area Coordinator assignment, trip, accommodation and expense report.
Advances, unspent balances, claims awaiting approval and settlements.
HR budget versus actual and threshold alerts.
Visitor and contractor check-in/out and access expiry.
Onboarding completion and overdue tasks.
Offer status, approval history and candidate response.
Recognition nominations, awards and rewards.
Exit reason trends and improvement actions.
NEW  Overrides and sensitive-field reveals (weekly).
NEW  Wage-definition compliance by salary structure.
NEW  F&F due and overdue.
13. Non-Functional Requirements
Targets are proposed values for approval during technical design.
ID
 | Requirement
 | Proposed measurable target
 | NFR-01 Security
 | Secure authentication; RBAC and field-level permissions; encryption in transit and at rest; MFA and SSO where configured.
 | TLS 1.2+; AES-256 at rest; MFA mandatory for HR, Payroll, Finance and admin roles; session timeout 30 min idle
 | NFR-02 Privacy
 | Minimum data, defined purpose, retention and disposal; notices and correction processes, especially for biometrics.
 | 100% of personal-data fields mapped to purpose and retention in the data inventory (FR-30.6)
 | NFR-03 Auditability
 | User, timestamp, action, record and reason for important changes and sensitive transactions.
 | Audit log immutable, retained at least 8 years for payroll and statutory records (confirm)
 | NFR-04 Availability and recovery
 | Defined availability, backup frequency, recovery objectives and tested DR.
 | 99.5% monthly availability in business hours; RPO 1 hour; RTO 4 hours; restore test quarterly
 | NFR-05 Performance
 | Common flows respond within targets; bulk jobs run in background.
 | p95 page load under 2 s and list search under 1.5 s at 500 concurrent users; payroll of 1,000 employees computed under 5 min
 | NFR-06 Scalability
 | Growth in employees, entities, locations, events, documents and users.
 | Designed for 5,000 employees, 50 locations, 10 million attendance events without redesign
 | NFR-07 Integration reliability
 | Monitoring, retries, error logs, duplicate prevention, reconciliation and status.
 | Biometric events visible within 15 min of punch; failed syncs retried automatically and alerted
 | NFR-08 Usability and accessibility
 | Interfaces per Section 7; WCAG 2.1 AA.
 | New employee completes leave request on mobile in under 60 s without help in usability test; SUS score 75+
 | NFR-09 Maintainability
 | Modular services, configurable policies, documented APIs, version control, automated tests, controlled releases.
 | Automated test coverage of payroll and leave rules at least 90% of rule branches
 | NFR-10 Data portability
 | Permission-controlled exports and validated imports in documented formats.
 | All entities exportable to CSV/XLSX; documented import templates
 | NFR-11 Localisation
 | Time zones, date formats, holidays, currencies, location policies.
 | Indian formats by default; per-location holiday calendars
 | NFR-12 Compatibility
 | Agreed browser and device matrix and selected biometric models.
 | Latest two versions of Chrome, Edge, Safari, Firefox; Android 10+ and iOS 16+
 | NFR-13 Offline NEW 
 | Mobile capture without connectivity.
 | Expenses, receipts and check-ins queued offline for up to 72 hours and synced with original timestamps
 | 14. Integrations and Dependencies
Integration
 | Data and purpose
 | Fingerprint biometric devices
 | Device user ID, timestamp, device, entry/exit point, sync status and errors.
 | GEMS ERP and CRM NEW 
 | Shared masters (centres, branches, cost centres, employees), staff assignment to batches and centres, user identity.
 | Finance / accounting
 | Expenses, advances, settlements, cost centres, budget actuals, payroll journal entries.
 | Banking
 | Payroll and reimbursement payment files and payment status.
 | Email, SMS, WhatsApp, push
 | Candidate and employee communication, reminders, approvals, alerts (content rules in BR-21).
 | E-signature
 | Offer, contract and acknowledgement signing.
 | Recruitment portals and career site
 | Job publishing and applications.
 | LMS
 | Assignments, completion, assessment and certification.
 | Identity / SSO
 | Authentication, provisioning and deprovisioning.
 | Statutory services
 | TDS, PF and ESI file formats and portals where supported.
 | Dependencies to confirm: biometric models and APIs; device locations; identity processes; travel, food and accommodation policy; Area Coordinator allowances; budget categories and limits; offer templates and clauses; retention schedule; entity and location setup; finance and GEMS integration scope.
15. Regulatory Considerations (India) [[NEW]]
These changes postdate the original blueprint and directly affect requirements. They are product inputs, not legal advice; the payroll and legal advisers must validate configuration before go-live.
Change
 | Status
 | HRMS impact
 | Four Labour Codes (Code on Wages 2019, Industrial Relations Code 2020, Code on Social Security 2020, OSH and Working Conditions Code 2020)
 | In force from 21 November 2025, replacing 29 central labour laws.
 | Uniform wage definition with wages at least 50% of total remuneration (FR-04.6, BR-13); fixed-term employees eligible for gratuity after one year, pro rata (FR-04.8); parity for fixed-term staff; full-and-final settlement timeliness (FR-04.9, BR-22); appointment letters to all staff (FR-12.4).
 | Income Tax Act 2025 and Income Tax Rules 2026
 | In force from 1 April 2026, replacing the 1961 Act; "tax year" replaces assessment and previous year.
 | Form 130 replaces Form 16 and Form 138 replaces Form 24Q for tax year 2026-27 onwards; earlier years keep old forms (FR-04.7). Section references in payslips and declarations must be configurable.
 | Digital Personal Data Protection Act 2023 and DPDP Rules 2025
 | Rules notified 13 November 2025; core consent, notice and fiduciary obligations apply after 18 months (13 May 2027).
 | Privacy and Consent Centre (FR-30), biometric minimisation (BR-18), notification content rules (BR-21), retention and purge (BR-12).
 | References:
Mondaq, "Cracking The Code: The New Labour Laws At A Glance": mondaq.com/article/1730372
Littler, "India's Labor Law Overhaul: Snapshot of Key Changes": littler.com/news-analysis/asap/indias-labor-law-overhaul-snapshot-key-changes
Business Today, "Form 16 to Form 130" (25 Mar 2026): businesstoday.in/personal-finance/news/story/form-16-to-form-130-new-income-tax-act-brings-in-new-forms-from-april-1-522253-2026-03-25
TaxGuru, "Income Tax Act 2025 TDS/TCS forms for deductors": taxguru.in/income-tax/income-tax-act-2025-tds-tcs-forms-deductor.html
Khaitan & Co via Mondaq, "Digital Personal Data Protection Rules 2025 Highlights" (20 Nov 2025): mondaq.com/india/privacy-protection/1707558
16. Acceptance Criteria
16.1 Functional acceptance
An authorised HR user can create and maintain an employee profile, organisation assignment and employment history, with changes in audit history.
A selected candidate can access the onboarding portal, submit details and documents and see task status; verified data transfers to Core HR without duplicate entry.
An authorised user can generate an offer from an approved template with approved data, route it for approval and track the response.
Employees and managers can submit and approve recognition nominations per configured rules.
HR can collect exit feedback and view trends while identifiable feedback remains restricted.
An Area Coordinator can view the region, request travel, record stay, food and transport expenses with evidence, and track advances, approvals and settlement.
HR and Finance can prepare and approve budgets, see actuals from connected modules and identify variances.
Reception can register visitors and contractors, issue passes and record check-in and check-out.
Fingerprint events map to the correct employee and show first entry, paired exits, last exit and duration.
Missing, duplicate or inconsistent events are flagged and never create assumed time.
Approved attendance and leave feed payroll per cut-off and validation rules.
Sensitive records and functions are accessible only to authorised roles; critical actions are audited.
Reports and exports respect permissions and match underlying transactions.
NEW  A payroll run cannot reach checker approval while a high-severity exception is open, unless overridden with a reason by an authorised role.
NEW  For tax year 2026-27 the system produces the annual salary TDS certificate as Form 130; for FY 2025-26 it produces Form 16.
NEW  A salary structure where wages fall below the configured share of total remuneration is flagged in structure setup and in the payroll exceptions list.
NEW  A scheduled transfer applies automatically on its effective date and appears in the employee chatter.
NEW  Imports show a validation preview, reject invalid rows with an error file and can be rolled back within the configured window.
16.2 UI/UX acceptance  NEW
Every module uses the shared shell, control panel, search bar with filters, group by and favourites, and the view switcher defined in Section 7.
Every business record form has a status bar (where it has a lifecycle), smart buttons for related records and a chatter with messages, notes, activities and tracked changes.
An employee can apply for leave on mobile in under 60 seconds in moderated testing with five first-time users, and four of five succeed without help.
A manager can approve or refuse a request from notification to decision in two taps on mobile.
All screens pass automated WCAG 2.1 AA checks and a manual keyboard-only walkthrough of the five persona top tasks.
Restricted tabs and masked fields are invisible or masked for unauthorised roles in every view, export and API response.
16.3 Example scenarios (Given / When / Then)
Scenario
 | Given
 | When
 | Then
 | Leave over balance
 | Rahul has 2 casual leave days left
 | He requests 3 days
 | Submit is blocked with "Only 2 days available. Use LWP for the remaining day or change dates."
 | Sandwich rule
 | Policy counts weekends between leave days at Kochi
 | Midhun requests Friday and Monday
 | Summary shows 4 days counted and the policy name
 | Locked period correction
 | October attendance is locked
 | A missed punch on 28 Oct is approved on 3 Nov
 | October stays unchanged; November payroll shows an arrear line referencing the correction
 | Maker-checker
 | Sneha computed the November run
 | Sneha tries to approve it as checker
 | Approve is unavailable with "Checker must be a different user"
 | Device offline
 | The Thrissur exit reader stops syncing
 | 30 minutes pass
 | Device shows Offline, admin and HR are alerted, and affected exits are marked "pending sync" not "missing"
 | 17. Release Plan
Release
 | Scope
 | Exit criterion
 | R1 HR foundation
 | Core HR (FR-01, FR-02), directory, org chart and presence shell (FR-24), chatter and activities (FR-25), platform UX services (FR-26), roles, audit, settings, data migration (FR-28), privacy centre basics (FR-30.1 to 30.3)
 | All employees migrated and reconciled; HR runs onboarding plans in the system
 | R2 Attendance and leave
 | FR-03, FR-18, kiosk, entry/exit timeline, mobile check-in and leave
 | One full month of attendance and leave closed without spreadsheets
 | R3 Payroll and compliance
 | FR-04, FR-12, FR-27, statutory configuration (Labour Codes, Form 130/138)
 | Two parallel payroll runs match legacy results within agreed tolerance
 | R4 Self-service and workflow
 | FR-07, FR-14 approvals inbox, helpdesk, notifications, announcements (FR-29), mobile app
 | 80% of leave requests raised on ESS or mobile
 | R5 Recruitment, offers, onboarding
 | FR-05, FR-19, FR-20
 | Offers issued only through the Offer Letter Maker
 | R6 Premises and field operations
 | FR-16, FR-22, FR-10, FR-11
 | All Area Coordinator trips settled in the system
 | R7 Budget and employee experience
 | FR-17, FR-21, FR-23, FR-09
 | Budget vs actual reviewed monthly from the system
 | R8 Talent and advanced analytics
 | FR-06, FR-08 advanced, remaining P2 items
 | First appraisal campaign completed in the system
 | Sequencing is a recommendation. Final prioritisation is confirmed with HR, Finance, Operations, IT and management based on dependencies, policy readiness, device availability and value. R3 must start parallel runs at least two months before cut-over.
18. Risks and Mitigations
Risk
 | Mitigation
 | Poor or duplicate employee data
 | Cleansing, validation, ownership, migration reconciliation (FR-28).
 | Payroll errors
 | Parallel runs, exception checks, maker-checker, reconciliation.
 | Hardcoded policy rules
 | Effective-dated configuration and controlled updates.
 | Excessive access
 | RBAC, field-level permissions, masking, quarterly access reviews, segregation of duties.
 | Biometric device or sync failure
 | Health monitoring, retries, alerts, correction workflow, audit.
 | Incorrect time interpretation
 | Premises time separate from payable time; shift, break and field-duty rules.
 | Travel and expense misuse
 | Limits, receipts, duplicate checks, exception reports, trip wallet reconciliation.
 | Integration failure
 | Monitoring, retry, error logs, duplicate prevention, reconciliation.
 | Low adoption
 | Odoo-style consistent UI, mobile-first ESS, role training, in-app empty-state guidance, FAQ.
 | Regulatory change
 | Named compliance owner, rule versioning, legal validation per release (Section 15).
 | NEW  Scope creep from the Odoo benchmark
 | Odoo is a pattern reference, not a feature checklist; new asks go through priority review against Section 1.3.
 | NEW  Overlap with GEMS rebuild
 | Single master per field agreed in Q-03; shared identity and masters; joint release calendar.
 | NEW  DPDP non-compliance by May 2027
 | FR-30 in R1; data inventory before migration; consent captured at onboarding.
 | 19. Open Questions and Decisions
19.1 Open questions
ID
 | Question
 | Owner
 | Needed by
 | Q-01
 | Is the HRMS for G-TEC's own entities only, or also for franchise centre staff (as separate tenants)?
 | Management
 | R1
 | Q-02
 | Which legal entities and locations go live first, and which payroll states apply?
 | HR Head, Finance
 | R1
 | Q-03
 | Which system is master for employees, centres, branches and cost centres: HRMS or GEMS?
 | Product owner, GEMS team
 | R1
 | Q-04
 | Which fingerprint device brands and models are installed, and do they offer push API, SDK or export?
 | IT
 | R2
 | Q-05
 | Are entry and exit readers separate, or must users choose entry or exit on one device?
 | IT, Admin
 | R2
 | Q-06
 | Should the system derive payable hours under shift and break policy, or only premises duration?
 | HR Head
 | R2
 | Q-07
 | Leave policy details: types, accrual, sandwich rule, carry-forward, encashment, probation eligibility.
 | HR Head
 | R2
 | Q-08
 | Salary structures, components and how the 50% wage rule will be met per grade.
 | Payroll, legal adviser
 | R3
 | Q-09
 | Statutory rules and integrations at go-live (PF, ESI, PT states, LWF, TDS portal).
 | Payroll
 | R3
 | Q-10
 | Loan and advance policy: eligibility, limits, interest.
 | Finance
 | R3
 | Q-11
 | Mobile delivery: native apps or installable web app?
 | Product owner, IT
 | R4
 | Q-12
 | Which notifications may use WhatsApp, and under which business number?
 | Marketing, HR
 | R4
 | Q-13
 | Offer templates, clauses, numbering rules and e-signature provider.
 | HR, Recruitment
 | R5
 | Q-14
 | Area Coordinator regions, approval hierarchy, food and accommodation limits, per-diem rates.
 | Operations, Finance
 | R6
 | Q-15
 | Are Area Coordinator expenses paid by advance, direct company payment, reimbursement or a mix?
 | Finance
 | R6
 | Q-16
 | Visitor and contractor ID documents, pass types, access areas and retention.
 | Admin, Security
 | R6
 | Q-17
 | HR budget categories, financial year, cost centres, approval limits, finance integration.
 | Finance
 | R7
 | Q-18
 | Retention periods for employee, candidate, visitor, contractor, biometric and exit-feedback data.
 | HR Head, legal adviser
 | R1
 | Q-19
 | Which roles may see employee-level exit feedback versus aggregates?
 | HR Head
 | R7
 | Q-20
 | Is a Malayalam interface needed for employee screens at launch?
 | HR Head
 | R4
 | 19.2 Decisions recorded
ID
 | Decision
 | Date
 | D-01
 | UI follows Odoo's HR interaction model (shell, views, search, forms, chatter) in the G-TEC brand.
 | 16 Nov 2026
 | D-02
 | Premises time and payable working time are separate concepts (BR-05).
 | v1.0
 | D-03
 | Super Admin can override rules only with a mandatory, audited reason (BR-16).
 | 16 Nov 2026
 | D-04
 | Fingerprint templates are never stored in the HRMS (BR-18).
 | 16 Nov 2026
 | 20. Requirements Traceability
Source or requested capability
 | PRD coverage
 | Original blueprint
 | FR-01 to FR-15, principles, dashboards, compliance, roadmap and risks.
 | Onboarding portal
 | FR-20, linked to FR-05, FR-01, FR-14, FR-30.
 | Recognition and rewards
 | FR-21, linked to FR-06, FR-08, FR-17.
 | Exit feedback analysis
 | FR-23, linked to FR-13, FR-08.
 | Travel, Stay and Expense Management
 | FR-22, linked to FR-10, FR-17, FR-14; UI in 7.13.
 | HR Budget Management
 | FR-17, linked to FR-08 and source modules.
 | Visitor and Contractor Management
 | FR-16, linked to FR-15, FR-25.
 | Fingerprint entry/exit monitoring
 | FR-18, linked to FR-03, FR-15; UI in 7.10.
 | Offer Letter Maker
 | FR-19, linked to FR-05, FR-12, FR-14; UI in 7.12.
 | UI/UX like Odoo (v2.0 request)
 | Section 7, FR-24, FR-25, FR-26, UX principles 5.2, UI acceptance 16.2.
 | Gap review (v2.0)
 | Personas 4.2, RBAC 4.3, FR-27 to FR-30, Sections 8.2, 10, 11, 12.2, 13 targets, 15.
 | 21. Glossary [[NEW]]
Term
 | Meaning
 | Activity
 | A scheduled follow-up (to-do, call, upload, approval) with an assignee and due date, attached to a record.
 | Chatter
 | The message, note, activity and change-history panel on every record.
 | Control panel
 | The bar under the top navigation holding actions, breadcrumbs, search and view switcher.
 | ESS / MSS
 | Employee self-service / manager self-service.
 | F&F
 | Full-and-final settlement on separation.
 | Facet
 | A filter chip in the search bar.
 | Kiosk mode
 | A locked, full-screen device mode for attendance or visitor check-in.
 | LWD / LWP
 | Last working day / leave without pay.
 | Maker-checker
 | Control where one user prepares and a different user approves.
 | Premises time
 | Time between paired entry and exit events at a location; not the same as payable time.
 | Sandwich rule
 | Policy deciding whether weekly offs or holidays between leave days count as leave.
 | Smart button
 | A button on a form showing a related count (for example Payslips 14) that opens the related list.
 | Status bar
 | The chevron strip on a form showing lifecycle stages.
 | Tax year
 | Term under the Income Tax Act 2025 replacing assessment year and previous year.
 | 22. Approval and Sign-Off
This PRD is a draft baseline. Scope, policy values, integrations, privacy controls, release priorities, acceptance targets and the UI/UX direction should be approved before implementation.
Approver role
 | Name
 | Decision / comments
 | Date
 | Management
 | 
 | 
 | 
 | Business / HR owner
 | 
 | 
 | 
 | Finance
 | 
 | 
 | 
 | Operations
 | 
 | 
 | 
 | IT / Security
 | 
 | 
 | 
 | Product owner / project lead
 | 
 | 
 | 
 | 