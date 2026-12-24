# We Still Have Time ♡

A pink, scrapbook-soft personal planner. Next.js App Router, TypeScript, Tailwind CSS, IndexedDB, optional Supabase sync, installable PWA.

## Run

Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # only needed for accounts; delete the placeholder lines to stay local-only
npm run dev                  # http://localhost:3000
```

Offline support and installation work in the production build only: `npm run build && npm start`.
Accounts and deployment are covered in `SETUP_GUIDE.md`.

## Where things are

- `components/` screens: Home, CategoryView, Lists, Settings, task item and sheets
- `hooks/usePlanner.ts` task operations, seeding, auth session and sync triggers
- `lib/theme.ts` colour and illustration per category, plus hidden categories
- `app/globals.css` all colours (light and night) at the top
- `public/art/` illustrations; `scripts/render-art.py` regenerates them
- `lib/db.ts`, `lib/cloud-sync.ts`, `supabase/schema.sql` storage and sync

## Good to know

- Planner: day, week (Saturday to Friday) and month, repeating tasks, Top 3, habits, mood and notes.
- Repeats, Top 3, habits, mood and notes are stored on the device only. They are not synced; Settings → Backup includes them.
- Signing in for the first time on a device, when the account already has data, replaces that device's list with the account's.
- A task deleted on one device can come back if another device still holds a copy and syncs it.
- Categories can't be created, renamed or deleted in the interface.
- Not yet tested against a real Supabase project or on a physical iPhone.
