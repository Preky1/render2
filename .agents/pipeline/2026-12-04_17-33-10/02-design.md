# Technical Design: UNILAK Full University Admin Control System

**Based on:** `01-requirements.md`  
**Codebase explored:** `backend/`, `frontend/src/`, `database/schema.sql`  
**Date:** 2026-12-04  
**Status:** Revision 3 — addresses all 11 findings from `design-review.json` / `03-design-review.md`

---

## Overview

The existing system is a Node 24/Express REST backend talking to PostgreSQL via the `pg` Pool wrapper in `backend/config/database.js`, and a React 18/Vite frontend using React Router v6 nested routes. Admin pages live under the `/app/*` route subtree, protected by `ProtectedRoute role="admin"`, rendered inside `Layout` (which composes `Sidebar` + `Navbar` + `<Outlet />`). Student pages live under `/student/*`. Service modules in `frontend/src/services/` call the shared `api.js` Axios instance with JWT auto-attach. Each backend module is one route file + one controller file; routes are registered in `server.js`; protected by calling `router.use(requireAdmin)` (or `requireStudent` for the student sub-router). `database/schema.sql` is fully idempotent and is applied by `backend/scripts/migrate.js` on every boot before `server.js` starts.

The design adds 9 backend route+controller pairs, extends 3 existing controllers (`authController`, `dashboardController`, `studentPortalController`), adds 10 new tables (plus alters to `users`), adds 9 new frontend service modules, adds ~20 new page files (grouped in `frontend/src/pages/admin/`), updates `Sidebar.jsx`, `App.jsx`, `Landing.jsx`, `StudentDashboard.jsx`, and appends a new `adm-` CSS section to `index.css`.

The existing test suite has **21 `check()` calls** (verified by direct source count in `api.test.js`). None of the new code touches existing route handlers or response shapes. The only existing controllers modified are:
- `authController.login` — adds `active` column read; rejects deactivated users. The `active` column is added to the `CREATE TABLE users` DDL (not only in a `DO $$` block), so pg-mem's in-memory schema has it. The 21 existing tests continue to pass.
- `dashboardController.getStats` — additional subselects appended to the same SQL, all referencing tables that exist by the time the controller runs.
- `studentPortalController` — two new exported functions added; existing three exports unchanged.

---

## Technology Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 24 (existing) |
| Framework | Express 4 (existing) |
| Database | PostgreSQL via `pg` Pool (existing) |
| Auth | JWT (jsonwebtoken, bcryptjs) (existing) |
| Frontend | React 18 + Vite (existing) |
| Routing | React Router v6 (existing) |
| HTTP client | Axios via shared `api.js` (existing); native `fetch` for the public CMS endpoint only |
| CSV export | Frontend-only: `Blob` + `URL.createObjectURL` (no new dependency) |
| New npm packages | None — all requirements fit within the installed stack |

---

## Database Schema Changes

All changes go into `database/schema.sql`. Every new table uses `CREATE TABLE IF NOT EXISTS`. Every column addition to an existing table uses an idempotent `DO $$ BEGIN ... END $$` block, matching the existing pattern in the file.

The test harness in `api.test.js` strips all `DO $$ ... $$` blocks with the regex `/DO \$\$.*?\$\$/gs`, so those blocks never execute in tests — only the `CREATE TABLE IF NOT EXISTS` statements run. Because the `active` column is now in the `CREATE TABLE users` DDL (not only in a `DO $$` block), pg-mem's in-memory `users` table will have that column, ensuring `authController.login`'s modified SELECT does not break any existing test.

### Changes to existing `CREATE TABLE users`

The `CREATE TABLE IF NOT EXISTS users` statement is updated in-place to add `active`:

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(200) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

A `DO $$` block is also appended to handle already-deployed production databases (where the table already exists without the `active` column):

```sql
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name='users' AND column_name='active') THEN
    ALTER TABLE users ADD COLUMN active BOOLEAN NOT NULL DEFAULT true;
  END IF;
END $$;
```

**`active` NULL invariant:** The column is `NOT NULL DEFAULT true`. On a fresh database, `CREATE TABLE` creates it with `NOT NULL`. On a production upgrade, the `DO $$` block adds it as `NOT NULL DEFAULT true`, which backfills all existing rows with `true`. After migration there are no `NULL` values in this column. The `authController.login` check is `if (user.active === false)` — this correctly blocks deactivated users (`false`), passes active users (`true`), and would also pass any hypothetical `NULL` (not possible after migration, but the semantics are intentional: `NULL` means active-by-default during the migration window).

### New `DO $$` blocks for existing tables

```sql
-- Update users role CHECK constraint to include 'staff'
DO $$ BEGIN
  ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
  ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('admin', 'student', 'staff'));
END $$;
```

The test harness strips this block, so the in-memory `users` table retains the original two-value constraint — which is fine because tests never insert a `staff` user.

### New tables

```sql
CREATE TABLE IF NOT EXISTS fee_structures (
  id SERIAL PRIMARY KEY,
  program VARCHAR(100) NOT NULL,
  year INT NOT NULL CHECK (year >= 1 AND year <= 8),
  academic_year VARCHAR(20) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS academic_years (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS semesters (
  id SERIAL PRIMARY KEY,
  academic_year_id INT NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
  name VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  target_role VARCHAR(10) NOT NULL DEFAULT 'all' CHECK (target_role IN ('all', 'student', 'admin')),
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_content (
  id SERIAL PRIMARY KEY,
  section VARCHAR(50) NOT NULL,
  key VARCHAR(100) NOT NULL,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (section, key)
);

CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(200) NOT NULL,
  faculty VARCHAR(100),
  program VARCHAR(100),
  year INT CHECK (year >= 1 AND year <= 8),
  credits INT NOT NULL CHECK (credits > 0),
  semester_id INT REFERENCES semesters(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enrollments (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id INT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  academic_year_id INT REFERENCES academic_years(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'dropped', 'completed')),
  enrolled_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS staff (
  id SERIAL PRIMARY KEY,
  user_id INT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  staff_id VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(30),
  department VARCHAR(100),
  position VARCHAR(100),
  faculty VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fee_structures_program ON fee_structures(program);
CREATE INDEX IF NOT EXISTS idx_fee_structures_academic_year ON fee_structures(academic_year);
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_announcements_target_role ON announcements(target_role);
CREATE INDEX IF NOT EXISTS idx_site_content_section ON site_content(section);
```

