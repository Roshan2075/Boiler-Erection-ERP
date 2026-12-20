# Boiler Erection ERP

A separate, multi-project Boiler Erection Project Management System for P.E. Erectors Pvt. Ltd.

## Confirmed product decisions
- Multiple projects with project-scoped data
- Individual employee login and role-based access (Admin, Engineer, Viewer)
- Approval workflow: Draft → Pending → Under Review → Approved / Rejected / Revision Required
- Premium black-and-gold interface
- Independent GitHub repository and Supabase project

## Technology
- React + Vite
- Supabase Auth, PostgreSQL, Storage and Row Level Security
- Responsive desktop and mobile UI

## Local development
1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the Supabase publishable key.
4. Run `npm run dev`.

Never put a Supabase service-role/secret key in frontend environment variables.

## Environment
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The database schema and authenticated workflows will be introduced in reviewed migrations before production use.
