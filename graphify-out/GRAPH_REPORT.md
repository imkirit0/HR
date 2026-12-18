# Graph Report - prd  (2026-11-16)

## Corpus Check
- Corpus is ~18,442 words - fits in a single context window. You may not need a graph.

## Summary
- 257 nodes · 597 edges · 12 communities
- Extraction: 58% EXTRACTED · 41% INFERRED · 0% AMBIGUOUS · INFERRED: 246 edges (avg confidence: 0.92)
- Token cost: 136,525 input · 0 output

## Community Hubs (Navigation)
- App Shell and UX Patterns
- Attendance and Leave
- Core HR Data Model
- Payroll and Indian Statute
- Self-Service and Dashboards
- Approvals and Roles
- Travel, Expenses and Budget
- Exit, Grievance and Recognition
- Visitors and Notifications
- Recruitment, Offers, Onboarding
- Privacy and Compliance
- Access Control and Security

## God Nodes (most connected - your core abstractions)
1. `HRMS PRD v2.0` - 33 edges
2. `FR-04 Payroll and Compensation` - 28 edges
3. `FR-14 Workflow Automation and Approval Engine` - 23 edges
4. `FR-08 HR Analytics, MIS and Management Reporting` - 22 edges
5. `FR-18 Fingerprint Entry and Exit Monitoring` - 22 edges
6. `Entity: Employee` - 21 edges
7. `FR-03 Time, Attendance and Leave` - 20 edges
8. `FR-01 Core HR and Employee Database` - 19 edges
9. `FR-15 IT Integration and System Administration` - 17 edges
10. `FR-17 HR Budget Management` - 17 edges

## Surprising Connections (you probably didn't know these)
- `BR-20 Archive, not delete` --references--> `FR-01 Core HR and Employee Database`  [INFERRED]
  HRMS_PRD_v2.0.md → HRMS_PRD_v2.0.md  _Bridges community 2 → community 10_
- `Employees App` --implements--> `FR-01 Core HR and Employee Database`  [INFERRED]
  HRMS_PRD_v2.0.md → HRMS_PRD_v2.0.md  _Bridges community 2 → community 0_
- `Workflow: Recruitment to Onboarding` --references--> `FR-01 Core HR and Employee Database`  [INFERRED]
  HRMS_PRD_v2.0.md → HRMS_PRD_v2.0.md  _Bridges community 2 → community 9_
- `Persona Rahul, Faculty / Employee` --conceptually_related_to--> `FR-03 Time, Attendance and Leave`  [INFERRED]
  HRMS_PRD_v2.0.md → HRMS_PRD_v2.0.md  _Bridges community 1 → community 5_
- `Time Off App` --implements--> `FR-03 Time, Attendance and Leave`  [INFERRED]
  HRMS_PRD_v2.0.md → HRMS_PRD_v2.0.md  _Bridges community 1 → community 10_

## Hyperedges (group relationships)
- **Attendance-to-Payroll Flow** — docs_prd_hrms_prd_v2_0_integration_fingerprint_biometric_devices, docs_prd_hrms_prd_v2_0_fr_18_fingerprint_entry_and_exit_monitoring, docs_prd_hrms_prd_v2_0_fr_03_time_attendance_and_leave, docs_prd_hrms_prd_v2_0_attendance_regularisation_state_machine, docs_prd_hrms_prd_v2_0_fr_03_17_post_lock_corrections_as_arrears, docs_prd_hrms_prd_v2_0_fr_04_payroll_and_compensation, docs_prd_hrms_prd_v2_0_payroll_run_state_machine [EXTRACTED 1.00]
- **Requisition-to-Active-Employee Flow** — docs_prd_hrms_prd_v2_0_fr_05_talent_acquisition_and_onboarding, docs_prd_hrms_prd_v2_0_fr_19_offer_letter_maker, docs_prd_hrms_prd_v2_0_offer_letter_state_machine, docs_prd_hrms_prd_v2_0_fr_20_employee_onboarding_portal, docs_prd_hrms_prd_v2_0_fr_01_core_hr_and_employee_database [EXTRACTED 1.00]
- **DPDP Privacy Controls** — docs_prd_hrms_prd_v2_0_dpdp_act_2023_and_dpdp_rules_2025, docs_prd_hrms_prd_v2_0_fr_30_privacy_and_consent_centre, docs_prd_hrms_prd_v2_0_br_12_retention, docs_prd_hrms_prd_v2_0_br_18_minimum_data_for_biometrics, docs_prd_hrms_prd_v2_0_br_21_notification_content, docs_prd_hrms_prd_v2_0_fr_18_13_biometric_data_minimisation, docs_prd_hrms_prd_v2_0_fr_30_6_data_inventory [INFERRED 0.85]

