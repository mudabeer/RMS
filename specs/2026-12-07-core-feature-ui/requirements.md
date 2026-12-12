# Requirements — Core Feature UI

## Source
- Phase: 4 — Core Feature UI from [specs/roadmap.md](../../specs/roadmap.md)
- Branch: `feat/2026-12-07-core-feature-ui`
- Date: 2026-12-07

## Scope

### In Scope
All items in Phase 4 of [specs/roadmap.md](../../specs/roadmap.md):
- **Room management UI**: Room creation dialog/page, room list page (`MyRoomsPage.jsx`) with search, sort, and pagination, room detail page (`RoomDetailsPage.jsx`) with members list and expenses tab, and room settings modal (rename and delete for room creator).
- **Room joining UI**: "Join Room" flow — enter room code, creator generates/shares VCO (`POST /room/gen-vco`), and joiner submits room code + VCO (`PATCH /room/join-room`).
- **Member management UI**: Role change dropdown (`admin` / `member`) for creators (`PATCH /room/:roomId/member/:memberId`) and "Remove Member" action for creators/admins (`DELETE /room/:roomId/member/:memberId`).
- **Expense management UI**: "Add Expense" form (title, amount, category, split type) with roommate multi-select checkboxes for `custom` split type, expense list with search and category/payer/amount filters, and single expense detail view.
- **Debt & settlement UI**: "Settle Up" modal (enter payment amount, view outstanding dues), `Paid` / `Partial` / `Pending` status tags on each member's row, and per-member debt summary on the room overview.

### Out of Scope
- Chore management, shared shopping lists, house rules, real-time notifications, PWA support, and i18n (deferred to Phase 7+).
- New backend feature development beyond wiring to existing room, member, transaction, and settlement endpoints.

## Decisions
- **Plan structure:** Single flat checklist without sub-section grouping.
- **Validation bar:** Manual verification of every Phase 4 UI flow plus existing automated test suites and production build passing.
- **Stack discipline:** Use existing React 19, Vite, Tailwind CSS 4 (`@theme` tokens in `frontend/src/index.css`), React Router v7, and shared Axios `api` instance (`frontend/src/api/`). No new UI frameworks or state-management libraries.

## Context
- **Audience (`specs/mission.md`):** South-Asian / Indian shared-flat residents, PG residents, and college flatmates who are mobile-first and price-sensitive.
- **Design principles (`specs/mission.md` & `AGENTS.md`):** Minimal overhead (fewer taps than sending a text), mobile-accessible (<768px with 44×44px minimum touch targets), and Material Design 3 / Stitch token styling.
- **Backend parity (`specs/tech-stack.md` & `backend/routes/`):** Backend routes for rooms (`/room`), members (`/room/:roomId/member/:memberId`), transactions (`/transaction/:roomId`), and debt settlement (`/transaction/:roomId/:transactionId/payment/:memberId`) are already implemented; this phase delivers full frontend parity.

