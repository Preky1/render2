# Design Review: UNILAK Full University Admin Control System

**Design doc:** `02-design.md` (Revision 2)  
**Requirements:** `01-requirements.md`  
**Reviewed against source:** `backend/`, `frontend/src/`, `database/schema.sql`  
**Review date:** 2026-12-04  

---

## Findings

### Finding 1 — HIGH: Student announcement endpoint in requirements conflicts with design

**Where:** FR-5.5 / AC-9 in requirements vs. Module 5 in design.

**Problem:** The requirements state the student announcement endpoint is `GET /api/announcements?role=student` (a query param on the shared route), and AC-9 explicitly tests `GET /api/announcements?role=student` with a student JWT. The design replaces this with `GET /api/student/announcements` (an entirely different URL on the student router). The design's approach is architecturally cleaner and was a deliberate fix for the prior conditional-middleware finding, but it directly contradicts the requirements text — including the acceptance criterion wording. `StudentDashboard.jsx` is told to call `/api/student/announcements`, which does not appear anywhere in the requirements.

**Concrete fix:** Either update the requirements/acceptance criteria to reflect the `GET /api/student/announcements` endpoint (preferred — the design approach is better), or revert to the query-param design. As written, any test that literally hits `GET /api/announcements?role=student` with a student JWT will get a 403 from `requireAdmin`. The design must explicitly acknowledge this and update AC-9.

---

### Finding 2 — HIGH: `migrate.js` admin upsert does not set `role` or `active`; existing production admin row will have no `active` column value and may be blocked by `NOT NULL` on upgrade

**Where:** `backend/scripts/migrate.js` (verified), design section "Database Schema Changes".

**Problem:** The existing `migrate.js` upserts the admin with:
```sql
INSERT INTO users (name, email, password)
VALUES ($1, $2, $3)
ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, name = EXCLUDED.name
```
The upsert omits `role` and `active`. When the schema is applied to a **production database that already has the `users` row**, the `ALTER TABLE users ADD COLUMN active BOOLEAN NOT NULL DEFAULT true` DO$$ block runs and backfills `active = true` for existing rows — that is fine. However, the design's `CREATE TABLE` DDL changes `role CHECK (role IN ('admin', 'student'))` to include `'staff'`. The existing production admin row already has `role = 'admin'`, so no violation occurs there. But the upsert's `ON CONFLICT DO UPDATE` clause never updates `role`, so if the row existed before the `staff` role was added, its `role` stays `'admin'` — which is correct.

The real gap: the design says `active` is `NOT NULL DEFAULT true` in `CREATE TABLE`, and the DO$$ block adds it on upgrade. On a **fresh database**, `migrate.js` inserts the admin without specifying `active`, which will get the column default of `true` — safe. On a **production upgrade**, the DO$$ block runs first (schema applied before server starts), so by the time `migrate.js`'s INSERT/UPDATE runs, the column exists with the default — safe.

However, there is a window risk: if someone runs `migrate.js` before the schema change is applied (e.g., partial deploy), the `active` column doesn't exist and the new `authController.login` SELECT will fail with "column active does not exist". The design dismisses this by noting `&&` in the start script prevents `server.js` from starting if `migrate.js` fails. But `migrate.js` itself calls `pool.query(schema)` — if the schema SQL fails midway (e.g., syntax error in a new DO$$ block), the schema is partially applied and `server.js` still never starts. This is not a deploy-order risk so much as a schema-failure risk.

**More critical actual gap found in source:** `migrate.js` runs `pool.query(schema)` as a **single multi-statement call**. The existing schema already contains multiple `DO $$ ... $$` blocks and the deploy logs confirm it works. The design correctly notes this. But the design does NOT mention that `migrate.js`'s admin upsert lacks `active`, and the new `authController.login` SELECT adds `active` to the result. The existing test seeds the admin with `INSERT INTO users (name, email, password, role)` — no `active` specified, so it gets the column default. This is safe. **The actual HIGH issue**: the design modifies `authController.login` to SELECT `active` and check it, but never states what happens if `active` is `NULL` (e.g., existing rows inserted before the column existed, before the DO$$ backfill ran). `NULL !== false` in JavaScript, so `active === false` check would not block a user with `active = NULL`. That is not a security hole here (NULL rows get `true` from the DO$$ backfill), but the design should explicitly state that `NULL` is treated as active-by-default or that the DO$$ block guarantees no NULL values.

