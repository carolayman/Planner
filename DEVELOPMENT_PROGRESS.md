# Development progress

## Phase 1 — Foundation (starter)
- Next.js App Router + TypeScript + Tailwind project structure.
- Seeded the approved 12 categories and initial task titles.
- IndexedDB persistence for categories and tasks.
- First dashboard with global progress, category navigation, task creation, completion toggle, and search.
- Initial Supabase SQL schema and RLS policies.

## Phase 2 — Local task management (implemented in source; build not verified)
- Added separate To do / Completed views within a category.
- Added important-priority toggle and important-only filter.
- Added task editing for title, notes, and deadline.
- Added task deletion with confirmation; deleting a parent also deletes its descendants.
- Added nested subtask creation and expand/collapse display.
- Kept all changes in IndexedDB, so the current local-first task operations work without a network connection after the app has loaded.

## Remaining phases / known gaps
- Supabase authentication UI and actual cloud reads/writes.
- Durable offline mutation queue, conflict handling, and cloud synchronization.
- Category create/edit/reorder/delete safeguards.
- Drag-and-drop ordering, global search, completed history, language switch/RTL.
- PWA service worker, installability validation, app icons.
- Automated tests, production build verification, and real iPhone Safari verification.

## Verification status
- Source code updated for Phase 2.
- Dependency installation could not complete in this environment, so `npm run build` and lint have not been run. Do not treat the app as production-verified yet.
- Supabase connectivity, cloud sync, PWA installation, and physical iPhone behavior have not been tested.


## Phase 3 — Accounts and initial cloud sync (source implemented; external setup required)
- Supabase email/password sign-up and sign-in UI.
- Auth session tracking and sign-out.
- User-scoped cloud reads/writes with RLS.
- Timestamp-based local/cloud merge and reconnect sync attempt.
- Local task deletion tombstones for eventual cloud deletion.
- Updated schema enforces same-user category and parent references.

### Verification / remaining
- Not connected to a real Supabase project; requires Carol to create/connect project and run SQL.
- Build/lint not yet verified because dependencies are not installed in this workspace.
- Conflict resolution is basic and needs hardening; category CRUD and full retry queue remain.

## Redesign (December 2026)
- New light-first design, night theme, original illustrations, bottom navigation, Settings with Account.
- Storage schema, Supabase schema and seed data unchanged. Build, type check and lint pass.
