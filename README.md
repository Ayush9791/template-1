# Pharmacy Website + Inventory CRM

A reusable, multi-tenant pharmacy website template built with Next.js App Router, JavaScript and Supabase. Each pharmacy deployment connects to its own Supabase project. No database credentials or pharmacy data are bundled in this repository.

## Stack
- Next.js 15, React 19, JavaScript
- Supabase Auth with cookie-based SSR sessions
- PostgreSQL with Row-Level Security
- Vercel deployment through GitHub

## Local setup
1. Install Node.js 20.9 or later.
2. Run `npm install`.
3. Create a Supabase project for this pharmacy deployment.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the Supabase publishable/anon key).
5. Apply `supabase/migrations/0001_pharmacy_core.sql` in the Supabase SQL Editor.
6. In Supabase Authentication, enable email/password sign-in and configure the allowed redirect URLs for this domain.
7. Run `npm run dev`.
8. Open `/setup` to register the first owner and create the pharmacy workspace.

## First owner account
The first account registered through `/setup` becomes the owner of a new pharmacy. The database RPC creates the pharmacy and owner membership atomically. The RPC refuses a second owner pharmacy for the same account. Disable public self-registration after the owner account has been created; staff onboarding should be invitation-only in a production rollout.

## Roles
- **Owner:** pharmacy profile, publishing and inventory administration.
- **Admin:** inventory and pharmacy profile administration.
- **Pharmacist:** add and update medicine records.
- **Staff:** update stock counts only; cannot alter catalogue details or delete products.

Membership roles live in the database, not user-editable auth metadata. Every exposed table has RLS enabled. Public visitors can read only published pharmacy and medicine fields. Exact quantities and expiry dates remain private; public access is restricted at the database column-grant level as well as by RLS.

## Data model
- `pharmacies`: public pharmacy profile and licence/pharmacist fields.
- `pharmacy_members`: pharmacy membership and role.
- `medicines`: private inventory plus explicitly published availability.

## Before onboarding real pharmacies
This is a working starter, not a complete pharmacy ERP. Add owner-only staff invitations and role management, batch-level stock ledger, audit history, expiry alerts, pharmacist photo storage, profile editor, password reset, email verification, rate limiting, monitoring and backups before production use. Review the exact current UP FSDA circular and each pharmacy's obligations with the district Drug Inspector. This template is not legal advice or a compliance certificate.

Never expose service-role keys in browser variables. The application uses only the public anon/publishable key and database RLS.

## Deployment
Connect the repository to Vercel, add the two Supabase public environment variables, and deploy. Each pharmacy should use a separate Supabase project and its own environment configuration. The code can be forked or deployed repeatedly without sharing customer data.
