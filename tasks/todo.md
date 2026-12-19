# Redesign: top-led workspace shell + new home (approved direction: no sidebar, new layout model)

## Research takeaways (Pinterest + G-TEC site + product patterns)
- Top-nav HR dashboards (Peoplexio, HelixCRM pins): pill-tab primary nav in the header, a welcome row with big
  numbers on the right, a time-tracker widget, one dark contrast panel for the task checklist.
- Sidebar-free products (Linear command bar, Stripe/Notion search-first): a searchable app switcher replaces a long menu.
- Attendance pins: shift progress bar + elapsed time beat a giant round button; state shown by label + colour.
- Notification pins: group by "needs action" vs "done"; done items stay, muted, with a check.
- gteceducation.com: navy #004282, red accents, Bricolage Grotesque headings, Manrope body.

## Layout model
1. **Global header (navy, every page)**: logo + HRMS; workspace pills: Home, My work, People, Operations, Insights.
   Each pill opens a dropdown panel listing that workspace's apps (icon, label, badge). "All apps" grid button opens a
   searchable panel of every app. Right: search field (Ctrl K palette), Chat 6, Activities 4, org/location, avatar menu.
2. **App bar (white, inside an app)**: app name + that app's menus (moved out of the navy bar; same links, groups, active state).
3. **Home**:
   - Welcome band: "Hi, Neha", date, shift, location; right side: leave balances as large numerals with
     remaining/entitlement meters, payslip status; quick actions row (Apply for leave, Raise a ticket, N to approve).
   - Three working columns: Attendance (clock, shift progress track with now marker and checked-in span, state label,
     Check in/out button, location/geofence) | Needs you (approvals + announcements to acknowledge, acknowledged ones
     muted with a check) | Tasks (navy contrast panel, date-ordered, overdue in red).
   - Manager block "My team today" kept.
   - Apps: grouped by workspace, compact icon + label rows, badges, filter box.
4. **Mobile <768**: header = logo, search, chat, activities, avatar; workspaces via bottom tab bar "More" (kept);
   home order: attendance, needs you, balances, tasks, apps.

## Files
- [x] `app/layout.js`: load Bricolage Grotesque + Manrope (brand site faces)
- [x] `app/globals.css`: new tokens, header, app bar, workspace panel, home styles; drop `.tiles/.tile/.checkbtn`
- [x] `components/apps.js`: `WORKSPACES` grouping (app key -> workspace), unknown apps fall into "More"
- [x] `components/shell.js`: new TopBar (workspace pills + panels + all-apps), AppBar, Home launcher
- [x] `components/home.js` (new): EssHome + Attendance moved out of screens.js and redesigned
- [x] `lib/server/platform.js`: ess returns acknowledged notices too (to-do first)
- [x] Verify: `npm test`; Chrome as neha and priya at 1477, 1024, 768, 390, 360 (no overflow); console; contrast by calculation
- [ ] Not done: rahul (employee) pass, keyboard-only walkthrough, axe/WAVE run
- [x] Before/after screenshots in `docs/redesign/`
