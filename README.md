# Bloom — Personal Growth Garden

A calm, botanical personal-growth app. Bloom turns intentions into a little garden: create goals, log small steps, watch milestones grow, and keep private reflections in one place.

## Features
- Responsive botanical dashboard with goal progress and gentle milestones.
- Goals with categories, custom targets and units; log or undo progress; remove goals.
- Journey timeline and saved mood/journal check-ins.
- Local-first persistence with JSON export backup.
- Optional Supabase email authentication and per-user cloud sync.
- No guilt mechanics, streak pressure, or public social feed.

## Run locally
```bash
npm install
cp .env.example .env
npm run dev
```

## Supabase
Bloom uses `public.bloom_user_data` with `user_id uuid primary key references auth.users(id)`, `payload jsonb`, and `updated_at timestamptz`. Enable RLS and owner-only SELECT/INSERT/UPDATE/DELETE policies using `(select auth.uid()) = user_id`. Never put a service-role key in the browser.

## Build
```bash
npm run lint
npm run build
```

This is an independent React implementation of the documented Bloom prototype, not an export of MagicPath's original source. Native iOS packaging is not included.
