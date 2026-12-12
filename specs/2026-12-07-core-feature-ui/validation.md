# Validation — Core Feature UI

## Merge Criteria
- Every Phase 4 UI flow (rooms, joining, member management, expenses, and debt settlement) is manually verified end-to-end against the running backend and MongoDB instance.
- Existing backend and frontend test suites pass without regressions.
- Frontend production build (`npm run build`) and linters pass with zero errors.
- Mobile responsiveness (<768px) and 44×44px minimum touch targets are preserved across all new modals, forms, and lists.

## Feature Verification Checklist
- [ ] **Create Room:** Creating a room from `MyRoomsPage` / `DashboardPage` persists in MongoDB and appears in the room list.
- [ ] **Room List Controls:** Search, sort, and pagination update the displayed rooms accurately on `MyRoomsPage`.
- [ ] **Room Details & Settings:** `RoomDetailsPage` displays members and expenses; creator can rename and delete the room, while non-creators do not see/cannot trigger creator-only actions.
- [ ] **Join Room + VCO:** Creator generates a VCO for a room; a second user joins the room using the room code and VCO and immediately sees the room.
- [ ] **Member Management:** Creator can change a member's role (`admin` / `member`); removing a member with no outstanding debts succeeds, and removing a member with active debts displays the backend error message.
- [ ] **Add Expense (Equal & Custom):** Creating an equal-split expense and a custom-split expense (selecting specific roommates via checkboxes) computes splits accurately and updates the expense list.
- [ ] **Expense Filters & Detail View:** Searching and filtering expenses by category, payer, and amount returns expected results; opening a single expense shows full split details.
- [ ] **Debt Settlement & Summary:** Creditor can record a partial or full payment via the "Settle Up" modal; member rows update between `Pending`, `Partial`, and `Paid`, and the per-member debt summary reflects the updated balances.

## Smoke Test
- [ ] Backend starts without errors (`npm start` / `node app.js` in `backend/`)
- [ ] Frontend builds and loads (`npm run dev` and `npm run build` in `frontend/`)
- [ ] Existing backend and frontend tests pass (`npm test`)
- [ ] No new console errors or uncaught warnings in browser DevTools

