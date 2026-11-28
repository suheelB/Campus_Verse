# CampusVerse — Implementation Progress

## Milestone 0 — Requirements and architecture
**Status:** Existing documentation set present; not re-audited for implementation completeness in this milestone.

## Milestone 1 — Runnable foundation
**Status:** Baseline projects and Compose configuration exist. Frontend production build is verified. Backend Docker build is being re-run after Milestone 3 changes. PostgreSQL startup/migration verification is pending.

## Milestone 2 — Authentication and profiles
**Status:** Authentication, JWT, student profile, and college association code exists. This milestone has not been re-tested end to end during the Milestone 3 work. Local accounts use BCrypt and a signed bearer token; logout originally removed the token client-side only and now revokes it server-side (Milestone 7).

## Milestone 3 — Clubs and memberships
**Status:** Completed and verified.

### Implemented in this work
- Added Flyway V4 migration with club creator foreign key and indexes.
- Added college-scoped club directory API with search, category filter, pagination (maximum 50/page), detail, and category list.
- Added student club requests, creator request history, and college administrator review endpoints.
- Added persisted membership applications, reapplication after rejection/leave, leaving, student membership list, officer request queue, active member list, and club-role assignment.
- Added backend checks for active account, college scope, college-admin role assignments, club officer permission, self-approval prohibition, and duplicate membership uniqueness.
- Added directory, club detail/join, my-clubs/dashboard, and club management UI with loading, empty, error, and action feedback states.
- Added and verified unit tests in `ClubServiceTest` covering college isolation, duplicate application prevention, self-approval prevention, unauthorized role assignment restriction, and member leave lifecycle.
- Added and verified frontend unit tests in `clubsApi.test.ts` covering directory queries, application submission, approval/rejection decisions, and leaving a club.

### Verification
- `npm --prefix frontend run build`: passed cleanly (`tsc -b && vite build`).
- `npm --prefix frontend test`: 14/14 unit tests passed (3 files).
- `mvn test`: 36 run, 0 failures, 1 opt-in skip, BUILD SUCCESS.
- PostgreSQL/Flyway runtime migration: verified V1-V7 applied; `flyway_schema_history` shows success.
- Docker containers: `campusverse-backend`, `campusverse-frontend`, and `campusverse-postgres` verified operational.
- Playwright E2E: 1/1 MVP journey passed (31.4s).

### Known limitations and remaining work
- College administrators must be provisioned through a trusted administrative process into `platform_role_assignments`; public registration cannot grant privileged roles.
- Membership capacity limits are not currently enforced, and club privacy modes beyond public clubs are not surfaced in this MVP UI.
- Sensitive club and membership decisions are permission-checked and persisted, but audit logging table is scheduled for Milestone 7.

## P1: Collaboration — completed

### 1. Volunteer Opportunity Board — completed
- **Database migration**: `V8__volunteer_opportunities_20261119_221958.sql` creates `volunteer_opportunities` (college and optional club scope, role, skills as JSONB, slots, hours, schedule, status, creator) and `volunteer_applications` (unique volunteer per opportunity, status, message, decision note/audit fields).
- **Backend**: `com.campusverse.volunteer` with entities, repositories, DTOs, `VolunteerService`, and `VolunteerController`.
  - `GET /volunteer/capabilities` returns the caller's manageable clubs.
  - `GET /volunteer/opportunities` lists open college-scoped opportunities with application counts and the caller's application status.
  - `POST /volunteer/opportunities` is restricted to college administrators (college-wide) or the owning club's officers.
  - `POST /volunteer/opportunities/{id}/apply`, `DELETE .../apply`, `POST .../close`.
  - `GET /volunteer/opportunities/{id}/applications` and `POST .../applications/{applicationId}/approve|reject` are manager-only.
  - `GET /volunteer/applications/me` lists the caller's applications.
  - Slot capacity is enforced at both application and approval time; applicants are notified of decisions and hosts of new applications; every write is audited.
- **Frontend**: `VolunteerPage.tsx` with summary cards, manager-only posting form, opportunity cards, inline application form, withdraw, host application review/approval, and "my applications" tracker. Route `/volunteer`, header and dashboard links.

