# Bloom Phase 1 — Product and technical architecture

## Product boundary

Phase 1 turns Bloom from a goal counter with a botanical skin into a small behavior-support loop:

1. Choose an intention that matters.
2. Translate it into a specific action.
3. Choose a realistic schedule and cue.
4. Define the smallest version that still feels meaningful.
5. Record an action.
6. Notice a barrier and adjust with consent.
7. Reflect optionally.
8. See a history of actions, pauses, returns and adjustments.

This is deliberately smaller than the full product vision. Growth Seasons, external accountability, push notifications, guided journeys and AI-assisted reflections remain out of scope until the core loop is useful and reliable.

## Application structure

| Screen | Purpose | Important actions |
|---|---|---|
| Today | Answer “what matters now?” without overwhelming the user | Log the planned action, choose the minimum version, optional mood check-in, enter Come Back |
| My Garden | Manage longer-term intentions | Create, edit, filter, inspect, pause, resume, archive and record steps |
| Reflect | Make short reflection available without making it mandatory | Morning, evening and weekly prompts; save a mood and optional answers |
| My Growth | Make behavior and adaptation visible over time | Weekly action counts, milestone markers, reflection highlights and evidence-based patterns |

The separate `/prototype` route is kept as a visual experiment. It does not own persistent data and should not be used as evidence that product flows are implemented.

## Domain model

`src/model.ts` defines the persisted domain contract.

### Goal

- Identity and classification: `id`, `title`, `category`, `color`.
- Meaning: `why`, `desiredOutcome`.
- Behavior: `action`, `minimumAction`, `frequency`, `days`, `timeOfDay`, `cue`.
- Barriers: `obstacles`.
- Measurement: `target`, `unit`, `progress`, `milestones`.
- Lifecycle: `status`, `createdAt`, `updatedAt`.

### Activity

An activity record captures a step, minimum step, adjustment, pause, resume or archive event. Events are tied to a goal ID where possible. Growth insights derive from these records, not from assumptions about a user's character or motivation.

### Reflection

A reflection has a kind (`morning`, `evening`, `weekly`), mood, timestamp and optional structured answers. Empty answers are allowed; journaling is not required.

## Backward-compatible data evolution

The previous payload used schema version 1 and simpler goal/check-in/activity objects. `normalizeData` maps old category `Personal` to `Personal life`, supplies defaults for new behavior fields, preserves IDs/progress/text/timestamps and links legacy activity to goals by title when a goal ID was not recorded.

Local storage migration:
- new key: `bloom-data-v2`
- legacy read key: `bloom-data-v1`

Cloud data remains in `public.bloom_user_data.payload` (jsonb). Phase 1 does not need a destructive database migration.

## Privacy and account boundaries

Supabase row-level security is enabled on `public.bloom_user_data`. The table has four authenticated owner-only policies:
- SELECT where `auth.uid() = user_id`
- INSERT with check `auth.uid() = user_id`
- UPDATE where and with check `auth.uid() = user_id`
- DELETE where `auth.uid() = user_id`

The client never uses a service-role key.

First sign-in behavior:
- If a row exists, its payload is the source of truth.
- If no row exists and this browser has unbound local data, the data can seed the new account.
- If local data is marked as belonging to another account, the new account starts from an empty Bloom payload rather than copying the previous account's garden.
- The local owner marker is `bloom-data-owner-v1`.

Sign-out flushes the current payload to the signed-in user's row before signing out, then clears the local copy from the shared browser. If the cloud save cannot be confirmed, Bloom does not silently clear the user's data.

## Come Back behavior mapping

The Come Back flow does not infer a reason. The user chooses the barrier, and Bloom offers an editable suggestion:

| User-selected barrier | Suggested response |
|---|---|
| Too busy | A shorter, flexible action |
| Low energy | Use the minimum commitment |
| Lost motivation | Reconnect with the user's own Why, if provided |
| Too difficult | Reduce the first action to a two-minute version |
| Unexpected event | Remove catch-up pressure and resume flexibly |
| Not now | Keep the door open without forcing action |

The app applies the change only after the user chooses the suggestion. The activity history records an adjustment.

## Schedule semantics

- Daily intentions are visible every day.
- Weekly intentions are visible only on selected weekdays.
- Flexible intentions can appear as optional intentions without an assigned day.
- If there is no scheduled or flexible intention today, Today shows a calm no-plan state; it does not fill the space with a task the user did not choose.

## Data-backed growth language

Patterns are deliberately conservative:
- Recent action counts use only recorded `step` and `minimum` events.
- “Returned after a pause” requires a gap of at least seven days between recorded actions for the same goal.
- “Adjusted” requires an actual adjustment event.
- No personal pattern is shown when there is no supporting activity.
- No single aggregate growth percentage is used as the primary success measure.

## Testing

`src/model.test.ts` covers:
- legacy payload normalization and preservation,
- category migration and progress validation,
- empty payload behavior,
- selected-day scheduling,
- paused/daily behavior,
- barrier-specific Come Back suggestions,
- evidence-based return/adjustment patterns,
- exclusion of non-action events from action counts,
- empty-history behavior,
- local data ownership across accounts.

The CI workflow runs TypeScript checks, unit tests and the production build. Browser QA should also cover the main actions on phone and tablet viewports and should verify no horizontal overflow.

## Platform direction

The current repository is a responsive React/Vite application, not a native iOS application. No SwiftUI/Xcode project or prior native implementation exists in this repository to reconcile. The safest near-term path is to validate the product loop here, keeping the domain model and Supabase user-data contract stable. A dedicated SwiftUI client can later reuse the same concepts and backend contract; it should not be represented as already implemented.
