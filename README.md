# Student Tax Management Information System (Student Tax MIS)

A web-based system that allows an administrator to manage students and track their tax/fee payments. Built with React, Node.js, Express and PostgreSQL.

## Features

- **Admin authentication** — JWT login with bcrypt-hashed passwords
- **Dashboard** — total students, paid/unpaid students, total payments, total amount collected, recent payments
- **Student management** — add, view, search, edit, delete, and per-student detail pages
- **Payment management** — record, search, edit and delete payments with PAID/PENDING status
- **Student payment status** — computed from payment records
- **Responsive UI** — works on desktop, tablet and mobile

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS, React Router, Axios |
| Backend | Node.js, Express.js, REST API |
| Database | PostgreSQL (`pg` package) |
| Auth | JWT, bcryptjs |
| Deployment | Frontend → Vercel, Backend + DB → Render |

## Project Structure

```text
student-tax-mis/
├── frontend/            # React + Vite app
│   ├── src/
│   │   ├── components/  # Navbar, Sidebar, ProtectedRoute, Modal, forms, etc.
│   │   ├── pages/       # Login, Dashboard, Students, Payments, ...
│   │   ├── services/    # Axios API services
│   │   ├── context/     # AuthContext
│   │   └── index.css
├── backend/             # Express API
│   ├── config/          # database.js (pg Pool)
│   ├── controllers/     # auth, student, payment, dashboard
│   ├── middleware/      # JWT auth middleware
│   ├── routes/          # auth, student, payment, dashboard routes
│   ├── scripts/         # createAdmin.js
│   ├── test/            # API test suite
│   └── server.js
├── database/
│   └── schema.sql       # PostgreSQL tables + indexes
└── README.md
```

## Requirements

- Node.js 18 or newer
- PostgreSQL 14 or newer

## Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/Preky1/render2.git
cd render2

# 2. Install dependencies
npm install          # run inside both frontend/ and backend/
```

## PostgreSQL Setup

1. Create a database:

```sql
CREATE DATABASE student_tax_mis;
```

2. Load the schema (creates all tables):

```bash
psql -U postgres -d student_tax_mis -f database/schema.sql
```

3. Create the first administrator account:

```bash
cd backend
# set DATABASE_URL in backend/.env first (see below)
npm run createAdmin
```

The script prompts for name, email and password (or accepts `ADMIN_NAME`,
`ADMIN_EMAIL`, `ADMIN_PASSWORD` environment variables). Passwords are hashed
with bcrypt before being stored.

## Environment Variables

Copy the example files and fill in real values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Backend (`backend/.env`)

| Variable | Description |
|---|---|
| `PORT` | Server port (default 5000) |
| `DATABASE_URL` | PostgreSQL connection string, e.g. `postgresql://postgres:password@localhost:5432/student_tax_mis` |
| `JWT_SECRET` | Long random string used to sign JWTs |
| `FRONTEND_URL` | Frontend origin allowed by CORS (e.g. `http://localhost:5173` in dev, your Vercel URL in production) |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL, e.g. `http://localhost:5000` |

**Never commit `.env` files.** They are listed in `.gitignore`.

## Running the Backend

```bash
cd backend
npm run dev     # development (nodemon)
# or
npm start       # production
```

The API runs on `http://localhost:5000`.

## Running the Frontend

```bash
cd frontend
npm run dev
```

