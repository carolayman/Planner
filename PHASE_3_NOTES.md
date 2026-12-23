# Phase 3 — Accounts and cloud sync

Implemented in source:
- Supabase email/password sign-up and sign-in UI.
- Auth session tracking and sign-out.
- Per-user category/task reads and writes through the Supabase client.
- Local-first timestamp merge and automatic sync attempt on sign-in / reconnect.
- Local deletion tombstones for tasks, applied when syncing.
- Updated SQL with owner-scoped RLS and same-user parent/category foreign keys.

## Required setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in SQL Editor.
3. Copy Project URL and anon/public key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. In Supabase Authentication, configure email confirmation and redirect URLs for localhost and the eventual Vercel domain.
5. Run `npm install` then `npm run dev`.

## Important limitations
- This phase is not yet production-verified. Cloud connectivity requires your Supabase project and credentials.
- Timestamp merge is a basic first sync strategy, not a full conflict-resolution engine. Concurrent edits to the same record need further hardening.
- Category deletion/management, a durable retry queue with exponential backoff, and real-device PWA tests remain future work.
- No service-role key is used in the browser.
- A fresh install signing into an account with existing cloud categories downloads that account's data instead of uploading a second copy of the starter seed.
- The local database records the account it was synced with and blocks syncing it to a different account, to reduce accidental mixing of task lists.