## Communities (12 total, 0 thin omitted)

### Community 0 - "App Shell and UX Patterns"
Cohesion: 0.08
Nodes (36): App Shell, BR-14 Period lock, BR-16 Override, Chatter, Command Palette (Ctrl+K), Control Panel, D-01 UI follows Odoo HR interaction model, D-03 Super Admin override needs audited reason (+28 more)

### Community 1 - "Attendance and Leave"
Cohesion: 0.13
Nodes (33): Attendance App, Attendance Regularisation State Machine, BR-04 Attendance calculation, BR-05 Working vs premises time, BR-19 Leave counting, D-02 Premises time and payable time are separate, Entity: Attendance Day, Entity: Attendance Event (+25 more)

### Community 2 - "Core HR Data Model"
Cohesion: 0.15
Nodes (26): BR-01 Employee master, BR-02 Effective dating, Employee State Machine, Entity: Candidate / Application, Entity: Consent / Privacy Request, Entity: Department, Entity: Document, Entity: Effective-Dated Change (+18 more)

### Community 3 - "Payroll and Indian Statute"
Cohesion: 0.17
Nodes (23): BR-13 Wage base, BR-22 F&F timeliness, Form 130 (replaces Form 16), Form 138 (replaces Form 24Q), Four Labour Codes (India), FR-04.10 Payroll Run Stepped Flow, FR-04.6 Wage-Definition Validator, FR-04.7 Income Tax Act 2025 Readiness (+15 more)

### Community 4 - "Self-Service and Dashboards"
Cohesion: 0.11
Nodes (22): Appraisals App, Dashboard View, Dashboards App, Employee / Manager Self-Service (ESS / MSS), Entity: Approval Request / Step, Entity: Contract / Salary Assignment, Entity: Loan, Entity: Payroll Run / Payslip / Payslip Line (+14 more)

### Community 5 - "Approvals and Roles"
Cohesion: 0.16
Nodes (22): Approvals App, Assets App, BR-03 Approval governance, BR-15 Separation of duties, Department Manager, Employee (role), FR-07 Employee and Manager Self-Service, FR-14.6 Unified Approvals Inbox (+14 more)

### Community 6 - "Travel, Expenses and Budget"
Cohesion: 0.19
Nodes (20): Area Coordinator, BR-06 Expense evidence, BR-07 Budget integrity, Entity: Trip / Expense / Advance, FR-10 Benefits, Expenses and Employee Welfare, FR-17 HR Budget Management, FR-22.10 Trip Wallet, FR-22 Travel, Stay and Expense Management (Area Coordinators) (+12 more)

### Community 7 - "Exit, Grievance and Recognition"
Cohesion: 0.16
Nodes (20): BR-09 Sensitive exit feedback, Entity: Case (Grievance, ER, POSH), FR-09 Employee Engagement and Grievance, FR-11 Asset and Inventory Management, FR-13 Employee Separation and Offboarding, FR-21 Employee Recognition and Rewards, FR-23 Employee Exit Feedback Analysis, Full-and-Final Settlement (F&F) (+12 more)

