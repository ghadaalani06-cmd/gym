# PULSE — Fitness & wellness membership marketplace

A ClassPass-inspired marketplace for discovering and booking boutique fitness classes. Initial market: Dubai, UAE.

## Included in this starter
- Mobile-first discovery experience with activity filters and class cards
- Demo booking flow, credit balance, favorites and cancellations
- Membership plan selection UI (AED)
- Customer navigation for Discover, My bookings, Membership and Profile
- Supabase relational schema with row-level security policies
- Environment variable template for Supabase and Stripe

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env.local`.
3. Run `npm install`, then `npm run dev`.
4. Open http://localhost:3000.

The current UI uses clearly marked demo data. Authentication, persistent bookings, real credit accounting, studio dashboards and payment checkout are not yet connected. Do not accept real payments or represent demo bookings as confirmed reservations.

## Production architecture
- **Web:** Next.js App Router on Vercel.
- **Data/auth:** Supabase Auth + Postgres. Apply `supabase/migrations/202612180001_initial_schema.sql` after creating a Supabase project.
- **Payments:** Stripe Checkout + verified webhooks. Keep all secret keys server-side.
- **Booking integrity:** implement a Postgres transaction/RPC that locks the session and membership balance, checks capacity and credits, inserts booking + ledger entry atomically. Add cancellation-window rules and idempotency.
- **Roles:** member, studio_owner, instructor, admin. Promote roles only from trusted server-side admin workflows; never trust user-editable metadata.

## Launch checklist
- Connect Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Implement email OTP/OAuth auth and profile bootstrap trigger.
- Implement secure booking/cancellation RPCs and waitlist promotion.
- Build studio portal, class/session CRUD and admin verification.
- Configure Stripe products/prices, Checkout, webhook signature verification and subscription lifecycle.
- Add location search/maps, notifications, legal pages, privacy, terms, cancellation/refund policy.
- Add tests, monitoring, backups and production security review.

## Commercial note
Plan prices and class credits in the demo are placeholders. Confirm studio payout terms, VAT treatment, payment fees, cancellation windows and UAE legal requirements before launch.