The app runs on `http://localhost:5173`. Log in with the admin account you
created earlier.

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/login` | Admin login, returns JWT | No |
| GET | `/api/auth/me` | Current user | Yes |
| GET | `/api/students` | List students (`?search=&page=&limit=`) | Yes |
| GET | `/api/students/:id` | Student details + payment summary | Yes |
| POST | `/api/students` | Create student | Yes |
| PUT | `/api/students/:id` | Update student | Yes |
| DELETE | `/api/students/:id` | Delete student (cascades payments) | Yes |
| GET | `/api/payments` | List payments (`?search=&status=&page=&limit=`) | Yes |
| GET | `/api/payments/:id` | Payment details | Yes |
| POST | `/api/payments` | Create payment | Yes |
| PUT | `/api/payments/:id` | Update payment | Yes |
| DELETE | `/api/payments/:id` | Delete payment | Yes |
| GET | `/api/dashboard/stats` | Dashboard statistics | Yes |
| GET | `/api/health` | Health check | No |

## Tests

```bash
cd backend
npm test
```

Runs the full API against the real schema loaded into an in-memory
PostgreSQL instance and verifies login, JWT, student CRUD, payment CRUD,
search and dashboard statistics (23 checks).

## Deployment

The project is configured for **automatic deployment**.

### Automatic deployment — one-time setup

**Backend + Database (Render Blueprint):**

1. Render Dashboard → **New → Blueprint** → select the `Preky1/render2` repository.
2. Render reads `render.yaml` and automatically creates:
   - the `student-tax-mis-db` PostgreSQL database,
   - the `student-tax-mis-api` Web Service (root `backend`, `npm install` / `npm start`),
   - a generated `JWT_SECRET`,
   - the `DATABASE_URL` wiring.
3. Fill in the three prompts during blueprint creation:
   - `ADMIN_EMAIL` — the login email for the first administrator
   - `ADMIN_PASSWORD` — the login password (set on first boot; also set `ADMIN_NAME`)
4. On first boot the service runs `scripts/migrate.js`, which applies
   `database/schema.sql` and creates the admin account automatically —
   no manual SQL or `createAdmin` run needed.
5. Auto-deploy is on: every push to `main` redeploys the backend.

**Frontend (Vercel):**

1. Vercel → **Add New → Project** → import `Preky1/render2`.
   The `frontend/vercel.json` sets the framework (Vite), build command and
   output directory, so the defaults are correct (Root Directory: `frontend`).
2. Add the environment variable `VITE_API_URL` = your Render backend URL,
   e.g. `https://student-tax-mis-api.onrender.com` (no trailing slash).
3. Deploy. Every push to `main` redeploys automatically.

**CORS:** the backend accepts requests from any `https://*.vercel.app`
origin plus the exact `FRONTEND_URL` you configure, so login works on the
first Vercel deploy before you set `FRONTEND_URL`. Once you have your final
Vercel URL (or a custom domain), set `FRONTEND_URL` on the Render service
and optionally set `STRICT_CORS=true` to restrict CORS to that origin only.

### Manual deployment (alternative, without Blueprint)

<details>
<summary>Manual steps</summary>

1. Create a **PostgreSQL** database on Render (New → PostgreSQL).
   Copy the **Internal Database URL**.
2. Run `database/schema.sql` against it once (from the Render dashboard's
   query editor or locally with `psql` and the External URL).
3. Create a **Web Service**:
   - Repository: `Preky1/render2`
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Environment variables:
   - `DATABASE_URL` — the Render PostgreSQL Internal Database URL
   - `JWT_SECRET` — a long random string
   - `FRONTEND_URL` — your Vercel frontend URL (set after deploying the frontend)
   - `PORT` — `10000` (Render sets this automatically; you can also leave it unset)
5. Create the first admin from your machine:

```bash
cd backend
# temporarily put the Render EXTERNAL database URL in .env
ADMIN_NAME="Admin" ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="YourPassword" \
DATABASE_URL="postgresql://...render..." npm run createAdmin
```

### Frontend → Vercel

1. Import the repo on Vercel.
   - Framework Preset: **Vite**
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist` (Vite default)
2. Environment variable:
   - `VITE_API_URL` = your Render backend URL, e.g. `https://your-service.onrender.com`
3. After the frontend is deployed, copy its URL (e.g. `https://render2.vercel.app`)
   into the Render backend's `FRONTEND_URL` environment variable. The backend
   CORS policy accepts requests from this origin (plus `*.vercel.app`), so this
   step locks in your final domain.

</details>

## Troubleshooting

| Problem | Fix |
|---|---|
| `Unable to connect to PostgreSQL` on backend start | Check `DATABASE_URL` in `backend/.env`; make sure PostgreSQL is running |
| Login fails locally | Did you run `npm run createAdmin`? Is the backend running on port 5000? |
| Frontend shows network errors | Set `VITE_API_URL` in `frontend/.env` and restart `npm run dev` |
| CORS error in browser | `FRONTEND_URL` on the backend must exactly match the frontend origin (protocol + host, no trailing slash) |
| Login works locally but not on Vercel | `VITE_API_URL` must be the public Render URL; re-deploy after changing it |
| Duplicate key errors | Student IDs, emails and payment references are unique — use different values |

## License

MIT