### Community 8 - "Visitors and Notifications"
Cohesion: 0.18
Nodes (15): Activity View, BR-10 Visitor separation, BR-11 Auditability, BR-21 Notification content, Entity: Activity / Message / Follower, Entity: Visitor Visit / Contractor, FR-07.10 WhatsApp Notification Channel, FR-16 Visitor and Contractor Management (+7 more)

### Community 9 - "Recruitment, Offers, Onboarding"
Cohesion: 0.28
Nodes (15): BR-08 Offer control, Candidate / New Joiner, Entity: Offer, FR-05 Talent Acquisition and Onboarding, FR-19 Offer Letter Maker, FR-20 Employee Onboarding Portal, Integration: E-Signature, KPI: Cost-per-Hire (+7 more)

### Community 10 - "Privacy and Compliance"
Cohesion: 0.15
Nodes (15): BR-12 Retention, BR-18 Minimum data for biometrics, BR-20 Archive, not delete, Calendar View, Compliance App, D-04 Fingerprint templates never stored in HRMS, DPDP Act 2023 and DPDP Rules 2025, FR-18.13 Biometric Data Minimisation (+7 more)

### Community 11 - "Access Control and Security"
Cohesion: 0.22
Nodes (10): Access Matrix (RBAC), BR-17 Masking, CEO / Management, FR-01.8 Field-Level Security and Masking, HR Head, Integration: Identity / SSO, NFR-01 Security, Notebook Tabs (+2 more)

## Ambiguous Edges - Review These
- `FR-16 Visitor and Contractor Management` → `Q-01 Franchise centre staff scope`  [AMBIGUOUS]
  HRMS_PRD_v2.0.md · relation: conceptually_related_to
- `Q-06 Payable hours vs premises duration` → `D-02 Premises time and payable time are separate`  [AMBIGUOUS]
  HRMS_PRD_v2.0.md · relation: conceptually_related_to

## Knowledge Gaps
- **9 isolated node(s):** `HRMS PRD v1.0`, `HRMS Development Blueprint (30 slides)`, `Candidate / New Joiner`, `Entity: Activity / Message / Follower`, `Entity: Case (Grievance, ER, POSH)` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 23 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `FR-16 Visitor and Contractor Management` and `Q-01 Franchise centre staff scope`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Q-06 Payable hours vs premises duration` and `D-02 Premises time and payable time are separate`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `HRMS PRD v2.0` connect `Exit, Grievance and Recognition` to `App Shell and UX Patterns`, `Attendance and Leave`, `Core HR Data Model`, `Payroll and Indian Statute`, `Self-Service and Dashboards`, `Approvals and Roles`, `Travel, Expenses and Budget`, `Visitors and Notifications`, `Recruitment, Offers, Onboarding`, `Privacy and Compliance`?**
  _High betweenness centrality (0.420) - this node is a cross-community bridge._
- **Why does `FR-04 Payroll and Compensation` connect `Payroll and Indian Statute` to `App Shell and UX Patterns`, `Attendance and Leave`, `Core HR Data Model`, `Self-Service and Dashboards`, `Approvals and Roles`, `Travel, Expenses and Budget`, `Exit, Grievance and Recognition`, `Recruitment, Offers, Onboarding`?**
  _High betweenness centrality (0.149) - this node is a cross-community bridge._
- **Why does `FR-18 Fingerprint Entry and Exit Monitoring` connect `Attendance and Leave` to `App Shell and UX Patterns`, `Privacy and Compliance`, `Exit, Grievance and Recognition`?**
  _High betweenness centrality (0.118) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `FR-04 Payroll and Compensation` (e.g. with `Entity: Contract / Salary Assignment` and `Entity: Payroll Run / Payslip / Payslip Line`) actually correct?**
  _`FR-04 Payroll and Compensation` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `FR-14 Workflow Automation and Approval Engine` (e.g. with `Approvals App` and `BR-03 Approval governance`) actually correct?**
  _`FR-14 Workflow Automation and Approval Engine` has 8 INFERRED edges - model-reasoned connections that need verification._