### 2. Task Management — completed
- **Database migration**: `V9__task_management_20261119_222348.sql` creates `tasks` (college and optional club scope, assignee, status, priority, due/completed timestamps, creator).
- **Backend**: `com.campusverse.task` with entity, repository, DTOs, `TaskService`, and `TaskController`.
  - `GET /tasks` returns the caller's assigned tasks by default; college administrators see all college tasks and club officers see their club board.
  - `GET /tasks/capabilities`, `GET /tasks/assignable-users` (club members, or all active college users for administrators).
  - `POST /tasks`, `PUT /tasks/{id}`, `POST /tasks/{id}/status`, `POST /tasks/{id}/assign`, `DELETE /tasks/{id}`.
  - Assignees can move their own tasks through `TODO → IN_PROGRESS → COMPLETED`; officers and administrators can edit, reassign, and delete. Completion timestamps and assignment notifications are automatic; writes are audited.
- **Frontend**: `TasksPage.tsx` with summary counters, "Assigned to me" and "Team board" scopes, status filters, manager-only create form with assignee picker, inline status changes, lazy assign control, and delete. Route `/tasks`, header and dashboard links.

### 3. Cross-club event and project collaboration — completed
- **Database migration**: `V10__club_collaboration_20261122_120000.sql` creates `club_collaborations` (college, resource type `EVENT` or `TASK`, resource id, host club, partner club, status, message, inviter/responder audit fields) with a unique index per resource/partner, distinct-club constraint, and college/partner/host indexes.
- **Backend**: `com.campusverse.collaboration` with entity, repository, DTOs, `ClubCollaborationService`, `CollaborationAccessService`, and `CollaborationController`.
  - `POST /collaboration/invitations` lets a host-club officer or college administrator invite another active club in the same college to an event they host or a club project; self-invites and duplicate open invitations are rejected.
  - `GET /collaboration/invitations` lists invitations and accepted partnerships for clubs the caller manages; `POST /collaboration/invitations/{id}/respond` accepts or declines (partner officers only); `DELETE /collaboration/invitations/{id}` revokes (host officers only).
  - `GET /collaboration/partners` and `GET /collaboration/invitable-clubs` power the resource-level collaboration panel; access is limited to host managers, accepted partner officers, and college administrators.
  - Accepted partners gain shared management access to the resource: event organizers can coordinate the co-hosted event, and partner officers see shared projects on their task board. Partner officers may only assign their own club members.
  - Invitations, decisions, and revocations notify the other side's club managers and write audit entries (`COLLABORATION_INVITE`, `COLLABORATION_ACCEPT`, `COLLABORATION_DECLINE`, `COLLABORATION_REVOKE`).
- **Frontend**: invite/partner/revoke panel on `EventDetailPage.tsx` and `TasksPage.tsx`, plus `CollaborationsPage.tsx` at `/collaborations` with pending invitations, accept/decline actions, and active partnerships. Header and student dashboard links added.

### 4. Discussions and real-time messaging — completed
- **Database migration**: `V11__p1_community_features_20261127_120000.sql` creates `discussion_threads` and `discussion_messages` with club, author, and recency indexes.
- **Backend**: `com.campusverse.discussions` with entities, repositories, DTOs, `DiscussionService`, an in-memory SSE fan-out (`DiscussionStreamService`), and `DiscussionController`.
  - `GET/POST /discussions/clubs/{clubId}/threads` lists and creates club threads; `GET/POST /discussions/threads/{threadId}/messages` lists and posts durable messages.
  - `DELETE /discussions/threads/{threadId}` and `DELETE .../messages/{messageId}` let authors or club managers remove content.
  - `GET /discussions/clubs/{clubId}/stream` is an authenticated SSE stream that emits `ready` and new-message events. Messages remain in PostgreSQL; SSE only fans out notifications.
  - Access requires an active membership in the club or a college-administrator role; every thread/message is college-scoped.