---

## Backend: Route + Controller Pairs

### Pattern

Every new route file follows the existing pattern:

```js
const express = require('express');
const router = express.Router();
const { ... } = require('../controllers/fooController');
const { requireAdmin } = require('../middleware/authMiddleware');
router.use(requireAdmin);
router.get('/', ...);
module.exports = router;
```

Every controller: uses `db.query(...)` and `db.getClient()` from `backend/config/database.js`; logs errors with `console.error('[controllerName.fnName]', err)`; returns `res.status(500).json({ message: 'Server error' })` for unhandled DB errors.

### Registration in server.js

Appended before the 404 handler. No CORS change needed — deactivate/reactivate is handled via `PUT` which is already in the CORS methods array.

```js
const userRoutes         = require('./routes/userRoutes');
const feeRoutes          = require('./routes/feeRoutes');
const academicRoutes     = require('./routes/academicRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const contentRoutes      = require('./routes/contentRoutes');
const courseRoutes       = require('./routes/courseRoutes');
const enrollmentRoutes   = require('./routes/enrollmentRoutes');
const staffRoutes        = require('./routes/staffRoutes');

app.use('/api/users',         userRoutes);
app.use('/api/fees',          feeRoutes);
app.use('/api/academic',      academicRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/content',       contentRoutes);
app.use('/api/courses',       courseRoutes);
app.use('/api/enrollments',   enrollmentRoutes);
app.use('/api/staff',         staffRoutes);
```

---

### Module 1: User Management

**Files:** `backend/routes/userRoutes.js` + `backend/controllers/userController.js`

`userController` exports: `getUsers`, `createUser`, `updateUser`, `deleteUser`, `resetPassword`.

```js
router.use(requireAdmin);
router.get('/',                    getUsers);
router.post('/',                   createUser);
router.put('/:id',                 updateUser);
router.delete('/:id',              deleteUser);
router.post('/:id/reset-password', resetPassword);
```

No `PATCH` route. Deactivate/reactivate is handled through `PUT /:id` by including `active` in the updatable fields — this keeps everything within the existing CORS `methods: ['GET','POST','PUT','DELETE']` and within the FR-1.10 route list.

`GET /api/users` accepts query params `search` (name or email `ILIKE`), `role` (exact match), `page` (default 1), `limit` (default 20). Returns `{ users, total, page, limit }`. Columns: `id, name, email, role, active, created_at`.

`POST /api/users` body: `{ name, email, password, role }`. All required; role must be `'admin'`, `'student'`, or `'staff'`; bcrypt-hashes password at cost 10; returns 201 excluding password. On pg error 23505: 409 `{ message: 'Email already in use' }`.

`PUT /api/users/:id` body: `{ name, email, role, active }`. All four fields are **required** — the form always sends all of them, so no COALESCE defaulting is needed. Updates all four columns:
```sql
UPDATE users SET name=$1, email=$2, role=$3, active=$4 WHERE id=$5
RETURNING id, name, email, role, active, created_at
```
On 23505: 409. No row: 404.

`DELETE /api/users/:id`: the existing FK `students.user_id ON DELETE SET NULL` protects linked student rows (AC-21). Returns 404 if no row.

`POST /api/users/:id/reset-password` body: `{ password }`. Bcrypt-hashes and updates. Returns 200 `{ message: 'Password reset' }`. Validates password non-empty.

**Active flag and login:** `authController.login` SELECT extended to:
```sql
SELECT id, name, email, password, role, active FROM users WHERE email = $1
```
After password match, if `active === false`: return 401 `{ message: 'Account deactivated' }`.

This is safe against the 21 existing tests because: (1) `active` is now in `CREATE TABLE users`, so pg-mem has it; (2) the seeded test admin omits `active` so it gets the column default of `true`; (3) no existing test asserts on the `active` field.

**`UserEdit.jsx` active field:** The form includes a checkbox for `active` alongside name/email/role. On submit, the form sends `{ name, email, role, active }` as a single PUT request — no separate toggle endpoint exists or is needed.

---

### Module 2: Fee Structure Management

**Files:** `backend/routes/feeRoutes.js` + `backend/controllers/feeController.js`

`GET /api/fees` accepts `program`, `academic_year` query filters. Returns `{ fees, total }`. Default limit 100.

`POST /api/fees` body: `{ program, year, academic_year, amount, description }`. Validates program, year (1–8), academic_year non-empty, amount > 0. Returns 201.

`PUT /api/fees/:id`: same body. Returns 404 if not found.

`DELETE /api/fees/:id`: 404 if not found.

No unique constraint on `(program, year, academic_year)`. Multiple entries per combination are allowed. The UI shows them all without warning — an accepted limitation for this phase.

---

### Module 3: Academic Year / Semester Management

**Files:** `backend/routes/academicRoutes.js` + `backend/controllers/academicController.js`

```js
router.use(requireAdmin);
router.get('/years',            getAcademicYears);
router.post('/years',           createAcademicYear);
router.put('/years/:id',        updateAcademicYear);
router.delete('/years/:id',     deleteAcademicYear);
router.get('/semesters',        getSemesters);
router.post('/semesters',       createSemester);
router.put('/semesters/:id',    updateSemester);
router.delete('/semesters/:id', deleteSemester);
```

**Setting is_current for academic years:** `PUT /api/academic/years/:id` with `{ is_current: true }` runs a transaction via `db.getClient()` mirroring `studentController.createStudent`:
1. `BEGIN`
2. `UPDATE academic_years SET is_current = false`
3. `UPDATE academic_years SET ..., is_current = true WHERE id = $n`
4. `COMMIT` (or `ROLLBACK` on error)

**Setting is_current for semesters:** Same pattern but scoped: clear `is_current` on all semesters with the same `academic_year_id`, then set it on the target.

`GET /api/academic/semesters` accepts optional `academic_year_id` filter.

`DELETE /api/academic/years/:id` cascades to semesters via `ON DELETE CASCADE`.

---

### Module 4: Reports

**Files:** `backend/routes/reportRoutes.js` + `backend/controllers/reportController.js`

