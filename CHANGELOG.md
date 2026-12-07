# Changelog

All notable changes to this project are documented in this file, grouped by date.

## 2026-12-02
- Restyle `README.md` to match the landing page theme and add the `docs/assets/readme-banner.svg` hero banner.

## 2026-11-28
- Fix `newPassword` variable naming and error messages in the reset password API call.
- Format `User` model code for consistency and readability.

## 2026-11-27
- Migrate email sending from Nodemailer to the Gmail API using OAuth2.
- Configure Vercel SPA routing.
- Set refresh cookie `SameSite` to `None` in production for cross-site support.
- Move `nodemon` from the `start` script to a dedicated `dev` script in `package.json`.

## 2026-11-26
- Implement Phase 0 critical bug fixes, Phase 1 auth and session hardening, Phase 2 backend integrity, and Phase 3 frontend foundation.
- Complete Phase 5 code health fixes and Phase 6 testing and CI pipeline.
- Improve frontend page load UX (`PageLoader`), session restore, and font loading.
- Add Phase 4 Core Feature UI specification and update project specifications and documentation.
- Fix email configuration environment variables, SMTP configuration, and `.env` path in `.gitignore`.

## 2026-11-24
- Add chore management functionality with CRUD operations.
- Implement authentication context, API integration, and protected/guest route guards.

## 2026-10-22
- Implement the login page form.

## 2026-09-11
- Implement the dashboard layout.

## 2026-09-05
- Implement the login page and separate `AuthPage` from `RegistrationPage`.
- Add initial `README.md`, `CONTRIBUTING.md`, and `docs/` files (`BACKEND.md`, `FEATURES.md`, `FRONTEND.md`, `UI-UX.md`).

## 2026-09-04
- Implement the registration page and send-OTP email verification page.

## 2026-07-16
- Reorganize backend files into the `backend/` directory.
- Fix bugs and standardize API responses to `{ success, data, msg }`.

## 2026-06-20
- Add transaction and debt tracking functionality.

## 2026-06-17
- Initial commit: implement Room APIs, Room Member APIs, User/Auth APIs, and access/refresh token authentication.