- **Frontend**: `DiscussionsPage.tsx` at `/discussions` with a club picker, thread list, message composer, delete controls, connection status, and an authenticated `fetch`-streaming client (`discussionStream.ts`) because `EventSource` cannot send the bearer token. Header and dashboard links added.

### 5. Polls and shared calendar — completed
- **Database migration**: the same V11 migration creates `club_polls`, `club_poll_options`, and `club_poll_votes` with one vote per member per poll and cascade rules.
- **Backend polls**: `com.campusverse.polls` with `PollService` and `PollController`.
  - `GET/POST /polls/clubs/{clubId}` lists and creates club polls; `POST /polls/{pollId}/vote` records or changes a single-choice vote while the poll is open; `POST /polls/{pollId}/close` closes it.
  - Club officers and college administrators create/close polls; active club members vote. Results include option counts and the caller's selection.
- **Backend calendar**: `GET /events/calendar?from=&to=` merges published events from the caller's active clubs and events they registered for; college administrators see all college events in the range. `CalendarPage.tsx` at `/calendar` renders the merged agenda with date navigation and event links.
- **Frontend polls**: `PollsPage.tsx` at `/polls` with club picker, open/closed states, vote totals, one-click voting, and manager create/close controls.

### 6. Event feedback — completed
- **Database migration**: V11 creates `event_feedback` with one review per user per event and cascade rules.
- **Backend**: `EventFeedbackService` and `EventFeedbackController` expose `GET/POST /events/{eventId}/feedback`.
  - Feedback is accepted only after the event has ended and only from users who registered or attended; ratings and comments are validated and the summary aggregates count, average rating, and recent comments.
  - Organizers, club officers, and college administrators can read the summary; attendees see the form and their own review on the event detail page.
- **Frontend**: `EventFeedbackSection.tsx` embedded in `EventDetailPage.tsx`, with rating input, comment, submitted state, and an aggregate summary for managers.

### 7. Club analytics — completed
- **Backend**: `ClubAnalyticsService` and `GET /clubs/{clubId}/analytics` aggregate active members, pending applications, events and registrations, attendance rate, task completion, volunteer participation, discussion activity, and poll votes, plus recent events. Access is limited to club managers and college administrators.
- **Frontend**: `ClubAnalyticsPage.tsx` at `/clubs/:id/analytics` with summary cards, attendance/task/volunteer/community metrics, and a recent-events table. Linked from club management.

### Shared collaboration access
- `com.campusverse.collaboration.service.CollaborationAccessService` centralises active-user/college checks, college-administrator lookup, club-officer permission checks, managed-club discovery, and assignable-user lookup. `CollaborationCapabilitiesDto` powers the permission-aware UI.
- `ClubCollaborationService.canManage(...)` is the single authorisation path for shared event/task access; `TaskService` and `EventService` delegate to it so host officers, accepted partner officers, and college administrators share the same rules.

### P1 verification
- Backend `mvn -B test`: 63 tests run, 0 failures, 1 opt-in skip (`EventRegistrationConcurrencyTest`). New tests: `TaskServiceTest`, `VolunteerServiceTest`, `ClubCollaborationServiceTest`, `EventServiceTest`, `DiscussionServiceTest`, `PollServiceTest`, `EventFeedbackServiceTest`, and `ClubAnalyticsServiceTest`.
- Frontend `npm run lint`: 0 errors, 1 pre-existing fast-refresh warning in `AuthContext.tsx`.
- Frontend `npm test`: 41/41 tests passed across 8 files, including the community API client tests and SSE frame-parsing regression tests.
- Frontend `npm run build`: `tsc -b && vite build` passed; entry chunk 303.74 kB, with feature routes code-split.
- Docker backend/frontend images rebuilt and containers recreated. Flyway applied V11 (`now at version v11`), Hibernate `ddl-auto=validate` passed, and `GET /api/v1/health` returned `UP`.
- Live API smoke test through the frontend nginx proxy as a college administrator: created and posted to a discussion thread, received SSE `ready` and live `message` frames, created/voted/closed a poll, read club analytics, fetched 8 calendar events, and read an event feedback summary (`200`). Temporary thread and poll rows were deleted afterwards.
- Playwright MVP journey: 1/1 passed in 22.5s (24.1s suite) against the final rebuilt Compose stack at `http://localhost:5173`.
- Final visual review in Chromium at 1440px, 1280px, and 390px: new pages have consistent page padding, the discussion live badge is compact on mobile, and the mobile calendar explains its horizontal week scroll. The review also found and fixed a real SSE bug: the server's plain-text `ready` frame was discarded by the JSON-only client parser, leaving the badge on "Connecting…" until the first message. The backend now sends JSON and the client tolerates plain-text frames.

