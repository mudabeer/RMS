# Plan — Core Feature UI

## Overview
Build the complete frontend UI for room management, room joining with VCO verification, member role/removal controls, expense creation and filtering, and debt settlement so users can manage shared living finances end-to-end from the browser.

## Tasks
1. [ ] Build a room creation dialog/page wired to `POST /room` and triggerable from `MyRoomsPage.jsx` and `DashboardPage.jsx`.
2. [ ] Implement search, sort, and pagination controls on `frontend/src/pages/MyRoomsPage/MyRoomsPage.jsx` backed by `GET /room`.
3. [ ] Update `frontend/src/pages/RoomDetailsPage/RoomDetailsPage.jsx` with tabbed/sectioned navigation for the members list and expenses tab (`GET /room/:roomId`).
4. [ ] Add a room settings modal in `RoomDetailsPage.jsx` enabling the room creator to rename (`PATCH /room/:roomId`) or delete (`DELETE /room/:roomId`) the room.
5. [ ] Build the "Join Room" flow (enter room code → creator generates VCO via `POST /room/gen-vco` → joiner submits code + VCO via `PATCH /room/join-room`), accessible from `MyRoomsPage.jsx` / `RoomDetailsPage.jsx`.
6. [ ] Add a role change dropdown (`admin` / `member`) for room creators in `RoomDetailsPage.jsx` wired to `PATCH /room/:roomId/member/:memberId`.
7. [ ] Add a "Remove Member" action with confirmation for authorized room creators/admins in `RoomDetailsPage.jsx` wired to `DELETE /room/:roomId/member/:memberId`, surfacing backend debt-block errors cleanly.
8. [ ] Build an "Add Expense" form/modal for `RoomDetailsPage.jsx` with title, amount, category, and split type wired to `POST /transaction/:roomId`.
9. [ ] Add roommate multi-select checkboxes to the "Add Expense" form when `splitType` is `custom`.
10. [ ] Build the expense list in `RoomDetailsPage.jsx` with search and category, payer, and amount filters wired to `GET /transaction/:roomId`.
11. [ ] Build a single expense detail view (modal or nested route under `/rooms/:roomId` in `frontend/src/App.jsx`) wired to `GET /transaction/:roomId/:transactionId`, with edit/delete actions for the payer.
12. [ ] Build a "Settle Up" modal showing outstanding dues and payment amount input wired to `PATCH /transaction/:roomId/:transactionId/payment/:memberId`.
13. [ ] Display `Paid` / `Partial` / `Pending` status tags on each member's split row in expense details and settlement views.
14. [ ] Add a per-member debt summary section on the `RoomDetailsPage.jsx` overview aggregating what each member owes or is owed.