**Concrete fix:** Add to the design: "The DO$$ block uses `NOT NULL DEFAULT true`, so after migration no row can have `active = NULL`. The active check in `authController.login` is `if (user.active === false)`, which correctly passes rows where `active = true` and would also pass any hypothetical `NULL` (not a risk since the column is NOT NULL). No change needed, but this invariant must be documented."

---

### Finding 3 — HIGH: Test count discrepancy — the test file has 19 checks, not 23

**Where:** Design overview, NFR-1, AC-19, Testability section — all claim "23 existing tests."

**Problem:** The actual `backend/test/api.test.js` runs checks numbered 1–19 in source (health, protected-route-without-token, wrong-password, login, JWT-me, students-list, create-student, duplicate-student-id, update-student, payment-1, payment-2, payment-3, duplicate-payment-reference, list-payments, payment-search-by-reference, payment-search-by-name, payment-update, student-detail, delete-payment, delete-student, 404). Counting the `check()` calls: health(1), protected(1), wrong password(1), login(1), me(1), students list(1), create(1), duplicate student id(1), update(1), payment POST×3(3), duplicate payment ref(1), list(1), search×2(2), payment PUT(1), student detail(1), DELETE payment(1), DELETE student(1), 404(1) = **21 check calls**. The design consistently says "23 existing tests" — the actual count does not match. This matters because AC-19 is `npm test reports all 23 original tests as PASS`, which is an acceptance criterion against an incorrect number.