### P1 status and known limitations
- All P1 scope items are implemented: volunteer board, task management, cross-club collaboration, discussions/real-time messaging, polls and shared calendar, event feedback, and club analytics.
- The SSE hub is in-memory and per backend instance. Durable messages are always reloaded from PostgreSQL, but a multi-instance deployment would need a shared pub/sub layer (for example Redis) for cross-instance live delivery.
- Polls are single-choice and identified; anonymous voting and multi-select polls are not included. Discussion attachments and message editing are not included.

## P2: Club Operations & Student Recognition — completed

### 1. Contribution Passport — completed
- **Backend**: `com.campusverse.passport` exposes `GET /passport/me`, returning only the signed-in account's verified record. The projection combines attendance check-ins, completed assigned tasks, approved volunteer placements (including committed hours), active club memberships, and leadership roles derived from club-role management permissions.
- **Verification model**: the passport is read-only and requires an active user in the signed-in college. Pending volunteer applications, open tasks, and event registrations without attendance are deliberately excluded, so students cannot self-report contributions.
- **Frontend**: `PassportPage.tsx` at `/passport` shows the college/identity header, six impact counters, a newest-first contribution timeline linked back to the source feature, the active club and leadership record, and an explanation of how verification works. Entry points were added to the Community navigation and student dashboard.
- **Database**: no new table was needed for this slice; the passport is generated from authoritative P1 records.

### 2. Verified certificates — completed
- **Database**: `certificates` stores a unique certificate number, club/college scope, recipient, issuer, issue date, and revocation audit fields.
- **Backend**: club managers issue certificates to active club members; college administrators can issue college-wide certificates. `POST /certificates/{id}/revoke` records the actor, timestamp, and reason. Recipients read only their own certificates through `GET /certificates/me`.
- **Frontend**: `/certificates` shows the student’s certificates, a manager club picker, recipient selection from active members, issuance, and revocation.

### 3. Club Memory Vault — completed
- **Database**: `club_memories` stores a title, story, optional media URL, and event date per club.
- **Backend**: active members can read their club’s vault; club managers and administrators can add or remove entries.
- **Frontend**: `/memory-vault` provides a club picker, media cards, date labels, and manager add/remove controls.

### 4. Leadership handover — completed
- **Database**: `leadership_handovers` stores outgoing/incoming officers, responsibilities, notes, due date, and `DRAFT → IN_PROGRESS → COMPLETED` state.
- **Backend**: manager-only list/create/update endpoints validate that participants are active club members and stamp `completed_at` when a plan is completed.
- **Frontend**: `/handover` shows handover cards and lets managers create plans and advance their status.

### 5. Venue booking — completed
- **Database**: `venues` and `venue_bookings` with time-window and status constraints plus venue/club/college indexes.
- **Backend**: administrators maintain venues; club managers request bookings; administrators approve/reject; approved overlaps are rejected with `409`. Requesters and managers can cancel pending or approved bookings.
- **Frontend**: `/venues` includes the campus catalog, request form, booking list, and administrator decisions.

### 6. Equipment inventory and booking — completed
- **Database**: `equipment_items` and `equipment_bookings` with positive quantity constraints and overlap/status indexes.
- **Backend**: club managers manage club-owned inventory; administrators manage college-wide inventory. Booking approval rechecks overlap-aware quantity availability and returns `409` when stock is insufficient.
- **Frontend**: `/equipment` includes inventory cards, add-item and booking forms, quantity display, and owner/admin decisions.

