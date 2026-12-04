# Requirements: UNILAK Full University Admin Control System

**Project:** student-tax-mis  
**Repository:** https://github.com/Preky1/render2 (branch: main)  
**Date:** 2026-12-04  
**Status:** Draft — pending design review

---

## Summary

The existing Student Tax MIS (Node/Express/PostgreSQL backend, React/Vite frontend) currently serves two roles: an admin portal managing students and payments, and a student self-service portal. This feature expands the admin portal into a comprehensive university management system covering user administration, fee structures, academic calendar, reporting, announcements, CMS for the public landing page, course/enrollment management, and staff records. All new functionality is added without breaking existing routes, the 23-test backend suite, the existing DB schema structure, or any deployed frontend.

The original user request is: "develop the admin module in full to be able to control the system in full ranging from public page to student to staff and ect."

---

## Assumptions

1. **Currency remains RWF** throughout all fee and payment displays.
2. **`staff` role** is added to the users table CHECK constraint (alongside `admin` and `student`). Staff members do not have a dedicated portal in this phase — they may log in but are redirected to a neutral page; a full staff portal is out of scope.
3. **Activity feed** (Module 9) is derived from existing `created_at` timestamps on students and payments tables — no separate audit log table is created.
4. **CSV export** is generated entirely on the frontend from API-returned JSON — no server-side file generation library is required.
5. **Announcements visibility** for students is limited to a banner on `StudentDashboard`; a full notification inbox is out of scope.
6. **Content management** covers only the four sections listed (hero, about, stats, contact). Other landing page sections remain hardcoded.
7. **Course enrollment by students** (self-service) is out of scope; only admin-managed enrollment records are required.
8. **The 23 existing backend tests must continue to pass** after all changes. New modules are tested by adding new test cases or verified by the build/deploy pipeline.
9. **pg-mem** (used in tests) does not support PL/pgSQL `DO $$` blocks. All new schema migrations follow the same pattern already in `schema.sql`: idempotent `DO $$ ... $$` blocks stripped by the test harness, with `CREATE TABLE IF NOT EXISTS` for new tables, which pg-mem handles fine.
10. **No manual SQL execution** is required — `migrate.js` runs `schema.sql` on every boot.

---

## Functional Requirements

### FR-1: User Management (`/app/users`)

**FR-1.1** The admin can list all users with their id, name, email, role, active status, and creation date.  
**FR-1.2** The list supports full-text search (name or email) and filter by role (`admin`, `student`, `staff`).  
**FR-1.3** The list is paginated at 20 rows per page.  
**FR-1.4** The admin can create a new user by supplying name, email, password, and role. The system stores a bcrypt-hashed password.  
**FR-1.5** The admin can edit an existing user's name, email, and role.  
**FR-1.6** The admin can reset any user's password by supplying a new plaintext password; the system stores it hashed.  
**FR-1.7** The admin can deactivate or reactivate a user. A deactivated user cannot log in (login endpoint checks the `active` flag).  
**FR-1.8** The admin can permanently delete a user record.  
**FR-1.9** The `users` table gains an `active BOOLEAN DEFAULT true` column via idempotent `ALTER TABLE`.  
**FR-1.10** Backend routes: `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id`, `POST /api/users/:id/reset-password`. All require admin JWT.

---

### FR-2: Fee Structure Management (`/app/fees`)

**FR-2.1** The admin can list all fee structure entries, filterable by program and academic year.  
**FR-2.2** The admin can create a fee structure entry with: program, year (1–8), academic_year (string e.g. "2026/2027"), amount (positive numeric), and an optional description.  
**FR-2.3** The admin can edit any fee structure entry.  
**FR-2.4** The admin can delete a fee structure entry.  
**FR-2.5** DB table: `fee_structures(id, program, year, academic_year, amount, description, created_at)`.  
**FR-2.6** Backend routes: `GET /api/fees`, `POST /api/fees`, `PUT /api/fees/:id`, `DELETE /api/fees/:id`. All require admin JWT.