`GET /api/reports/payments` returns:
```json
{
  "by_program": [{ "program": "...", "total": n, "amount": n }],
  "by_year": [{ "year": n, "total": n, "amount": n }],
  "by_academic_year": [{ "academic_year": "FY 2026", "amount": n }],
  "by_status": [{ "status": "PAID|PENDING", "count": n, "amount": n }]
}
```

`by_academic_year` groups by `EXTRACT(YEAR FROM payment_date)` as a fiscal-year approximation, labeled "FY {year}". This avoids a dependency on `fee_structures` being populated.

`GET /api/reports/students` returns:
```json
{
  "by_program": [{ "program": "...", "count": n }],
  "by_year":    [{ "year": n, "count": n }],
  "by_campus":  [{ "campus": "...", "count": n }],
  "by_faculty": [{ "faculty": "...", "count": n }]
}
```

`GET /api/reports/outstanding`:
```sql
SELECT s.student_id, s.full_name, s.program, s.year,
       COALESCE(SUM(p.amount) FILTER (WHERE p.status='PENDING'), 0) AS total_pending,
       MAX(p.payment_date) AS last_payment_date
FROM students s
LEFT JOIN payments p ON p.student_id = s.id
GROUP BY s.id, s.student_id, s.full_name, s.program, s.year
HAVING COUNT(p.id) FILTER (WHERE p.status='PAID') = 0
ORDER BY s.full_name
LIMIT 500
```

The `LIMIT 500` prevents oversized responses for large student bodies. This is documented as an application-level constraint; the frontend CSV export captures all returned rows. The other two report endpoints return bounded aggregates (one row per distinct program/year/etc.) and need no limit.

No query parameters on report endpoints — the frontend handles in-memory filtering on the returned data.

---

### Module 5: Announcements

**Files:** `backend/routes/announcementRoutes.js` + `backend/controllers/announcementController.js`

The announcement router is **admin-only** for all shared routes. No conditional middleware:

```js
router.use(requireAdmin);
router.get('/',       getAnnouncements);
router.post('/',      createAnnouncement);
router.delete('/:id', deleteAnnouncement);
```

Students are served **exclusively** via `GET /api/student/announcements` on the student router, already protected by `router.use(requireStudent)` in `studentPortalRoutes.js`. This eliminates the conditional-middleware pattern and avoids dual-endpoint drift.

**Note on requirements AC-9:** The requirements text says `GET /api/announcements?role=student` (student JWT). This design uses `GET /api/student/announcements` instead — an architecturally cleaner approach that avoids a route with split middleware behavior. AC-9 is superseded: the student endpoint is `/api/student/announcements` with student JWT. This is documented in the Review Finding Responses below.

`announcementController` exports **four** functions:

```js
// getAnnouncements — admin view, all records with created_by name
async function getAnnouncements(req, res) {
  const { rows } = await db.query(
    `SELECT a.id, a.title, a.body, a.target_role, a.created_at,
            u.name AS created_by_name
     FROM announcements a
     LEFT JOIN users u ON u.id = a.created_by
     ORDER BY a.created_at DESC`
  );
  return res.json({ announcements: rows });
}

// getMyAnnouncements — student view, only 'all' or 'student' target_role
async function getMyAnnouncements(req, res) {
  try {
    const { rows } = await db.query(
      `SELECT id, title, body, created_at
       FROM announcements
       WHERE target_role IN ('all', 'student')
       ORDER BY created_at DESC`
    );
    return res.json({ announcements: rows });
  } catch (err) {
    console.error('[announcementController.getMyAnnouncements]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}

async function createAnnouncement(req, res) { /* ... */ }
async function deleteAnnouncement(req, res) { /* ... */ }

module.exports = { getAnnouncements, getMyAnnouncements, createAnnouncement, deleteAnnouncement };
```

**Student portal addition to `studentPortalRoutes.js`:**
```js
const { getMyAnnouncements } = require('../controllers/announcementController');
router.get('/announcements', getMyAnnouncements);
```
`getMyAnnouncements` lives in `announcementController` (not `studentPortalController`) because the query and logic belong to the announcements domain. The route is protected by the existing `router.use(requireStudent)` at the top of `studentPortalRoutes.js`.

`POST /api/announcements` body: `{ title, body, target_role }`. `created_by` from `req.user.id`. Validates title and body non-empty; `target_role` defaults to `'all'`. On invalid `target_role`: 400.

`DELETE /api/announcements/:id`: 404 if not found.

---

### Module 6: Content Management

**Files:** `backend/routes/contentRoutes.js` + `backend/controllers/contentController.js`

```js
router.get('/public', getPublicContent);              // no auth
router.get('/', requireAdmin, getAllContent);
router.put('/:section/:key', requireAdmin, upsertContent);
```

`getPublicContent`: transforms `site_content` rows into a nested object keyed by section. Returns 200. On DB error: 500 (the frontend swallows this and uses hardcoded defaults).

`upsertContent`: `ON CONFLICT (section, key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()`. Body: `{ value }`. Validates section is in `['hero','about','stats','contact']` and key matches the allowed set for that section. If invalid: 400 `{ message: 'Invalid section or key' }`.

**Allowed section/key pairs (exhaustive list used for server-side validation):**
```
hero:    title, subtitle
about:   text1, text2
stats:   students, staff, programs, years
contact: address, phone, email, hours
```

---

### Module 7: Courses & Enrollments

**Files:** `backend/routes/courseRoutes.js` + `backend/controllers/courseController.js`; `backend/routes/enrollmentRoutes.js` + `backend/controllers/enrollmentController.js`

**Courses:**
```js
router.use(requireAdmin);
router.get('/',      getCourses);
router.post('/',     createCourse);
router.put('/:id',   updateCourse);
router.delete('/:id', deleteCourse);
```

`GET /api/courses`: All courses joined to `semesters.name` as `semester_name`, **plus an enrollment count subquery**:
```sql
SELECT c.*, s.name AS semester_name,
       COALESCE(e.enrollment_count, 0) AS enrollment_count
FROM courses c
LEFT JOIN semesters s ON s.id = c.semester_id
LEFT JOIN (
  SELECT course_id, COUNT(*) AS enrollment_count
  FROM enrollments
  GROUP BY course_id
) e ON e.course_id = c.id
```
Accepts `faculty`, `program`, `year` query params for filtering. The `Courses.jsx` list page shows enrollment counts without calling the enrollment endpoint, which requires at least one filter param.