### 7. Budget requests and expenses — completed
- **Database**: `budget_requests` and `expenses` with positive-amount constraints and college/club indexes.
- **Backend**: club managers request budgets, administrators approve/reject, and managers record expenses only against approved budgets. Expenses cannot exceed the approved amount; remaining balance is computed from expense records.
- **Frontend**: `/budgets` shows approval state, spend progress, decision notes, and expandable expense tracking with recording forms.

### 8. Sponsor management — completed
- **Database**: `sponsors` stores sponsor identity, contact context, tier, committed amount, pipeline status, and notes.
- **Backend**: manager-only CRUD endpoints enforce club scope; college administrators retain access through the shared manager check.
- **Frontend**: `/sponsors` supports the sponsor pipeline with create, edit, amount/status tracking, and removal.

### 9. Mentorship — completed
- **Database**: `mentorship_offers` and `mentorship_requests` with one open offer per mentor, capacity constraints, request uniqueness, and status constraints.
- **Backend**: active users publish offers and request other mentors; self-requests, duplicate requests, closed offers, and full mentors are rejected. Mentors accept/decline; mentees can cancel pending requests.
- **Frontend**: `/mentorship` shows open mentor offers, request forms, offer close/reopen controls, and incoming/outgoing request queues with decisions.

### P2 verification
- Backend `mvn -B test`: **73 tests passed**, 0 failures, 1 opt-in skip. New `P2OperationsAccessTest` covers manager/admin boundaries for certificates, memories, handovers, venues, equipment, budgets, sponsors, and mentorship. `ContributionPassportServiceTest` covers verified-only aggregation.
- Frontend `npm test`: **41/41 tests passed** across 8 files.
- Frontend `npm run lint`: 0 errors, 5 fast-refresh advisory warnings (one pre-existing in `AuthContext.tsx`, four from shared operations helpers).
- Frontend `npm run build`: passed; all eight P2 pages are code-split into their own chunks.
- Flyway applied **V12** to the development PostgreSQL database; Hibernate `ddl-auto=validate` passed and `/health` returned `UP`.
- Live smoke test with existing demo student/officer/administrator accounts exercised every P2 list, create, decision, expense, certificate revocation, and mentorship flow. Guardrails returned `403` for cross-role access, `409` for venue/equipment conflicts, and `400` for over-budget and self-mentorship attempts. All temporary smoke rows were deleted.

### P2 status and known limitations
- All P2 scope items are implemented: Contribution Passport, verified certificates, Club Memory Vault, leadership handover, venue booking, equipment inventory/booking, budgets/expenses, sponsor management, and mentorship.
- Certificates have a unique number and revocation state but no public verification page or PDF export yet; verification is authenticated.
- Memory Vault media is linked rather than uploaded, and venue/equipment bookings are single-occurrence (no recurring schedules).
- Budgets are displayed in USD in the UI and do not yet include a college-configured currency or payment integration.
- Sponsors are manager-only; there is no public sponsor wall. Mentorship uses the platform’s existing notifications/discussions rather than an in-page chat.

## P1: Administration and officer tools — completed

### Implemented in this work
- Added the administrator-only `/admin` route with summary tiles, shared club/event approval queues, and a college-scoped audit trail with action/entity filters and pagination. Non-administrators are redirected to `/dashboard`; the backend continues to enforce every privileged endpoint.
- Extracted the approval queues into shared `ClubApprovalQueue`/`EventApprovalQueue` components and shared TanStack Query hooks. Both `/admin` and `/clubs/manage` render the same implementation and use the same cache keys.
- Paginated event proposals at 10 per page. The queue badge and administrator summary both read `totalElements`, and the queue shows the visible range plus Previous/Next controls, so proposals beyond the first page remain reachable.
- Added a debounced club search to the administrator officer-tools picker on `/clubs/manage`. Administrators can search the full club directory (the directory endpoint caps each page at 50) and open any active club's membership tools.
- Added `MembershipDto.canManageMembers`, derived from the role's `MANAGE_MEMBERS` permission. The officer-tools UI uses that capability instead of matching the role display name, so custom roles such as President still receive officer tools.
- Prevented invalid self-decisions in the UI: an administrator's own pending membership row explains that another administrator must decide it, rather than offering Approve/Reject actions that the backend rejects.
- Replaced the browser `window.prompt` rejection flow with an accessible in-app dialog (`role="dialog"`, `aria-modal`, labelled title/description, Escape and backdrop dismissal, optional reason, inline server error).
- Cleared the TanStack Query cache when the signed-in identity changes, preventing a shared device from briefly rendering the previous account's clubs, notifications, or administrator data.
- Code-split the feature page routes with `React.lazy`/`Suspense` (the landing page stays in the entry bundle). The production entry bundle fell from about 558 kB (Vite warning) to 301 kB and all feature pages are emitted as separate chunks.
- Added ArrowUp/ArrowDown/Home/End keyboard navigation and focus return on Escape to the desktop navigation and account menus.
- Added the Playwright MVP journey to GitHub Actions. The `e2e` job builds both Compose images, starts the stack, waits for backend/frontend health, and runs the Docker-based journey with Playwright failure artifacts.