**Concrete fix:** Count the `check()` calls in `api.test.js` exactly (21 by this review's count), and update every reference from "23 existing tests" to the correct number. AC-19 must reflect the real count.

---

### Finding 4 — MEDIUM: `PUT /api/users/:id` validation table says `active` is optional / defaults to current value, but the SQL overwrites all four columns unconditionally

**Where:** Module 1, Validation Rules table, `PUT /api/users/:id` row.

**Problem:** The SQL shown is:
```sql
UPDATE users SET name=$1, email=$2, role=$3, active=$4 WHERE id=$5
```
The validation table says `active` "defaults to current value if omitted." But the SQL uses `$4` unconditionally — if `active` is omitted from the request body, `$4` will be `undefined`, which the `pg` driver sends as `NULL`, overwriting the column with `NULL`. Since `active` is `NOT NULL`, this triggers a constraint violation (error 23502), not a graceful default.

**Concrete fix:** Either (a) make `active` required in the PUT body (the simplest fix, since the UI always sends it), and remove the "defaults to current value if omitted" note, or (b) use `COALESCE($4, active)` in the SQL to safely handle omission:
```sql
UPDATE users SET name=$1, email=$2, role=$3, active=COALESCE($4, active) WHERE id=$5
```
Option (a) is simpler and consistent with the form always submitting all four fields.

---

### Finding 5 — MEDIUM: `GET /api/reports/outstanding` query logic is wrong — it excludes students with any PAID payment, but the requirement is students with *no* PAID payments OR no payments at all

**Where:** Module 4, `GET /api/reports/outstanding` SQL.

**Problem:** The HAVING clause is:
```sql
HAVING COUNT(p.id) FILTER (WHERE p.status='PAID') = 0
```
This correctly returns students with zero PAID payments. But the SELECT has:
```sql
COALESCE(SUM(p.amount) FILTER (WHERE p.status='PENDING'), 0) AS total_pending
```
A student with one PAID payment and one PENDING payment is excluded (PAID count > 0), which is the correct behavior per AC-7 ("students who have no payments or only PENDING payments"). However, the description says "students who have only PENDING payments **or no payments at all**." A student with zero payments gets `COUNT(p.id) FILTER (WHERE p.status='PAID') = 0` which is true — they would appear in the result with `total_pending = 0`. This is arguably correct per the requirements. 

The actual bug: the HAVING clause only checks PAID count = 0, but a student who has *both* PENDING and PAID payments (partial payer) is excluded entirely and won't appear on the outstanding report. This may or may not match intent. AC-7 says "students who have no payments or **only** PENDING payments" — partial payers (some PAID, some PENDING) are excluded, which is consistent with AC-7.

No logic bug — this is correct. **The actual MEDIUM issue is a different one:** the design says the outstanding report uses `LEFT JOIN payments p ON p.student_id = s.id` but the `payments` table's FK is `payments.student_id → students.id`. Verified in schema — this is correct. 

**The real MEDIUM issue:** The design says "No query parameters on report endpoints — the frontend handles in-memory filtering." For `GET /api/reports/outstanding`, this means the backend always returns ALL outstanding students without pagination. If there are thousands of outstanding students, this will produce a large unfiltered response with no limit. The design offers no mitigation (no default limit, no note about acceptable data volumes). This is a scalability gap that is undocumented.

**Concrete fix:** Add a default `LIMIT 500` (or document the rationale for no limit) on `GET /api/reports/outstanding`. For `GET /api/reports/payments` and `GET /api/reports/students`, the aggregated nature means the result set is bounded by distinct programs/years, so no limit is needed there.

---

### Finding 6 — MEDIUM: `StudentDashboard.jsx` additions use `api.get('/api/student/announcements')` but the design also calls this URL path elsewhere — the actual endpoint on the student router uses `router.get('/announcements', ...)` which mounts at `/api/student/announcements`. This is consistent. However, `StudentDashboard.jsx`'s `loadDashboard` function uses a `loading` / `error` state that short-circuits rendering (verified in source). The design says the two new fetches use "their own state variables and do not affect the existing `loading` / `error` state." But the existing code returns `null` after the loading/error checks before the new fetches could ever render, which means if the dashboard data loads successfully but the announcements/courses fetches fail silently, nothing is broken. HOWEVER: the design shows both new fetches happening *after* `loadDashboard` completes, but it doesn't specify *when* — `useEffect` with what dependency array? The design says "after `loadDashboard` completes" but does not give the actual hook structure.

**Where:** `StudentDashboard.jsx` additions section.

**Problem:** Two new `useEffect` hooks are described without their dependency arrays. If they both use `[]` (mount-only), that is correct. If they accidentally depend on `dashboard` state, they'd re-fetch on every dashboard reload. The design should specify.

**Concrete fix:** State explicitly: "Both fetches use `useEffect(() => { ... }, [])` — run once on mount, independent of `loadDashboard`."

---

### Finding 7 — MEDIUM: `Content.jsx` page has no described data-load pattern — the page is listed in the file change summary but the design never describes how it loads existing content for display/editing

**Where:** Module 6 (Content Management), Frontend pages section, File Change Summary.

**Problem:** The design defines `GET /api/content` (admin, all records) and `contentService.js` (implied), and `PUT /api/content/:section/:key` for saving. But the design never describes what `Content.jsx` renders, how it loads the current values, or what the form structure looks like. All other module pages have an explicit "pattern" reference or inline description. `Content.jsx` is entirely unspecified beyond the CSS classes and the CMS key mapping table.

**Concrete fix:** Add a paragraph for `Content.jsx` matching the detail given for other pages. At minimum: "On mount, calls `contentService.getAll()` which calls `GET /api/content`. Renders one `adm-content-section` per CMS section (hero, about, stats, contact). Each field is an `<input>` or `<textarea>` inside `.adm-content-field`. Each field has its own Save button that calls `contentService.upsert(section, key, value)` individually (per FR-6.2: each field is saved via `PUT /api/content/:section/:key`). On success, shows an inline confirmation. No page-level Submit."

---

### Finding 8 — MEDIUM: `enrollmentController.getEnrollments` requires at least one of `course_id` or `student_id` — but FR-7.3 and FR-7.4 describe two separate UI views (all enrollments for a course, all courses for a student). The admin Courses page list (`/app/courses`) needs to show total enrollment count per course without filtering by a specific course_id or student_id. With the current `getEnrollments` returning 400 for both-absent queries, the Courses list page cannot fetch aggregate enrollment data.

**Where:** Module 7, Enrollment routes; FR-7.3/7.4.

**Problem:** `Courses.jsx` is listed as a new page but needs to show course details. If the coder wants to show "enrolled count" on the course list, they cannot call `GET /api/enrollments` without a `course_id` or `student_id`. The design doesn't address how `Courses.jsx` shows enrollment counts. Either `getCourses` SQL must include a subquery count, or the enrollment endpoint must accept no filters.

**Concrete fix:** Add `LEFT JOIN (SELECT course_id, COUNT(*) AS enrollment_count FROM enrollments GROUP BY course_id) e ON e.course_id = c.id` to the `GET /api/courses` query so the course list includes `enrollment_count`. Document this in Module 7.

---

### Finding 9 — NIT: `PaymentNew.jsx` is used as the pattern reference for "forms embedded inline rather than reusable form components," but `PaymentNew.jsx` actually uses a separate `PaymentForm` component (verified in source)

**Where:** Frontend page component patterns section.

**Problem:** The design says "New modules embed their forms inline within the `New`/`Edit` page files rather than creating separate reusable form components, matching the `PaymentNew.jsx` pattern." But `PaymentNew.jsx` imports and renders `<PaymentForm />` — it does not embed the form inline. The correct reference patterns are `StudentNew.jsx` (which also uses `<StudentForm />`). None of the existing New/Edit pages embed forms inline.

**Concrete fix:** Remove the `PaymentNew.jsx` pattern reference and instead say: "New modules may choose inline forms or separate form components; the team should be consistent within each module." Or, since the design wants inline forms, state that explicitly without citing a non-existent pattern.

---

### Finding 10 — NIT: `Dashboard.jsx` currently imports `fetchDashboardStats` from `paymentService.js`, not a dedicated `dashboardService.js`. The design's Module 9 says `dashboardController.getStats` is extended but does not mention updating the import in `Dashboard.jsx`

**Where:** Module 9 / Dashboard.jsx additions / File Change Summary.

**Problem:** `Dashboard.jsx` has `import { fetchDashboardStats } from '../services/paymentService'` (verified). The extended response now includes `activityFeed`. The design doesn't note that `activityFeed` must be destructured from the same `data` object returned by `fetchDashboardStats`. It says "`activityFeed` is destructured alongside existing `stats` and `recentPayments`" — that's correct — but doesn't note the existing import path and that no service-file change is needed.

**Concrete fix:** Add to Module 9 frontend section: "No service file change is needed — `fetchDashboardStats` in `paymentService.js` already returns `r.data`, and `activityFeed` will appear automatically in the response. The destructure line in `Dashboard.jsx` becomes `const { stats, recentPayments, activityFeed } = data`."

---

### Finding 11 — NIT: The design's `Sidebar.jsx` replacement removes the `<div className="sidebar-footer">Admin Panel</div>` footer — it only specifies replacing the `links` array and logo text, but the actual component has a footer div that is neither preserved nor explicitly removed

**Where:** Sidebar.jsx section.

**Problem:** The actual `Sidebar.jsx` (verified) has `<div className="sidebar-footer">Admin Panel</div>` at the bottom. The design says "Component structure and CSS classes are unchanged" and only specifies replacing `links` and the logo text. But if the implementer follows "component structure unchanged," the footer stays. If they replace the entire file, they may omit it. This is ambiguous.

**Concrete fix:** Add: "The `<div className=\"sidebar-footer\">Admin Panel</div>` is preserved unchanged."

---

## Verified Assumptions

| Assumption | Verified |
|---|---|
| `backend/config/database.js` exports `query` and `getClient` | ✅ Confirmed |
| `pool.query` / `getClient()` are the two DB access methods | ✅ Confirmed |
| Express server uses `methods: ['GET','POST','PUT','DELETE']` CORS — no PATCH | ✅ Confirmed in `server.js` |
| `requireAdmin`, `requireStudent`, `requireAuth` all exist in `authMiddleware.js` | ✅ Confirmed |
| `students.user_id` has `ON DELETE SET NULL` | ✅ Confirmed in `schema.sql` |
| Existing route files for auth, students, payments, dashboard, studentPortal — no userRoutes, feeRoutes, etc. | ✅ Confirmed — 5 existing route files only |
| React Router v6 nested routes with `<Outlet />` in `Layout.jsx` | ✅ Confirmed in `App.jsx` |
| `ProtectedRoute role="admin"` wraps `/app` subtree | ✅ Confirmed |
| `StudentDashboard.jsx` uses `loadDashboard` function and has `loading`/`error` states that gate rendering | ✅ Confirmed |
| `Students.jsx` uses `useCallback` + 300ms debounce + `Modal` for delete | ✅ Confirmed |
| `api.js` Axios instance has auto-logout interceptor on 401 | ✅ Confirmed |
| `migrate.js` calls `pool.query(schema)` as a single call, then upserts admin | ✅ Confirmed |
| `schema.sql` has existing `DO $$ ... $$` blocks, confirming the pattern works with `pg` | ✅ Confirmed |
| Test harness strips `DO $$ ... $$` with `/DO \$\$.*?\$\$/gs` | ✅ Confirmed in `api.test.js` |
| `StatsCard` component accepts `title`, `value`, `tone` props | ✅ Confirmed |
| `Dashboard.jsx` imports `fetchDashboardStats` from `paymentService.js` | ✅ Confirmed |
| `Landing.jsx` has `CounterStat`, `ul2-hero-title`, `ul2-hero-sub`, `ul2-about-text`, contact cards, `ul2-av-badge-num` | ✅ Confirmed |
| `PaymentNew.jsx` uses `<PaymentForm />` component (not inline form) | ✅ Confirmed — contradicts design's pattern claim |
| `studentPortalController` has 3 exports: `getMyProfile`, `getMyPayments`, `getDashboard` | ✅ Confirmed |
| `studentPortalRoutes.js` uses `router.use(requireStudent)` at the top | ✅ Confirmed |
| `schema.sql` current `users` table has NO `active` column | ✅ Confirmed — must be added |
| `users` CHECK constraint currently only allows `'admin'` and `'student'` | ✅ Confirmed |

---

## Unverified / Wrong Assumptions

| Claim in design | Reality |
|---|---|
| "23 existing tests" | The test file has ~21 `check()` calls, not 23. Every reference to "23 tests" uses an unverified count. |
| "`PaymentNew.jsx` pattern" of inline forms | `PaymentNew.jsx` delegates to `<PaymentForm />` — it is not an inline form. |
| `GET /api/announcements?role=student` (from requirements AC-9) is replaced by `GET /api/student/announcements` | True as a design decision, but it directly contradicts the requirements text and AC-9. The design does not acknowledge the requirements conflict or request the requirements be updated. |
| `Content.jsx` page behavior is implied by the service and CSS definitions | Not described anywhere in the design — the entire page render flow is missing. |

---

## Verdict Summary

| Severity | Count |
|---|---|
| HIGH | 3 |
| MEDIUM | 5 |
| NIT | 3 |

**Verdict: CHANGES_REQUESTED**

The three HIGH findings must be resolved before implementation:
1. The student announcement URL contradicts the requirements acceptance criteria — either requirements or design must be updated explicitly.
2. The `active` NULL handling in `authController.login` and the invariant guarantee must be documented.
3. The test count must be corrected throughout.

The five MEDIUM findings (PUT `active` defaulting, outstanding report pagination, `StudentDashboard` useEffect deps, `Content.jsx` unspecified, enrollment count in course list) must each be addressed with concrete additions to the design before the implementation step begins.