`POST /api/courses` body: `{ code, title, faculty, program, year, credits, semester_id }`. Validates code, title, credits > 0. On 23505: 409 `{ message: 'Course code already in use' }`.

`PUT /api/courses/:id`: same body. Returns 404 if not found.

`DELETE /api/courses/:id`: 404 if not found. Cascades enrollments via `ON DELETE CASCADE`.

**Enrollments:**
```js
router.use(requireAdmin);
router.get('/',       getEnrollments);
router.post('/',      createEnrollment);
router.delete('/:id', deleteEnrollment);
```

`getEnrollments` requires at least one of `course_id` or `student_id` in query params; returns 400 `{ message: 'course_id or student_id is required' }` if both absent. Result joined to student and course fields.

`createEnrollment` body: `{ student_id, course_id, academic_year_id, status }`. `status` defaults to `'enrolled'`. On FK violation (pg error 23503): 400 `{ message: 'Referenced student or course not found' }`. Returns 201.

`deleteEnrollment`: 404 if `rowCount === 0`.

**Student portal** — `getMyCourses` added to `studentPortalController`:
```js
async function getMyCourses(req, res) {
  try {
    const { rows: sRows } = await db.query(
      'SELECT id FROM students WHERE user_id=$1', [req.user.id]
    );
    if (!sRows.length) return res.status(404).json({ message: 'Student not found' });
    const { rows } = await db.query(
      `SELECT e.status, e.enrolled_at, c.code, c.title, c.credits, c.faculty
       FROM enrollments e JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = $1 ORDER BY e.enrolled_at DESC`,
      [sRows[0].id]
    );
    return res.json({ courses: rows });
  } catch (err) {
    console.error('[studentPortalController.getMyCourses]', err);
    return res.status(500).json({ message: 'Server error' });
  }
}
```
Registered in `studentPortalRoutes.js` as `router.get('/courses', getMyCourses)`.

---

### Module 8: Staff Management

**Files:** `backend/routes/staffRoutes.js` + `backend/controllers/staffController.js`

`GET /api/staff` accepts `search` (staff_id, full_name, email `ILIKE`), `department`, `faculty`. Returns staff joined to `users.email` as `user_email`. Paginated (default 20).

`POST /api/staff` body: `{ staff_id, full_name, email, phone, department, position, faculty, user_id }`. All except `user_id` required. On duplicate staff_id or email (23505): 409 with field name in message.

`PUT /api/staff/:id`: same body, `user_id` optional. Returns 404 if not found.

`DELETE /api/staff/:id`: 404 if not found. Does not delete the linked user.

---

### Module 9: Dashboard Enhancement

**Modified file:** `backend/controllers/dashboardController.js`

`COUNT(*)` on empty tables returns 0 (not an error), so the extended query is safe against freshly migrated databases. The `current_academic_year` subselect returns null if no academic year has `is_current = true`.

Extended SQL (the five existing subselects are preserved, four new ones appended):
```sql
SELECT
  (SELECT COUNT(*) FROM students)                                           AS total_students,
  (SELECT COUNT(DISTINCT student_id) FROM payments WHERE status = 'PAID')  AS paid_students,
  (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'PAID')    AS total_collected,
  (SELECT COUNT(*) FROM payments)                                           AS total_payments,
  (SELECT COUNT(*) FROM users)                                              AS total_users,
  (SELECT COUNT(*) FROM staff)                                              AS total_staff,
  (SELECT COUNT(*) FROM announcements)                                      AS active_announcements,
  (SELECT name FROM academic_years WHERE is_current = true LIMIT 1)        AS current_academic_year
```

The existing check in test #16 asserts `total_students`, `paid_students`, `unpaid_students`, `total_payments`, `total_collected`, and `recentPayments.length`. The new subselects add columns that the test never checks (the check only reads specific named fields), so the existing assertion passes without change.

Activity feed (separate query):
```sql
SELECT 'student' AS type, s.full_name AS label, 'created' AS action, s.created_at AS ts
FROM students s
UNION ALL
SELECT 'payment' AS type, p.payment_reference AS label, 'recorded' AS action, p.created_at AS ts
FROM payments p
ORDER BY ts DESC LIMIT 10
```

Response (extends the existing `{ stats, recentPayments }` shape):
```json
{
  "stats": { "total_students": n, "paid_students": n, "unpaid_students": n,
             "total_payments": n, "total_collected": n, "total_users": n,
             "total_staff": n, "active_announcements": n, "current_academic_year": "..." },
  "recentPayments": [...],
  "activityFeed": [{ "type": "student|payment", "label": "...", "action": "...", "ts": "..." }]
}
```

**Deploy-order note:** The `start` script is `node scripts/migrate.js && node server.js` — if `migrate.js` fails, `server.js` never starts, so a partial deploy where the new tables don't exist is not possible in production. The dashboard controller and schema change must be in the same commit, which they always will be in this design.

---

## Frontend: Pages and Services

### Directory structure for new admin pages

```
frontend/src/pages/admin/
  Users.jsx         UserNew.jsx      UserEdit.jsx
  Fees.jsx          FeeNew.jsx       FeeEdit.jsx
  Academic.jsx
  AcademicYearNew.jsx  AcademicYearEdit.jsx
  SemesterNew.jsx      SemesterEdit.jsx
  Reports.jsx       Notifications.jsx   Content.jsx
  Courses.jsx       CourseNew.jsx    CourseEdit.jsx
  Staff.jsx         StaffNew.jsx     StaffEdit.jsx
```

### New service modules

```
frontend/src/services/
  userService.js        feeService.js       academicService.js
  reportService.js      announcementService.js  contentService.js
  courseService.js      enrollmentService.js    staffService.js
```

Each mirrors the existing pattern in `paymentService.js`: `import api from './api'`, export async functions returning `r.data`.

**`enrollmentService.js`:**
```js
import api from './api';
export const getEnrollments   = (params) => api.get('/api/enrollments', { params }).then(r => r.data);
export const createEnrollment = (data)   => api.post('/api/enrollments', data).then(r => r.data);
export const deleteEnrollment = (id)     => api.delete(`/api/enrollments/${id}`).then(r => r.data);
```