---

### FR-3: Academic Year & Semester Management (`/app/academic`)

**FR-3.1** The admin can list all academic years with id, name, start_date, end_date, and is_current flag.  
**FR-3.2** The admin can create, edit, and delete academic years.  
**FR-3.3** The admin can mark one academic year as current; the system automatically clears `is_current` on all others when a new one is set.  
**FR-3.4** The admin can list, create, edit, and delete semesters; each semester belongs to one academic year.  
**FR-3.5** The admin can mark one semester as current per academic year.  
**FR-3.6** DB tables: `academic_years(id, name, start_date, end_date, is_current, created_at)` and `semesters(id, academic_year_id, name, start_date, end_date, is_current, created_at)`.  
**FR-3.7** Backend routes: `GET /api/academic/years`, `POST /api/academic/years`, `PUT /api/academic/years/:id`, `DELETE /api/academic/years/:id`; same sub-paths for `/api/academic/semesters`. All require admin JWT.

---

### FR-4: Reports & Export (`/app/reports`)

**FR-4.1** The admin can view a **payment collection report** showing totals grouped by program, by year, by academic year, and by payment status.  
**FR-4.2** The admin can view a **student enrollment report** showing student counts grouped by program, year, campus, and faculty.  
**FR-4.3** The admin can view an **outstanding balances report** listing students who have only PENDING payments or no payments at all, with their total pending amount.  
**FR-4.4** Each report table has an **Export CSV** button. The frontend converts the displayed data to CSV and triggers a browser download — no server-side file generation.  
**FR-4.5** Backend routes: `GET /api/reports/payments`, `GET /api/reports/students`, `GET /api/reports/outstanding`. All require admin JWT.

---

### FR-5: Notifications / Announcements (`/app/notifications`)

**FR-5.1** The admin can list all announcements with title, body, target_role, created_by (user name), and created_at.  
**FR-5.2** The admin can create an announcement with: title (required), body (required), and target_role (`all`, `student`, or `admin`).  
**FR-5.3** The admin can delete any announcement.  
**FR-5.4** DB table: `announcements(id, title, body, target_role, created_by, created_at)`. `created_by` stores the admin user id.  
**FR-5.5** The student portal's `StudentDashboard` displays a banner for all active announcements where `target_role` is `all` or `student`, fetched from `GET /api/announcements?role=student` (requires student JWT).  
**FR-5.6** Backend routes: `GET /api/announcements` (admin, all records), `POST /api/announcements` (admin), `DELETE /api/announcements/:id` (admin), `GET /api/announcements?role=student` (student JWT). All protected.

---

### FR-6: Content Management — Public Landing Page (`/app/content`)

**FR-6.1** The admin can view and edit the following landing page content sections:
- **hero**: title, subtitle  
- **about**: text1, text2  
- **stats**: students (number), staff (number), programs (number), years (number)  
- **contact**: address, phone, email, hours  

**FR-6.2** Each field is saved individually via `PUT /api/content/:section/:key`.  
**FR-6.3** `GET /api/content/public` returns all stored key/value pairs grouped by section. This endpoint requires **no authentication**.  
**FR-6.4** The Landing page (`Landing.jsx`) fetches `/api/content/public` on mount. For each key, it uses the DB value when present and falls back to its current hardcoded default when absent.  
**FR-6.5** DB table: `site_content(id, section, key, value, updated_at)` with a unique constraint on `(section, key)`.  
**FR-6.6** Backend routes: `GET /api/content/public` (public), `GET /api/content` (admin), `PUT /api/content/:section/:key` (admin).

---

### FR-7: Course Registration Management (`/app/courses`)

