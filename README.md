# Smart Expense and Budget Tracker with Predictive Analytics

A single-folder Next.js App Router application. The same project contains the responsive UI and Node.js API routes; MongoDB is accessed through Mongoose.

## Requirements and setup

- Node.js 20+
- MongoDB running locally (or a MongoDB connection URI)

```powershell
npm install
Copy-Item .env.example .env.local
# Set a private JWT_SECRET and your local MongoDB URI in .env.local
npm run seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The seed creates:

- Admin: `admin@example.com` / `ChangeMe123!`
- Demo user: `demo@example.com` / `Demo1234!`

Change seeded credentials and the JWT secret before using this outside a local demo.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production server |
| `npm run seed` | Create the admin/demo users, categories, and a year of demo transactions |

## Included functionality

- Cookie-based JWT sign-in, bcrypt password hashes, user/admin roles, active-user checks, and login rate limiting.
- User-scoped transactions and category budgets, 80%/100% budget alerts, anomaly alerts, dashboard/reports aggregations, and forecast comparisons (SMA, WMA, linear regression, MAE, RMSE).
- Admin user/category management, system statistics, and audit-log viewing.
- CSV/PDF report downloads, responsive dashboard, dark mode, charts, validation, loading and empty states, and toast feedback.

All API routes return `{ success, data }` on success and `{ success: false, error }` on failure. Protected APIs additionally validate the signed-in user and ownership server-side.

## Project layout

```text
app/
  (auth)/                        Login and registration pages
  (app)/                         Authenticated finance pages
  api/                           Next.js route handlers (Node.js)
components/                     Shared UI, charts, navigation
lib/                            MongoDB, auth, API utilities, forecasting
models/                         Mongoose schemas and indexes
scripts/seed.js                 Demo data
middleware.js                   Cookie/JWT and role gate for protected routes
```

## Environment

Copy `.env.example` to `.env.local`; the default database is `finance` at `mongodb://127.0.0.1:27017/finance`. Set a long random `JWT_SECRET`. Keep `.env.local` private.
