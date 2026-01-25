# Project Overview: manshya

This file is a practical map of the codebase so you can navigate and edit safely.
It focuses on the monorepo layout, core services, key data flows, and the main functions.

## Monorepo layout

- apps/api-voting
  - Bun + Elysia HTTP API for voting actions and vote counts.
- apps/web
  - Next.js app (App Router) for UI, auth, admin dashboard, and DB access.
- packages/shared
  - Shared Zod schemas, types, and constants for auth and voting.
- turbo.json
  - Turbo tasks for dev/build/start/typecheck.

## Data model (Postgres)

Schema lives at `apps/api-voting/src/db/schema.sql`. Core tables:

- address_areas: lookup table for geographic areas; toggled active or inactive.
- users: core user record; email and phone are optional and unique when present.
- sessions: one active session per user; stores token hash + expiry.
- polls: poll metadata; vote_type is single_choice or points_allocation.
- poll_options: options for each poll.
- votes: one row per user per poll (unique constraint).
- vote_single_choice: for single choice votes (one option per vote).
- vote_point_allocations: for point allocation votes (many options per vote).
- audit_logs: admin activity feed.

Important constraints:
- polls points_total must be set for points_allocation, null for single_choice.
- votes table enforces one vote per user per poll.

## Shared package: `packages/shared`

Entry: `packages/shared/src/index.ts`.

- Constants (`packages/shared/src/constants.ts`)
  - SESSION_COOKIE_NAME, SESSION_DURATION_DAYS, TOKEN_BYTES
  - MIN_PASSWORD_LENGTH, NATIONAL_ID_LENGTH, MIN_NAME_LENGTH, MAX_NAME_LENGTH
- National ID helpers (`packages/shared/src/national-id.ts`)
  - deriveBirthDate(nationalId): parses a 14 digit Egyptian national id into a Date or null.
  - isValidNationalIdFormat(nationalId): regex check for basic format.
- Auth schemas (`packages/shared/src/schemas.ts`)
  - registerStep1Schema, registerStep2Schema, registerStep3Schema
  - registerSchema (full object), loginSchema
- Voting schemas (`packages/shared/src/vote-schemas.ts`)
  - voteTypeSchema: union of vote types.
  - singleChoiceVoteSchema: pollId + optionId.
  - pointAllocationVoteSchema: pollId + allocations[] with points.
  - submitVoteSchema: discriminated union over voteType.
  - voteResponseSchema, voteCountsResponseSchema, userVoteResponseSchema

## Voting API (apps/api-voting)

Entry and app wiring
- `apps/api-voting/src/index.ts`
  - Reads PORT (default 3001) and starts the Elysia app.
- `apps/api-voting/src/app.ts`
  - Adds CORS, centralized error handling, /health endpoint.
  - Attaches vote routes under /api.

Auth middleware
- `apps/api-voting/src/middleware/auth.ts`
  - authPlugin reads `session_token` cookie, hashes it, and looks up sessions + user.
  - Adds `user` to request context or null when not authenticated.

Rate limiting
- `apps/api-voting/src/middleware/ratelimit.ts`
  - RateLimiter.checkGlobalLimit(): global per second.
  - RateLimiter.checkUserLimit(userId): per minute per user.
  - RateLimiter.checkUserPollLimit(userId, pollId): per minute per poll per user.
  - All limits are enforced via Redis; if Redis is down, it fails open.

Vote endpoints
- `apps/api-voting/src/routes/votes.ts`
  - POST /api/votes
    - Requires auth, validates body with submitVoteSchema.
    - Applies rate limits.
    - Calls voteService.submitVote(userId, input).
  - GET /api/votes/:pollId/counts
    - Applies global rate limit, returns counts + totalVotes.
  - GET /api/votes/:pollId/my-vote
    - Requires auth, returns current user vote (if any).

Vote service
- `apps/api-voting/src/services/vote.service.ts`
  - submitVote(userId, input)
    - Transaction flow:
      1) Lock poll row and verify it is open and vote_type matches input.
      2) Validate option ids and points allocation rules.
      3) Delete any existing vote for the user (keeps single vote per poll).
      4) Insert new vote + detail rows (single choice or point allocations).
      5) After commit, update Redis counts and return updated counts.
  - getVoteCounts(pollId)
    - Tries Redis cache; on miss, aggregates from DB and populates Redis.
  - getUserVote(pollId, userId)
    - Reads vote + detail rows for that user and poll.

Redis service
- `apps/api-voting/src/services/redis.service.ts`
  - Circuit breaker around Redis (OPEN, HALF_OPEN, CLOSED).
  - safeCall wraps all Redis operations to avoid hard failures.
  - Vote count helpers: increment/decrement/set/get counts by pollId+optionId.
  - Rate limiting with INCR + EXPIRE pipeline.

DB client and migrations
- `apps/api-voting/src/db/client.ts`
  - Uses Bun SQL client; expects DB_URL env var (default points to local).
- `apps/api-voting/src/db/migrate.ts`
  - Simple migration runner with advisory locks.

## Web app (apps/web)

Next config
- `apps/web/next.config.ts` uses repo root for turbopack.

Route protection
- `apps/web/proxy.ts`
  - Contains route protection logic based on session cookie.
  - Note: Next middleware normally lives in `middleware.ts`. If this file is not wired, the logic may be unused.

Auth and sessions
- `apps/web/lib/auth.ts`
  - generateToken(): crypto random token for session.
  - hashToken(token): sha256 of session token.
  - hashNationalId(nationalId): sha256 with pepper env var.
  - getSession(): reads session_token cookie, fetches user from sessions/users.
  - createSession(userId): upserts session and sets cookie.
  - clearSession(): removes session and cookie.