**FR-7.1** The admin can list all courses with code, title, faculty, program, year, credits, and the name of the linked semester.  
**FR-7.2** The admin can create, edit, and delete courses. A course requires: code (unique), title, faculty, program, year, credits (positive integer), and an optional semester_id.  
**FR-7.3** The admin can view all enrollment records for a given course (student name, student ID, status, enrolled_at).  
**FR-7.4** The admin can view all courses a student is enrolled in.  
**FR-7.5** DB tables: `courses(id, code, title, faculty, program, year, credits, semester_id, created_at)` and `enrollments(id, student_id, course_id, academic_year_id, status, enrolled_at)`. `status` CHECK: `'enrolled'`, `'dropped'`, `'completed'`.  
**FR-7.6** Student portal: `GET /api/student/courses` returns the authenticated student's enrolled courses.  
**FR-7.7** The `StudentDashboard` displays an enrolled courses section showing course code, title, and status.  
**FR-7.8** Backend routes: `GET /api/courses`, `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id` (admin); `GET /api/enrollments?course_id=&student_id=` (admin); `GET /api/student/courses` (student JWT).

---

### FR-8: Staff Management (`/app/staff`)

**FR-8.1** The admin can list all staff records with staff_id, full_name, email, department, position, faculty, and linked user email (if any).  
**FR-8.2** The admin can create a staff record with: staff_id (unique), full_name, email, phone, department, position, faculty, and an optional user_id linking to a `users` row with role `staff`.  
**FR-8.3** The admin can edit and delete staff records.  
**FR-8.4** DB table: `staff(id, user_id, staff_id, full_name, email, phone, department, position, faculty, created_at)`.  
**FR-8.5** The `users.role` CHECK constraint is updated to include `'staff'` (via idempotent `ALTER TABLE ... DROP CONSTRAINT ... ADD CONSTRAINT`).  
**FR-8.6** Backend routes: `GET /api/staff`, `POST /api/staff`, `PUT /api/staff/:id`, `DELETE /api/staff/:id`. All require admin JWT.

---

### FR-9: Admin Dashboard Enhancement

**FR-9.1** `GET /api/dashboard/stats` is extended to include: `total_users`, `total_staff`, `active_announcements`, and `current_academic_year` (name string or null).  
**FR-9.2** The existing five stat cards are preserved. Four new stat cards are added for the new fields above.  
**FR-9.3** The dashboard displays **quick-action cards** (links) for: Users, Fees, Reports, and Courses.  
**FR-9.4** The dashboard displays a **recent activity feed** showing the last 10 actions derived from the most recent `created_at` values across students and payments, with a label (e.g. "Student Alice Uwase created", "Payment PAY-001 recorded"). No separate audit table is added.

---

### FR-10: Sidebar Navigation Update

**FR-10.1** The sidebar lists all admin sections in this order with the specified icons and labels:
- Dashboard 📊, Students 🎓, Payments 💰, Users 👥, Staff 🏢, Fees 💵, Academic 📅, Courses 📚, Reports 📈, Notifications 🔔, Content 🖊️  

**FR-10.2** Navigation items use `NavLink` with the existing `sidebar-link` / `active` class pattern.  
**FR-10.3** The sidebar logo text is updated from "Student Tax MIS" to "UNILAK Admin".

---

## Non-Functional Requirements

**NFR-1 Backward compatibility.** All 23 existing backend tests must pass after the changes. No existing API route, response shape, or middleware may be altered.

**NFR-2 Schema idempotency.** Every schema change uses `CREATE TABLE IF NOT EXISTS` for new tables and `DO $$ ... $$` blocks for `ALTER TABLE` additions. `migrate.js` must succeed on a schema that already has all tables.

**NFR-3 CSS isolation.** New admin-module styles use the `adm-` class prefix. No existing CSS blocks in `index.css` are modified. All new CSS is appended at the end of the file.

**NFR-4 Frontend build.** `npm run build` in `frontend/` must complete without errors after all changes.

**NFR-5 Role enforcement.** Every new admin API route is protected by `requireAdmin` middleware. The student announcements endpoint is protected by `requireStudent` or `requireAuth`. The public content endpoint requires no middleware.

