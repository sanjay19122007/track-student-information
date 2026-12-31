# Northgate Registrar — Student Management System

A full-stack Student Management System built with React, TypeScript, Tailwind CSS, Express.js, Drizzle ORM, and Cloud SQL for PostgreSQL (with a standalone MySQL 8+ export script included in `database/student_management_mysql.sql`).

## Features

- **Authentication & Role Access**: Google Sign-In via Firebase Auth with server-side ID token verification on every `/api/*` endpoint. Supports registering authorized administrators (`super_admin`, `admin`, `registrar`), updating roles, and revoking access.
- **Dashboard & Analytics**: Live SQL aggregations for total students, active students, teachers, courses, and departments, plus enrollment bar charts, monthly admission trends, enrollment status breakdowns, top courses, and recent registrations.
- **Student Management**: Complete CRUD, live search (by name, student ID, or email), cascading department & course filters, status filter, sortable columns, server-side pagination, CSV export, printable student detail profiles, and optional profile photos with resilient initials fallbacks.
- **Teacher Management**: Full CRUD, search, department & status filtering, pagination, and course assignment validation.
- **Course Management**: Full CRUD, department assignment, level filter, duration/credit metadata, and live enrolled student & faculty counts. Delete protection prevents removing courses with enrolled students.
- **Department Management**: Full CRUD, search, live counts for students/courses/faculty, and a detail drawer displaying every linked course, faculty member, and student. Delete protection guards referenced departments.

## Database Architecture

> **Note on SQL Engine**: This AI Studio workspace provisions **Cloud SQL for PostgreSQL** managed with Drizzle ORM (`src/db/schema.ts`). All five required relational tables (`admins`, `departments`, `courses`, `teachers`, `students`) use primary keys, foreign-key constraints, unique constraints, and indexes. A standalone **MySQL 8+** equivalent script is provided at `database/student_management_mysql.sql` for MySQL-based submissions or external hosting.

## Project Structure

```text
├── server.ts                         # Express entry point (API + Vite dev / prod SPA)
├── database/
│   └── student_management_mysql.sql  # Standalone MySQL 8+ DDL & seed script
├── src/
│   ├── db/
│   │   ├── schema.ts                 # Drizzle PostgreSQL relational schema
│   │   ├── index.ts                  # pg.Pool connection pool (Object Method)
│   │   └── drizzle.config.ts         # Drizzle Kit configuration
│   ├── lib/
│   │   ├── firebase.ts               # Client Firebase Auth SDK
│   │   └── firebase-admin.ts         # Server ID token verification
│   ├── middleware/
│   │   └── auth.ts                   # Auth & RBAC Express middleware
│   ├── server/
│   │   ├── controllers/              # MVC route handlers
│   │   ├── routes/api.ts             # RESTful API router
│   │   └── utils/validation.ts       # Zod schemas & DB error mapping
│   ├── components/
│   │   ├── forms/                    # Student form modal
│   │   ├── layout/                   # AppShell (sidebar + header)
│   │   └── ui/                       # Modal, ConfirmDialog, Pagination, Avatar, etc.
│   ├── context/                      # AuthContext & ToastContext
│   ├── pages/                        # Dashboard, Students, StudentDetail, Teachers, Courses, Departments, Admins, Login
│   ├── services/api.ts               # Axios API client with token interceptor
│   ├── types/index.ts                # Shared TypeScript domain interfaces
│   └── App.tsx                       # React Router setup & protected route guard
```

## REST API Reference

All routes under `/api` (except `/api/health`) require `Authorization: Bearer <firebase-id-token>`.

| Module | Endpoints |
| :--- | :--- |
| Health | `GET /api/health` |
| Auth | `GET /api/auth/me` |
| Dashboard | `GET /api/dashboard/stats` |
| Students | `GET /api/students`, `GET /api/students/export/csv`, `GET /api/students/:id`, `POST /api/students`, `PUT /api/students/:id`, `DELETE /api/students/:id` |
| Teachers | `GET /api/teachers`, `POST /api/teachers`, `PUT /api/teachers/:id`, `DELETE /api/teachers/:id` |
| Courses | `GET /api/courses`, `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id` |
| Departments | `GET /api/departments`, `GET /api/departments/:id`, `POST /api/departments`, `PUT /api/departments/:id`, `DELETE /api/departments/:id` |
| Administrators | `GET /api/admins`, `POST /api/admins`, `PUT /api/admins/:id`, `DELETE /api/admins/:id` |

## Environment Variables

Configure these in `.env` for local or external deployments (never commit real secrets):

```env
SQL_HOST=
SQL_USER=
SQL_PASSWORD=
SQL_DB_NAME=
SQL_ADMIN_USER=
SQL_ADMIN_PASSWORD=
APP_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
```

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Provide your PostgreSQL environment variables in `.env` and push the schema:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
3. Start the full-stack server:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build && npm start
   ```

## Deployment Instructions (External Hosting)

- **GitHub**: Initialize a repository (`git init && git add . && git commit -m "Initial commit"`), create a remote repository on GitHub, and push your branch (`git push -u origin main`).
- **Database**: Provision a hosted PostgreSQL database (Cloud SQL, Neon, Supabase, or Render Postgres) and run `drizzle-kit push`, OR import `database/student_management_mysql.sql` if targeting a MySQL 8+ server.
- **Backend + Full-Stack Node.js (Render / Cloud Run)**:
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Configure all `SQL_*`, `APP_URL`, and `CORS_ORIGIN` environment variables in your host dashboard.
- **Separate Frontend Hosting (Vercel / Netlify)**:
  - Deploy the Vite build (`dist/`), configure API proxying or update Axios `baseURL` to point to your deployed Express backend URL, and add the frontend domain to `CORS_ORIGIN`.

> **Deployment Status**: No external deployment URL is claimed until you explicitly publish the application.
