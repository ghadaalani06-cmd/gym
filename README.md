# PULSE — Fitness & wellness membership marketplace

A ClassPass-inspired marketplace for discovering and booking boutique fitness classes. Initial market: Dubai, UAE.

## Included in this starter
- Mobile-first discovery experience with activity filters and class cards
- Demo booking flow, credit balance, favorites and cancellations
- Membership plan selection UI (AED)
- Customer navigation for Discover, My bookings, Membership and Profile
- Role-based workspace at `/workspace` with separate customer, studio-owner and platform-admin views
- Studio class creation and bulk `.xlsx`, `.xls` and `.csv` schedule import with a review step
- Admin feature toggles and platform announcements in the workspace preview
- Supabase relational schema with row-level security policies
- Environment variable template for Supabase and Stripe

## Run locally
1. Install Node.js 22+.
2. Copy `.env.example` to `.env.local`.
3. Run `npm install`, then `npm run dev`.
4. Open http://localhost:3000 for the customer discovery demo or http://localhost:3000/workspace for the role-based workspace.

Authentication is now wired to the existing Supabase `vision` project using isolated `gym_*` tables so the VISION app's existing tables are not modified. New signups receive the customer role. Studio-owner access is requested and approved by a PULSE admin. `/workspace` reads the signed-in user's database role and renders the matching workspace. Class creation and booking use the database with row-level security. Spreadsheet upload remains available in the preview workspace only and still needs a persistent import pipeline before launch. Credit accounting, payments, full admin feature controls, studio verification UI and booking capacity transactions are not yet production complete.

## Production architecture
- **Web:** Next.js App Router on Vercel.
- **Data/auth:** Supabase Auth + Postgres on the existing VISION Supabase project. Apply `supabase/migrations/202612180003_vision_gym_roles.sql`; it creates only `gym_*` tables and does not change VISION's existing tables.
- **Payments:** Stripe Checkout + verified webhooks. Keep all secret keys server-side.
- **Booking integrity:** implement a Postgres transaction/RPC that locks the session and membership balance, checks capacity and credits, inserts booking + ledger entry atomically. Add cancellation-window rules and idempotency.
- **Roles:** customer, studio_owner, admin. Role is read from `gym_profiles`; user sign-up metadata cannot grant privileged roles. The first PULSE admin must be promoted manually by a trusted project owner in the Supabase SQL editor after creating their account.

## Launch checklist
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Production, Preview and Development environment variables (the `.env.example` contains the VISION project's public URL and publishable key).
- Implement email OTP/OAuth auth and profile bootstrap trigger.
- Implement secure booking/cancellation RPCs and waitlist promotion.
- Build studio portal, class/session CRUD and admin verification.
- Configure Stripe products/prices, Checkout, webhook signature verification and subscription lifecycle.
- Add location search/maps, notifications, legal pages, privacy, terms, cancellation/refund policy.
- Add tests, monitoring, backups and production security review.

## Commercial note
Plan prices and class credits in the demo are placeholders. Confirm studio payout terms, VAT treatment, payment fees, cancellation windows and UAE legal requirements before launch.