### Verification
- Frontend `npm run lint`: 0 errors, 1 pre-existing fast-refresh warning in `AuthContext.tsx`.
- Frontend `npm test`: 32/32 tests passed across 6 files. New `RejectDialog` tests cover reason trimming/submission, Escape dismissal, and the pending/error state.
- Frontend `npm run build`: `tsc -b && vite build` passed with no chunk-size warning; largest entry chunk 301.04 kB.
- Backend `mvn -B test`: 52 tests run, 0 failures, 0 errors, 1 opt-in skip; `BUILD SUCCESS`. `ClubServiceTest` includes a new capability test using a custom `PRESIDENT` role with `MANAGE_MEMBERS`.
- Playwright MVP journey: 1/1 passed (19.0s) against the final rebuilt Compose stack at `http://localhost:5173`, including the officer capability path and shared approval queues. The GitHub Actions `e2e` job runs the same Docker-based journey.
- Keyboard menu behavior verified in the browser: ArrowDown opens the Clubs menu and focuses its first item; Escape closes it and returns focus to the trigger.

## Milestone 7 — Security, quality, and pilot readiness

### Implemented in this work
- Added Flyway V5 migration (`V5__announcements_notifications.sql`) defining `announcements`, `announcement_receipts`, and `notifications` tables with foreign keys and deduplication indexes.
- Added Announcement domain model supporting priorities (`NORMAL`, `IMPORTANT`, `URGENT`), target audiences (`ALL_COLLEGE`, `CLUB_MEMBERS`, `CLUB_OFFICERS`), statuses (`DRAFT`, `SCHEDULED`, `PUBLISHED`, `EXPIRED`, `ARCHIVED`), and acknowledgement requirements.
- Implemented announcement publication and scheduling with permission boundary checks: club announcements require club officer permission (`MANAGE_MEMBERS`), while college-wide announcements require college administrator privileges.
- Implemented audience-restricted announcement feed and view endpoints enforcing college isolation and club membership checks.
- Implemented read receipts (`read_at`) and member acknowledgement tracking (`acknowledged_at`) with aggregate view/acknowledgement counts for authors and officers.
- Implemented notification dispatch engine triggering in-app notifications to targeted club members with deduplication keys to prevent duplicate alerts.
- Implemented user notifications API: list with pagination, unread badge counter (`GET /notifications/unread-count`), individual mark-as-read, and bulk `markAllAsRead`.
- Built frontend announcements experience (`AnnouncementsPage.tsx`) with priority filter chips, pending acknowledgement filter, compose modal, and inline acknowledgement action.
- Built frontend notifications inbox (`NotificationsPage.tsx`) with unread status indicators and mark-all-read capability.
- Added live unread notification badge and navigation link to application header (`Header.tsx`).
- Surfaced priority announcements and pending acknowledgement actions directly on student dashboard (`DashboardPage.tsx`).
- Added and verified unit tests in `AnnouncementServiceTest` covering officer authorization, audience restrictions, college-wide admin requirement, and member acknowledgement workflow.
- Added and verified frontend tests in `announcementsApi.test.ts` covering feed fetching, creation, acknowledgement, and notification read flows.

