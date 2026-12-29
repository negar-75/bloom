# Bloom — Become, at your own pace

Bloom is a private, botanical personal-growth companion. It helps people turn meaningful intentions into realistic actions, notice what gets in the way, adapt their plans and return without guilt.

Bloom is not built around streaks, pressure or maximizing time in the app. A good outcome is a person becoming more able to follow through in their own life.

## Product experience

The main application has four connected spaces:

- **Today** — one useful next step, the user's selected schedule, minimum commitments and an optional mood check-in. If nothing is scheduled, Today says so rather than inventing a task.
- **My Garden** — intentions with a personal reason, desired outcome, concrete action, minimum version, schedule, cue, obstacles and a progress marker. Intentions can be edited, paused, resumed or archived.
- **Reflect** — optional morning, evening and weekly prompts. Reflections are structured, private records, not mandatory journaling.
- **My Growth** — recorded actions, milestones, reflections, pauses, returns and plan adjustments. Insights are derived from activity records; there is no single overall growth score.

### Psychology-informed behavior

- Autonomy: users choose the intention, schedule and adjustments.
- Competence: ambitious goals are translated into concrete actions and a small minimum version.
- Implementation intentions: users can define when, where or after what cue to act.
- COM-B informed recovery: the Come Back flow asks what made a plan difficult and suggests a corresponding adjustment.
- Self-compassion: no broken-streak punishment, guilt language or missed-session catch-up.
- Evidence-based reflection: personal patterns are only shown when supported by recorded actions and reflections.

## Product routes

- `/` — working Phase 1 application.
- `/prototype` — preserved visual design exploration for the Living Garden / Botanical Journal direction. It uses demo state and is not the persistent product experience.

## Development

Requirements: Node.js 22.12+.

```bash
npm install
cp .env.example .env
npm run dev
```

Validation commands:

```bash
npm run lint
npm test
npm run build
npm audit
```

## Persistence and account privacy

Bloom is local-first. The current payload is stored under `bloom-data-v2`; older `bloom-data-v1` data is normalized on read so existing goals, progress, activity and check-ins can be preserved.

Optional account sync uses Supabase Auth and `public.bloom_user_data`:

- `user_id uuid primary key references auth.users(id)`
- `payload jsonb`
- `updated_at timestamptz`

Row-level security must remain enabled with authenticated, owner-only SELECT/INSERT/UPDATE/DELETE policies. The browser uses only the Supabase publishable/anon key; never put a service-role key in the client.

On first connection, an unbound local garden can seed the account's row. A local owner marker prevents a different account on the same browser from inheriting that local garden. Sign-out flushes cloud data before clearing the local copy. Users can export a JSON backup in Settings.

Environment variables:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

## Current platform scope

The repository is a React/Vite responsive web application. There is no SwiftUI target, Xcode project or native iOS package in this repository yet. A native iOS client remains a separate future implementation decision; it should reuse the same user-owned Supabase data contract rather than replacing the working web app.

## Design direction

Premium botanical editorial: warm ivory, forest green, sage, sand, muted lavender and terracotta; Cormorant Garamond headlines paired with Manrope interface text; restrained movement; no emoji decoration; accessible keyboard focus and reduced-motion handling.

Bloom is an independent React implementation, not a source export of the original MagicPath design.