**NFR-6 Password security.** Passwords are always stored as bcrypt hashes (cost factor 10, consistent with the existing codebase). Plaintext passwords never appear in API responses or logs.

**NFR-7 Deactivated user login.** The login endpoint (`POST /api/auth/login`) must reject users where `active = false` with HTTP 401. This change must not break existing tests (the test admin seed row gets `active` defaulting to `true`).

**NFR-8 Deployment.** The commit that completes this work is pushed to `main`. Render (backend) and Vercel (frontend) auto-deploy from that branch.

---

## Acceptance Criteria

**AC-1** `GET /api/users` returns a paginated list with `total`, `page`, `limit`, and a `users` array. Each user object includes `id`, `name`, `email`, `role`, `active`, `created_at`.

**AC-2** `POST /api/users` with a duplicate email returns HTTP 409.

**AC-3** `POST /api/users/:id/reset-password` with a new password results in the user being able to log in with that password.

**AC-4** A user with `active = false` receives HTTP 401 when attempting to log in via `POST /api/auth/login`.

**AC-5** `GET /api/fees?program=Computer%20Science&academic_year=2026/2027` returns only fee structures matching both filters.

**AC-6** `PUT /api/academic/years/:id` with `{ is_current: true }` sets `is_current = true` on that row and `is_current = false` on all other academic year rows.

**AC-7** `GET /api/reports/outstanding` returns students who have no payments or only PENDING payments, each with their total pending amount.

**AC-8** The frontend Reports page renders a table for each of the three report types and each table has a working "Export CSV" button that triggers a `.csv` file download in the browser.

**AC-9** `GET /api/announcements?role=student` (authenticated student) returns only announcements where `target_role` is `'all'` or `'student'`.

**AC-10** `StudentDashboard` renders a visible announcement banner when at least one announcement targeted at students exists.

**AC-11** `GET /api/content/public` requires no Authorization header and returns a JSON object keyed by section, each containing key/value pairs.

**AC-12** `Landing.jsx` uses the `title` value from `/api/content/public` (if present) instead of its hardcoded default; if the API call fails or the key is absent, the hardcoded default is displayed.

**AC-13** `GET /api/courses` returns all courses with their linked semester name (or null if no semester is set).

**AC-14** `GET /api/student/courses` (authenticated student) returns only courses in which that student has an enrollment record.

**AC-15** `POST /api/staff` rejects a request with a duplicate `staff_id` with HTTP 409.

**AC-16** A user with `role = 'staff'` can be inserted via `POST /api/users` without a DB constraint violation (confirming the CHECK constraint was updated).

**AC-17** `GET /api/dashboard/stats` returns a response that includes `total_users`, `total_staff`, `active_announcements`, and `current_academic_year` alongside the existing five fields.

**AC-18** The admin sidebar renders all 11 navigation items listed in FR-10.1, and clicking each navigates to the correct `/app/*` route.

**AC-19** Running `npm test` in `backend/` reports all 23 original tests as PASS.

**AC-20** Running `npm run build` in `frontend/` exits with code 0 and produces a `dist/` directory.

**AC-21** `DELETE /api/users/:id` for a user that owns a `students` row succeeds; the students row's `user_id` is set to NULL (consistent with existing `ON DELETE SET NULL` FK on `students.user_id`).

**AC-22** The activity feed on the admin dashboard displays up to 10 entries combining the most recent student creation and payment recording events, each with a human-readable label and timestamp.

---

## Out of Scope

- Student self-service course enrollment (students registering for courses themselves).
- A dedicated staff portal / staff login experience beyond the neutral redirect described in Assumption 2.
- Email notifications (sending actual emails on announcement creation).
- Audit log table or immutable event sourcing.
- Role-based granular permissions within admin (all admins have equal access to all modules).
- Fine-grained payment installment scheduling.
- Document/file upload (transcripts, identity documents).
- Multi-language (i18n) support.
- Two-factor authentication.
- Mobile application.