### Verification
- `npm --prefix frontend test`: 9/9 unit tests passed with Vitest.
- `npm --prefix frontend run build`: passed cleanly (`tsc -b && vite build`).
- `mvn test`: 9/9 unit tests passed (5 in `ClubServiceTest`, 4 in `AnnouncementServiceTest`).
- Database migration V5 applied to PostgreSQL with all tables and indexes.

### Known limitations and remaining work
- Expired announcement background sweeper can be enhanced with scheduled cron in Milestone 7; query-level expiration filtering is active.
- Email/SMS notification channels are deferred to post-MVP; in-app notification engine is active.

## Milestone 5 — Events and attendance
**Status:** Complete.

### Implemented capabilities
- Database migration `V6__events_attendance.sql` defining `events`, `event_registrations`, and `event_attendance` with status constraints and performance indexes.
- Complete backend event lifecycle:
  - Event proposal creation, updates, publish, admin approval, rejection, and cancellation.
  - College-scoped event discovery with upcoming/past filtering and text search.
  - Deadlines and capacity enforcement with automated waitlist queueing when full.
  - Safe, atomic waitlist promotion on registration cancellation with instant user notification.
  - Organizer check-in desk (by user ID or email lookup) with idempotent attendance tracking and `ATTENDED` registration status updates.
  - Turnout report endpoint calculating capacity, registered count, waitlisted count, attended count, and attendance turnout percentage.
- Frontend event system:
  - `EventsPage.tsx` with search, club filtering, upcoming/past toggle, registration indicators, and Host Event modal for authorized officers.
  - `EventDetailPage.tsx` with full details, capacity meter, self-serve register/cancel actions, and organizer control center.
  - `EventCheckInModal.tsx` for real-time attendee roster search, 1-click check-in, and manual email check-in.
  - Top navigation bar and student dashboard integration with event quick links.
- Verified test suites:
  - Backend `EventServiceTest.java`: 8/8 tests passing (17/17 total backend tests passing).
  - Frontend `eventsApi.test.ts`: 5/5 tests passing (14/14 total frontend tests passing).
  - TypeScript compilation and Vite production build verified cleanly.

## Milestone 6 — Complete MVP integration
**Status:** Completed and verified.

### Implemented in this work
- Fixed club creation returning `500`: `clubs.social_links` and `club_roles.permissions` are PostgreSQL `jsonb`, now mapped with `@JdbcTypeCode(SqlTypes.JSON)` in `Club` and `ClubRole`.
- Fixed `scripts/grant-college-admin.mjs` to pass SQL to `psql` over stdin (variables do not interpolate with `-c`) and added a college-administrator provisioning path.
- Added the development origin `http://localhost:5174` to CORS and documented the split between the Docker build (`5173`) and the Vite dev server (`5174`).
- Verified the admin path end to end: a student requests a club (`201`), an administrator approves it (`200`), and the creator receives an active "Club officer" membership with `MANAGE_MEMBERS`.
- Rebuilt the Docker frontend so the administrator approval queue and management screens are present in the production build.
- Added a Playwright MVP journey covering registration, profile completion, club request/approval, membership approval, announcements, event proposal/approval, registration, check-in, turnout reporting, and cross-college isolation checks.

### Verification
- `POST /api/v1/clubs` → `201`; `POST /api/v1/clubs/{id}/approve` → `200`.
- PostgreSQL membership state after approval: `ACTIVE|ACTIVE|Club officer|["MANAGE_MEMBERS"]`.
- Frontend `200` on `http://localhost:5173` and the `/api` proxy.
- Full end-to-end run recorded under Milestone 7.

## Milestone 7 — Security, quality, and pilot readiness
**Status:** Completed and verified.