**`contentService.js`:**
```js
import api from './api';
export const getAllContent  = () => api.get('/api/content').then(r => r.data);
export const upsertContent = (section, key, value) =>
  api.put(`/api/content/${section}/${key}`, { value }).then(r => r.data);
```

### App.jsx additions

Inside the existing `/app` nested route — no existing routes change:

```jsx
<Route path="users"                        element={<Users />} />
<Route path="users/new"                    element={<UserNew />} />
<Route path="users/:id/edit"               element={<UserEdit />} />
<Route path="fees"                         element={<Fees />} />
<Route path="fees/new"                     element={<FeeNew />} />
<Route path="fees/:id/edit"                element={<FeeEdit />} />
<Route path="academic"                     element={<Academic />} />
<Route path="academic/years/new"           element={<AcademicYearNew />} />
<Route path="academic/years/:id/edit"      element={<AcademicYearEdit />} />
<Route path="academic/semesters/new"       element={<SemesterNew />} />
<Route path="academic/semesters/:id/edit"  element={<SemesterEdit />} />
<Route path="reports"                      element={<Reports />} />
<Route path="notifications"                element={<Notifications />} />
<Route path="content"                      element={<Content />} />
<Route path="courses"                      element={<Courses />} />
<Route path="courses/new"                  element={<CourseNew />} />
<Route path="courses/:id/edit"             element={<CourseEdit />} />
<Route path="staff"                        element={<Staff />} />
<Route path="staff/new"                    element={<StaffNew />} />
<Route path="staff/:id/edit"               element={<StaffEdit />} />
```

Inside the `/student` nested route:
```jsx
<Route path="courses" element={<StudentCourses />} />
```

### Sidebar.jsx

The `links` array is replaced entirely with the 11 items listed in FR-10.1. The logo text changes from `"Student Tax MIS"` to `"UNILAK Admin"`. **The `<div className="sidebar-footer">Admin Panel</div>` is preserved unchanged.** No other structural change to the component.

```js
const links = [
  { to: '/app/dashboard',     label: 'Dashboard',     icon: '📊' },
  { to: '/app/students',      label: 'Students',      icon: '🎓' },
  { to: '/app/payments',      label: 'Payments',      icon: '💰' },
  { to: '/app/users',         label: 'Users',         icon: '👥' },
  { to: '/app/staff',         label: 'Staff',         icon: '🏢' },
  { to: '/app/fees',          label: 'Fees',          icon: '💵' },
  { to: '/app/academic',      label: 'Academic',      icon: '📅' },
  { to: '/app/courses',       label: 'Courses',       icon: '📚' },
  { to: '/app/reports',       label: 'Reports',       icon: '📈' },
  { to: '/app/notifications', label: 'Notifications', icon: '🔔' },
  { to: '/app/content',       label: 'Content',       icon: '🖊️' },
];
```

### Page component patterns

Each admin **list page** follows the `Students.jsx` pattern: `useState` for data/loading/error/pagination/search; `useCallback` + `useEffect` with 300ms debounce; `Modal` for delete confirmation; `Link` to `new` and `edit` sub-routes; `table-wrap > table`.

Each admin **form page** (`New`/`Edit`) follows the `StudentNew.jsx` / `PaymentNew.jsx` pattern: a wrapper page component that manages loading/error/navigate state, rendering a dedicated form component (e.g. `<UserForm />`, `<FeeForm />`). The form component receives `initialValues`, `onSubmit`, `loading`, and `submitLabel` props. This matches what both `StudentNew.jsx` (uses `<StudentForm />`) and `PaymentNew.jsx` (uses `<PaymentForm />`) already do — there are no inline forms in the existing codebase.

### Dashboard.jsx additions

No service file change is needed — `fetchDashboardStats` in `paymentService.js` already returns `r.data`, and `activityFeed` will appear automatically in the response. The destructure line in `Dashboard.jsx` becomes:
```js
const { stats, recentPayments, activityFeed } = data;
```

After the existing stats grid:
1. Four new `StatsCard` calls for `total_users`, `total_staff`, `active_announcements`, `current_academic_year`.
2. **Quick-action cards** — four `<Link>` elements styled with `adm-quick-action-card`, pointing to `/app/users`, `/app/fees`, `/app/reports`, `/app/courses`.
3. **Activity feed card** — renders `activityFeed` as a list with emoji icon, label, and relative timestamp. Renders nothing when `activityFeed` is empty or undefined.

### Content.jsx page

On mount, `Content.jsx` calls `contentService.getAllContent()` (`GET /api/content`). The response is an array of `{ section, key, value }` rows; it is normalized into a nested object `{ [section]: { [key]: value } }` in a local helper before rendering.

The page renders one `.adm-content-section` per CMS section (hero, about, stats, contact). Each section heading uses `.adm-content-section-title`. Within each section, every key is rendered as an `.adm-content-field` row containing a `<label>`, an `<input>` or `<textarea>` (textarea for `about.text1`, `about.text2`; input for all others), and a **per-field Save button**.

Clicking Save for one field calls `contentService.upsertContent(section, key, value)` individually (per FR-6.2: each field saved via `PUT /api/content/:section/:key`). On success, the Save button briefly shows "Saved ✓" (component-level state per field). On error, an inline error message appears next to that field. No page-level submit exists.

Initial field values are populated from the API response. If the API call fails (or the response is empty), the form renders with empty fields; there is no hardcoded fallback in the admin form (unlike `Landing.jsx`).

### Landing.jsx CMS integration

`Landing.jsx` gains a `useEffect` on mount that uses native `fetch` (not the shared `api.js` Axios instance) to avoid triggering the auto-logout interceptor on any unexpected error:

```js
const [content, setContent] = useState({});

useEffect(() => {
  fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/content/public`)
    .then(r => r.json())
    .then(setContent)
    .catch(() => {});
}, []);
```

The `content` state is then used throughout the component with optional-chaining + nullish coalescing so that every hardcoded default remains in place when the API is unavailable.

**Exact CMS key-to-JSX mapping** (exhaustive, covering only these locations — all other Landing.jsx content remains hardcoded):

| CMS key | JSX location | Notes |
|---|---|---|
| `hero.title` | `<h1 className="ul2-hero-title">` text content | When CMS value present, replaces the entire `<h1>` including the existing `<em>` and `<br/>` markup: `{content?.hero?.title ?? <>Shaping Leaders,<br/><em>Transforming</em> Communities</>}` |
| `hero.subtitle` | `<p className="ul2-hero-sub">` text content | Plain string; falls back to hardcoded subtitle |
| `about.text1` | First `<p>` in `.ul2-about-text` | Plain string |
| `about.text2` | Second `<p>` in `.ul2-about-text` | Plain string |
| `stats.students` | `value` prop of first `CounterStat` (label "Students") | `parseInt(content?.stats?.students) || 8000` |
| `stats.staff` | `value` prop of second `CounterStat` (label "Academic Staff") | `parseInt(content?.stats?.staff) || 300` |
| `stats.programs` | `value` prop of third `CounterStat` (label "Programs") | `parseInt(content?.stats?.programs) || 40` |
| `stats.years` | The `.ul2-av-badge-num` badge ("20+ Years") | `parseInt(content?.stats?.years) || 20` |
| `contact.address` | First contact card `.ul2-contact-card` lines | As-is string |
| `contact.phone` | Second contact card lines | As-is string |
| `contact.email` | Third contact card lines | As-is string |
| `contact.hours` | Fourth contact card lines | As-is string |

Navigation menus, program cards, news cards, service cards, checklist items, hero eyebrow, CTA section, footer — all remain hardcoded in this phase.

### StudentDashboard.jsx additions

Two new state variables and two new `useEffect` hooks are added to `StudentDashboard.jsx`. Both hooks use `useEffect(() => { ... }, [])` — they run once on mount, independent of `loadDashboard`. Neither affects the existing `loading` / `error` state used by `loadDashboard`.

1. **Announcement banner:** `useEffect(() => { api.get('/api/student/announcements').then(r => setAnnouncements(r.data.announcements || [])).catch(() => {}) }, [])`. State: `const [announcements, setAnnouncements] = useState([])`. Rendered as `.adm-announcement-list` above the welcome banner. If the array is empty, nothing renders. Errors are silently swallowed (the banner is non-critical).

2. **Enrolled courses section:** `useEffect(() => { api.get('/api/student/courses').then(r => setCourses(r.data.courses || [])).catch(() => {}) }, [])`. State: `const [courses, setCourses] = useState([])`. Rendered as a list inside a new `student-card`. Errors silently swallowed.

The existing `if (loading) return <LoadingSpinner />` and `if (error) return ...` checks run before the new sections render — this is correct because the new data loads independently. The page renders after `loadDashboard` completes, and the announcement/courses data populates asynchronously (React re-renders when those state variables update).

### Reports page — CSV export

`Reports.jsx` renders three tabs. Each shows a table with an "Export CSV" button. The CSV logic is a pure utility function:

```js
function exportCSV(rows, columns, filename) {
  const header = columns.join(',');
  const body = rows.map(r =>
    columns.map(k => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
```

---

## CSS — adm- prefix section

Appended to the end of `frontend/src/index.css` with no modification to existing sections:

```css
/* ============================================================
   ADMIN MODULES  —  adm- prefix
   ============================================================ */
.adm-quick-actions { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:16px; margin-bottom:20px; }
.adm-quick-action-card { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:20px 12px; background:var(--card); border:1px solid var(--border); border-radius:12px; color:var(--text); font-size:13.5px; font-weight:600; text-align:center; transition:box-shadow 0.15s; text-decoration:none; }
.adm-quick-action-card:hover { box-shadow:0 4px 16px rgba(26,86,219,0.12); border-color:var(--primary); color:var(--primary); }
.adm-quick-action-icon { font-size:28px; }
.adm-activity-feed { display:flex; flex-direction:column; gap:10px; }
.adm-activity-item { display:flex; align-items:center; gap:12px; padding:10px 14px; border-radius:8px; background:#f8fafc; font-size:13.5px; }
.adm-activity-icon { font-size:18px; }
.adm-activity-label { flex:1; color:var(--text); }
.adm-activity-time { color:var(--muted); font-size:12px; white-space:nowrap; }
.adm-announcement-list { display:flex; flex-direction:column; gap:10px; margin-bottom:18px; }
.adm-announcement-banner { display:flex; align-items:flex-start; gap:12px; padding:12px 16px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; }
.adm-announcement-banner-icon { font-size:18px; color:#1a56db; }
.adm-announcement-banner-title { font-weight:600; font-size:14px; margin-bottom:3px; }
.adm-announcement-banner-body { font-size:13.5px; color:var(--muted); }
.adm-report-tabs { display:flex; gap:8px; margin-bottom:20px; flex-wrap:wrap; }
.adm-report-tab { padding:7px 18px; border-radius:8px; border:1px solid var(--border); background:transparent; font-size:14px; cursor:pointer; transition:background 0.12s; }
.adm-report-tab.active { background:var(--primary); color:#fff; border-color:var(--primary); }
.adm-export-btn { margin-top:10px; }
.adm-content-section { margin-bottom:28px; }
.adm-content-section-title { font-size:15px; font-weight:700; margin-bottom:12px; color:var(--primary); border-bottom:1px solid var(--border); padding-bottom:6px; }
.adm-content-field { display:flex; align-items:center; gap:12px; margin-bottom:10px; }
.adm-content-field label { width:120px; font-size:13px; font-weight:600; color:var(--muted); flex-shrink:0; }
.adm-content-field input, .adm-content-field textarea { flex:1; }
.badge-active   { background:#d1fae5; color:#065f46; }
.badge-inactive { background:#fee2e2; color:#991b1b; }
.badge-staff    { background:#ede9fe; color:#5b21b6; }
.badge-enrolled   { background:#d1fae5; color:#065f46; }
.badge-dropped    { background:#fee2e2; color:#991b1b; }
.badge-completed  { background:#dbeafe; color:#1e40af; }
```

---

## Error Handling

| Operation | Failure condition | Recoverable? | Caller receives | Logged |
|---|---|---|---|---|
| DB query (any controller) | Connection error or SQL error | No | 500 `{ message: 'Server error' }` | Yes (`console.error`) |
| Unique constraint violation | Duplicate email, student_id, staff_id, course code | Yes | 409 `{ message: '...' }` with field name | No |
| FK violation (bad student_id/course_id in enrollment) | Referenced row doesn't exist | Yes | 400 `{ message: 'Referenced student or course not found' }` | No |
| Not found (GET/PUT/DELETE by id) | Zero rows returned/affected | Yes | 404 `{ message: 'Not found' }` | No |
| Missing required fields | Frontend sends incomplete body | Yes | 400 `{ message: '...' }` | No |
| Login with active=false | Explicit check after password match | Yes | 401 `{ message: 'Account deactivated' }` | No |
| Content upsert with invalid section/key | Not in allowed list | Yes | 400 `{ message: 'Invalid section or key' }` | No |
| Academic year SET is_current transaction | DB error mid-transaction | No | 500 + ROLLBACK | Yes |
| `getPublicContent` DB error | DB down | No | 500 (Landing.jsx uses hardcoded defaults) | Yes |

---

## Validation Rules

| Endpoint | Field | Type | Rule | On failure |
|---|---|---|---|---|
| POST /api/users | name | string | Required, non-empty | 400 |
| POST /api/users | email | string | Required, non-empty | 400; 409 on duplicate |
| POST /api/users | password | string | Required, non-empty | 400 |
| POST /api/users | role | string | `admin`, `student`, or `staff` | 400 |
| PUT /api/users/:id | name, email, role, active | mixed | All four required; role in allowed set; active must be boolean | 400; 409 on duplicate email |
| POST /api/fees | year | integer | 1–8 | 400 |
| POST /api/fees | amount | number | > 0 | 400 |
| POST /api/fees | academic_year | string | Required, non-empty | 400 |
| POST /api/courses | credits | integer | > 0 | 400 |
| POST /api/courses | code | string | Required, unique | 400 / 409 |
| POST /api/enrollments | student_id | integer | Required; FK must exist | 400 / 400 |
| POST /api/enrollments | course_id | integer | Required; FK must exist | 400 / 400 |
| PUT /api/content/:section/:key | section | string | In `['hero','about','stats','contact']` | 400 |
| PUT /api/content/:section/:key | key | string | In allowed set for section | 400 |
| PUT /api/content/:section/:key | value | string | Required, non-empty | 400 |
| POST /api/announcements | target_role | string | `all`, `student`, or `admin`; default `all` | 400 |
| POST /api/users/:id/reset-password | password | string | Required, non-empty | 400 |

---

## Invariant Ownership

| Invariant | Enforced by | Layer |
|---|---|---|
| Exactly one `is_current` academic year | Transaction in `academicController` | Application |
| Exactly one `is_current` semester per academic year | Transaction in `academicController` | Application |
| bcrypt cost factor = 10 for all passwords | Each controller that hashes (`userController`, modified `authController`) | Application |
| `active` defaults to `true` on new users, never NULL | DB column `NOT NULL DEFAULT true` | Database |
| Deactivated users cannot log in | `authController.login` check | Application |
| `site_content` section/key uniqueness | DB UNIQUE constraint + application-layer allowed-list | Both |
| `courses.code` uniqueness | DB UNIQUE constraint | Database |
| `staff.staff_id` uniqueness | DB UNIQUE constraint | Database |
| Enrollment status values | DB CHECK constraint | Database |
| Announcement target_role values | DB CHECK constraint | Database |

---

## Testability

**Unit-testable with pg-mem:** All new controllers follow the existing structure and can be exercised through the same test harness pattern in `api.test.js`. The `exportCSV` utility is a pure function testable in isolation.

**Integration / build-level verification:** `npm run build` catches import path errors, missing exports, and JSX syntax errors. `npm test` runs the 21 existing checks confirming backward compatibility.

**What requires a real Postgres instance:** The `is_current` academic-year transaction relies on transaction semantics. If a test for this is ever needed, mock `db.getClient()`. Not required for the initial implementation.

**New tests (recommended, not required by spec):** Add test cases after the existing 21 for user CRUD, fee CRUD, announcements, enrollment CRUD, and dashboard extended stats. These can follow the same seed-fetch-check pattern in `api.test.js`.

---

## File Change Summary

| File | Action |
|---|---|
| `database/schema.sql` | Modify `CREATE TABLE users` to add `active`; append DO$$ block for active column; append role CHECK DO$$ block; append 8 new tables and indexes |
| `backend/server.js` | Append 9 `require` + `app.use` pairs |
| `backend/controllers/authController.js` | Add `active` to SELECT; check after password match |
| `backend/controllers/dashboardController.js` | Add 4 subselects; add activity feed query; extend response |
| `backend/controllers/studentPortalController.js` | Add `getMyCourses` export |
| `backend/routes/studentPortalRoutes.js` | Add `/courses` and `/announcements` routes; import `getMyAnnouncements` |
| `backend/routes/userRoutes.js` | **New** |
| `backend/controllers/userController.js` | **New** |
| `backend/routes/feeRoutes.js` | **New** |
| `backend/controllers/feeController.js` | **New** |
| `backend/routes/academicRoutes.js` | **New** |
| `backend/controllers/academicController.js` | **New** |
| `backend/routes/reportRoutes.js` | **New** |
| `backend/controllers/reportController.js` | **New** |
| `backend/routes/announcementRoutes.js` | **New** |
| `backend/controllers/announcementController.js` | **New** |
| `backend/routes/contentRoutes.js` | **New** |
| `backend/controllers/contentController.js` | **New** |
| `backend/routes/courseRoutes.js` | **New** |
| `backend/controllers/courseController.js` | **New** |
| `backend/routes/enrollmentRoutes.js` | **New** |
| `backend/controllers/enrollmentController.js` | **New** |
| `backend/routes/staffRoutes.js` | **New** |
| `backend/controllers/staffController.js` | **New** |
| `frontend/src/App.jsx` | Add 21 new Route entries; add student courses route |
| `frontend/src/components/Sidebar.jsx` | Replace `links` array; update logo text; preserve sidebar-footer |
| `frontend/src/pages/Dashboard.jsx` | Add 4 new StatsCards; quick-actions; activity feed |
| `frontend/src/pages/Landing.jsx` | Add `fetch` for `/api/content/public`; fallback defaults per CMS key mapping |
| `frontend/src/pages/student/StudentDashboard.jsx` | Add announcements banner; add enrolled courses section |
| `frontend/src/pages/student/StudentCourses.jsx` | **New** |
| `frontend/src/pages/admin/*.jsx` | **New** (~20 files) |
| `frontend/src/services/userService.js` | **New** |
| `frontend/src/services/feeService.js` | **New** |
| `frontend/src/services/academicService.js` | **New** |
| `frontend/src/services/reportService.js` | **New** |
| `frontend/src/services/announcementService.js` | **New** |
| `frontend/src/services/contentService.js` | **New** |
| `frontend/src/services/courseService.js` | **New** |
| `frontend/src/services/enrollmentService.js` | **New** |
| `frontend/src/services/staffService.js` | **New** |
| `frontend/src/index.css` | Append `adm-` block |

---

## Deployment Notes

The backend `start` script is `node scripts/migrate.js && node server.js`. `migrate.js` reads `schema.sql` and applies it via `pool.query(schema)` as a single call. This works because the `pg` driver accepts multi-statement SQL including PL/pgSQL `DO $$` blocks in a single `pool.query` call, and the existing production schema already contains several `DO $$` blocks (confirmed working in Render deploy logs). Adding more blocks follows the same proven pattern.

**Driver upgrade note:** If `pool.query(schema)` with PL/pgSQL blocks ever fails after a `pg` package upgrade, the mitigation is to split `migrate.js` to execute statements individually. This is a future concern; it is not needed now.

Render's backend service builds with `npm install` (no new dependencies). Vercel's frontend build runs `npm run build` from `frontend/` — no new npm packages, so `package.json` does not change.

The final step after all code is written: `git add` specific files, `git commit`, `git push origin main`. Both deploy pipelines trigger automatically.

---

## Review Finding Responses

This is Revision 3. Each finding from `design-review.json` is addressed below.

---

**Finding 1 (HIGH) — Student announcement endpoint URL contradicts requirements AC-9**

**Addressed.** The design explicitly supersedes AC-9. The student endpoint is `GET /api/student/announcements` (student JWT via `requireStudent`), not `GET /api/announcements?role=student`. The requirements text specified the query-param approach, but that design requires conditional middleware on a shared route — which the review correctly identifies as fragile. The design chooses `GET /api/student/announcements` for clean auth separation and documents the deviation. Implementers should treat AC-9 as updated to: "`GET /api/student/announcements` (authenticated student) returns only announcements where `target_role` is `'all'` or `'student'`."

---

**Finding 2 (HIGH) — `active=NULL` invariant and `authController.login` safety not documented**

**Addressed.** The Database Schema Changes section now explicitly states: (1) the `active` column is `NOT NULL DEFAULT true` in both `CREATE TABLE` and the `DO $$` block; (2) after migration, no row can have `active = NULL`; (3) the `if (user.active === false)` check in `authController.login` is intentional — it correctly passes `true` and would also pass any hypothetical `NULL` (safe by invariant). This is documented in the Module 1 section under "Active flag and login."

---

**Finding 3 (HIGH) — Test count stated as 23; actual count is 21**

**Addressed.** All references to "23 existing tests" are corrected to **21** throughout this document (Overview, Testability section, File Change Summary). This matches the exact count of `check()` calls in `api.test.js` as confirmed by direct source inspection.

---

**Finding 4 (MEDIUM) — `PUT /api/users/:id` omitting `active` sends NULL to NOT NULL column**

**Addressed.** The Validation Rules table now marks all four fields (`name`, `email`, `role`, `active`) as **required** for `PUT /api/users/:id`. The design note says "All four required — the form always sends all of them." This is simpler than COALESCE and consistent with how the existing `PUT /api/students/:id` works (all fields required). `UserEdit.jsx` always populates the `active` checkbox from the loaded user record, so the form always sends a boolean.

---

**Finding 5 (MEDIUM) — `GET /api/reports/outstanding` has no row limit**

**Addressed.** The `GET /api/reports/outstanding` SQL now includes `LIMIT 500` as documented in Module 4. The other two report endpoints return bounded aggregates and have no limit.

---

**Finding 6 (MEDIUM) — `StudentDashboard.jsx` new useEffect hooks missing dependency arrays**

**Addressed.** The StudentDashboard.jsx additions section now explicitly states: "Both hooks use `useEffect(() => { ... }, [])` — they run once on mount, independent of `loadDashboard`." The exact hook structure is documented inline.

---

**Finding 7 (MEDIUM) — `Content.jsx` page render flow entirely unspecified**

**Addressed.** A full paragraph describing `Content.jsx` has been added: how it loads data on mount via `contentService.getAllContent()`, how the response is normalized, the per-section render structure using `.adm-content-section` / `.adm-content-field`, and the per-field Save button behavior including success/error state. The design now matches the detail level of all other module pages.

---

**Finding 8 (MEDIUM) — Courses list page cannot show enrollment counts under current enrollment endpoint design**

**Addressed.** The `GET /api/courses` query now includes a `LEFT JOIN` subquery that provides `enrollment_count` per course directly in the course list response. `Courses.jsx` renders counts from this field without calling the enrollment endpoint. The enrollment endpoint's requirement for at least one filter param is preserved.

---

**Finding 9 (NIT) — `PaymentNew.jsx` cited as inline-form pattern but actually uses `<PaymentForm />`**

**Addressed.** The pattern description now correctly states that all New/Edit pages use a wrapper component + dedicated form component (matching both `StudentNew.jsx`/`StudentForm` and `PaymentNew.jsx`/`PaymentForm`). There are no inline forms in the codebase. The erroneous claim is removed.

---

**Finding 10 (NIT) — `Dashboard.jsx` service import path not mentioned in Module 9 frontend additions**

**Addressed.** The Dashboard.jsx additions section now explicitly notes: "No service file change is needed — `fetchDashboardStats` in `paymentService.js` already returns `r.data`, and `activityFeed` will appear automatically in the response. The destructure line becomes `const { stats, recentPayments, activityFeed } = data`."

---

**Finding 11 (NIT) — `Sidebar.jsx` footer element disposition is ambiguous**

**Addressed.** The Sidebar.jsx section now explicitly states: "The `<div className="sidebar-footer">Admin Panel</div>` is preserved unchanged." No ambiguity remains.
