# Setup guide

## 1. Run locally
1. Install Node.js 20.9+ (Node 22 LTS is suitable).
2. Extract the ZIP and open the `we-still-have-time` folder in VS Code.
3. Run `npm install`.
4. Copy `.env.example` to `.env.local`.
5. Run `npm run dev` and open `http://localhost:3000`.

The app seeds the approved categories and tasks into IndexedDB on first launch. It can be explored locally before connecting Supabase.

## 2. Connect Supabase
1. Create a Supabase project.
2. Open SQL Editor and run the complete `supabase/schema.sql` file.
3. In Project Settings → API, copy the Project URL and anon/public key.
4. Put them in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

5. In Authentication → URL Configuration, add your local URL (`http://localhost:3000`) and later your Vercel URL to the allowed redirect URLs.
6. In Authentication settings, choose whether email confirmation is enabled. If enabled, confirm the sign-up email before signing in.
7. Restart the dev server after editing `.env.local`.

Only the anon/public key belongs in browser environment variables. Never use the service-role key in this app.

## 3. Deploy to Vercel
1. Push the project to a private/public GitHub repository.
2. Import the repository in Vercel.
3. Add the two `NEXT_PUBLIC_SUPABASE_*` environment variables in Vercel project settings.
4. Deploy, then add the Vercel domain to Supabase Authentication's allowed redirect URLs.
5. Open the deployed HTTPS URL on iPhone Safari → Share → Add to Home Screen.

## 4. Current verification notes
- `npm run build` and `npm run lint` pass.
- Supabase authentication/cloud sync cannot be verified until connected to a real Supabase project.
- Service-worker caching and IndexedDB persistence are implemented in source but must be tested after HTTPS deployment, including airplane-mode close/reopen tests on a real iPhone.