### Security
- Added migration `V7__audit_and_token_revocation.sql` with `audit_logs` and `revoked_tokens` plus college/actor/entity/action indexes.
- Added the `com.campusverse.audit` package: `AuditLog`, repository, `AuditService`, and the administrator-only, college-scoped `GET /admin/audit-logs` endpoint (filter by `action`, `entityType`, `entityId`; page size capped at 100).
- Instrumented sensitive flows with audit writes: registration, login, logout, club request/approve/reject, membership apply/approve/reject/leave/role assignment, announcement create/publish/expire/acknowledge, event create/update/publish/approve/reject/cancel, and attendance check-in.
- Added `CollegeAdminGuard`, which re-reads `platform_role_assignments` on every call so a stale token cannot preserve removed privilege.
- JWT access tokens now carry a `jti`. `POST /auth/logout` records the `jti` in `revoked_tokens`, and `JwtAuthenticationFilter` rejects revoked tokens on every request. Expired rows are purged hourly.
- `JwtTokenProvider` refuses to start when `JWT_SECRET` is shorter than 32 bytes.
- Added `AuthRateLimiter` + `AuthRateLimitFilter`: login and registration are limited per client address and endpoint (default 10 attempts per 60 seconds) and return `429` with `Retry-After`.
- Added security headers in `SecurityConfig`: frame denial, `nosniff`, `Referrer-Policy: no-referrer`, a restrictive `Permissions-Policy`, and HSTS on HTTPS requests.

### Quality and automation
- Added `@EnableScheduling` and `MaintenanceJobs`: scheduled announcements are published when due, expired announcements become `EXPIRED`, and revoked tokens are purged.
- Added unit tests: `AuditServiceTest`, `TokenRevocationServiceTest`, `AuthRateLimiterTest` (including the filter's `429` response), and `AnnouncementMaintenanceTest`.
- Added a flat ESLint 9 configuration (`frontend/eslint.config.js`) with `typescript-eslint`, `react-hooks`, and `react-refresh`; replaced `any` in mutation handlers with `apiErrorMessage(error: unknown, fallback)`.
- Added `.github/workflows/ci.yml`: backend `mvn -B verify` on Java 21, frontend lint/test/build on Node 20, and Docker image builds.
- Updated the backend Dockerfile to Java 21 and switched the runtime to an unprivileged user.

### Verification
- `mvn test`: 36 tests run, 0 failures, 0 errors, 1 skipped (opt-in concurrency test); `BUILD SUCCESS`.
- `npm run test`: 14/14 tests passed (3 files).
- `npm run lint`: 0 errors, 1 warning (`react-refresh` fast-refresh advisory in `AuthContext.tsx`).
- `npm run build`: `tsc -b && vite build` passed.
- Flyway V1–V7 applied to PostgreSQL; `GET /api/v1/health` returned `200`.
- Runtime probes on 2026-11-18: security headers present; ten invalid logins followed by `429` with `Retry-After: 59`; a token returned `401` after logout with a `revoked_tokens` row; a student received `403` from `/admin/audit-logs` while a college administrator saw only that college's entries and `size=500` was capped to `100`; a past-dated published announcement became `EXPIRED` with an `ANNOUNCEMENT_EXPIRE` audit row.
- After rebuilding the backend image, `GET /api/v1/health` returned `200` and the same header/rate-limit/logout probes passed against the container.
- Playwright MVP journey passed against the hardened backend (1/1, 31.4s): registration, profile, club request and approval, membership approval, announcement acknowledgement, event proposal and approval, registration, check-in, turnout report, and cross-college isolation checks.

### Documentation
- Added `docs/pilot-readiness.md` (deployment hardening, secrets, backup/restore, monitoring, incident response, retention).
- Rewrote `docs/security-and-privacy.md` for the implemented controls.
- Updated `README.md` (Java 21 Docker runtime, rate-limit and maintenance variables, endpoint list, testing commands).
- Updated `docs/test-plan.md` and `docs/milestone-7-checklist.md`.

### Known limitations
- The auth rate limiter is in-memory and per instance; a multi-instance pilot should move counters to Redis.
- Audit writes share the action's transaction so the trail and the action stay consistent. Failed inserts are logged as `Failed to persist audit entry`; in transactional service paths the action then fails, while non-transactional paths such as logout still return normally.
- The Testcontainers concurrency test cannot attach to the local Docker 29 socket; it remains opt-in against a disposable database.