DB access helpers
- `apps/web/lib/db.ts`
  - postgres.js client with a global cache in dev.
- `apps/web/lib/db/tx.ts`
  - withTx(fn): runs a function in a transaction across different client APIs.
- `apps/web/lib/db/pg-errors.ts`
  - mapPgErrorToArabic(): maps PG error codes to user friendly messages.

DB queries
- `apps/web/lib/db/users.ts`
  - getAllUsers(), getUserById(), updateUserRole(), updateUserProfile().
  - createUser(), findUserByIdentifier(), findUserByLoginIdentifier().
- `apps/web/lib/db/polls.ts`
  - insertPoll(), insertPollOptions(), insertAudit().
  - getAllPolls(), getPollWithStats(), closePoll().
- `apps/web/lib/db/stats.ts`
  - getDashboardStats(): cached summary metrics.
  - getActiveAreasStats(): top areas by users.
  - getRecentActivity(): uses audit logs.
- `apps/web/lib/db/address.ts`
  - getActiveAddressAreas(), getAddressAreas(), toggleAreaActive().

Server actions
- `apps/web/actions/*.ts`
  - createPollAction(): creates poll + options and audit log (legacy version).
  - closePollAction(): closes a poll, revalidates dashboard paths.
  - toggleAreaStatusAction(): toggles address area active flag.
  - createAddressAreaAction(): adds a new area.
  - updateUserRoleAction(): change user role.
  - updateProfileAction(): edit user profile fields.
- `apps/web/lib/db/create-polls.ts`
  - Another createPollAction() with more validation and a transaction wrapper.
  - There are two versions of create poll logic; confirm which one is used.

API routes (Next)
- `apps/web/app/(public)/api/auth/register/route.ts`
  - Validates input, derives birth date, checks duplicates, hashes password, creates user, creates session.
  - First registered user becomes admin.
- `apps/web/app/(public)/api/auth/login/route.ts`
  - Supports login by email, phone, or national id; verifies password; creates session.
- `apps/web/app/(public)/api/auth/logout/route.ts`
  - Clears session and redirects home.
- `apps/web/app/(public)/api/address-areas/route.ts`
  - Returns active areas for registration dropdown.
- `apps/web/app/reset-database/route.ts`
  - Dev only endpoint to reset schema and run migrations.
  - Path points to `../../apps/apis/src/migrations` which looks mismatched.

Voting UI
- `apps/web/app/(public)/vote/page.tsx`
  - Lists open and closed polls.
- `apps/web/app/(public)/vote/[id]/page.tsx`
  - Fetches poll details and renders client voting UI.
- `apps/web/app/(public)/vote/[id]/client.tsx`
  - Fetches user vote, manages form state and results.
- `apps/web/components/voting/PollVoteForm.tsx`
  - Handles single choice and point allocation votes.
  - Calls `submitVote()` in `apps/web/lib/api/voting.ts`.
- `apps/web/components/voting/PollResults.tsx`
  - Renders vote counts and percentages.
- `apps/web/components/voting/PollCard.tsx`
  - Displays poll summary card used in listing.

Dashboard (admin)
- `apps/web/app/(dashboard)/dashboard/layout.tsx`
  - Requires session, wraps layout with sidebar and theme provider.
- `apps/web/app/(dashboard)/dashboard/page.tsx`
  - Loads stats, areas, recent activity; shows admin tools.

Web to API bridge
- `apps/web/lib/api/voting.ts`
  - submitVote(input): POST to voting API, uses cookies (credentials: include).
  - getVoteCounts(pollId): GET counts.
  - getMyVote(pollId): GET current user vote.

## Key user flows

Registration
1) Client multi step form (`RegisterForm`) gathers data and POSTs to /api/auth/register.
2) Server validates, derives birth date from national id, checks duplicates, hashes password.
3) Creates user and session cookie, redirects to /vote.

Login
1) Client form POSTs to /api/auth/login with identifier + password.
2) Server finds user by email or phone or national id hash, verifies password.
3) Creates session cookie, redirects to /vote.

Voting
1) Vote page loads polls from DB (web app).
2) Poll page renders a client component that calls voting API endpoints.
3) Voting API validates input, enforces rate limits, writes to DB, updates Redis.
4) Updated counts are returned to UI and rendered in results.

Admin
1) Admin dashboard shows aggregate stats and recent activity.
2) Admin can create polls, close polls, and manage address areas and users.
3) Audit logs record key admin actions.

## Environment variables to know

API service
- PORT: API port (default 3001).
- CORS_ORIGIN: allowed origin for browser requests.
- REDIS_URL / REDIS_DISABLED: cache and rate limiting.
- DB_URL: database connection for api-voting.

Web app
- DATABASE_URL: database connection for Next app.
- NEXT_PUBLIC_VOTING_API_URL: base URL for api-voting.
- NATIONAL_ID_PEPPER: hash salt for national id.

## Quick orientation tips

- For voting logic and validation, start with `apps/api-voting/src/services/vote.service.ts`.
- For auth and session behavior, start with `apps/web/lib/auth.ts` and the auth API routes.
- For poll creation and admin tasks, start with `apps/web/lib/db/polls.ts` and the actions in `apps/web/actions`.
- For data constraints, use `apps/api-voting/src/db/schema.sql` as the source of truth.

---

If you want a deeper dive into any area (auth, voting flow, dashboard), tell me and I can expand a section.
