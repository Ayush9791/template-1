# Pharmacy Website + Inventory CRM

A reusable, multi-tenant pharmacy website template built with Next.js App Router, JavaScript and Supabase. Each pharmacy deployment should connect to its own Supabase project.

## Stack
- Next.js 15, React 19, JavaScript
- Supabase Auth with cookie-based SSR sessions
- PostgreSQL with Row-Level Security
- Vercel deployment through GitHub

## Local setup
1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Create a dedicated Supabase project for the pharmacy.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Apply migrations in order: `0001_pharmacy_core.sql`, then `0002_security_hardening.sql`.
6. In Supabase Authentication, enable email/password sign-in and configure allowed redirect URLs.
7. Run `npm run dev`.

## Owner provisioning
Public owner registration is disabled. The `/setup` route is informational only, and the database RPC that previously created arbitrary owner workspaces is no longer executable by anon or authenticated users. Provision the initial owner through a trusted Supabase administrator workflow. Do not expose a service-role key to the browser. Do not manually create auth users without also creating the matching owner membership.

## Roles
- **Owner:** pharmacy profile, publishing and inventory administration.
- **Admin:** inventory and pharmacy profile administration.
- **Pharmacist:** add and update medicine records.
- **Staff:** update stock counts only; cannot alter catalogue details or delete products.

Membership roles live in the database, not user-editable auth metadata. Every exposed table has RLS enabled. Public medicine reads are restricted by column grants and RLS. Exact quantities and expiry dates remain private.

## Security notes
- The owner creation RPC is revoked from public, anon and authenticated roles.
- Anonymous pharmacy reads are limited to public profile columns.
- Inventory quantity changes are recorded in an append-only audit table by a database trigger.
- The audit table is readable only by authenticated pharmacy owners/admins through RLS.
- The demo dashboard uses local sample data and does not authenticate or write to Supabase.

## Production checklist
This is not a complete pharmacy ERP or a compliance certificate. Before onboarding real pharmacies:
- Implement verified owner/staff invitations and role-management UI.
- Configure Supabase Auth rate limits, CAPTCHA/abuse protection where appropriate, email verification and password recovery.
- Configure backups, monitoring and alerting.
- Add batch-level stock, expiry alerts and a complete audit/retention policy.
- Review the current UP FSDA circular and each pharmacy's obligations with the district Drug Inspector.

Never expose service-role keys in browser variables. The application uses the public anon/publishable key and database RLS.
