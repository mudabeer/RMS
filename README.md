<div align="center">

![RMS — Manage Your Roommates with Ease](./docs/assets/readme-banner.svg)

<p align="center">
  <a href="#everything-you-need-in-one-place"><strong>Features</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#how-it-works"><strong>How It Works</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#tech-stack"><strong>Tech Stack</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#getting-started"><strong>Getting Started</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#documentation"><strong>Documentation</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D22-00685f?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 22" />
  <img src="https://img.shields.io/badge/Express-5-111c2d?style=for-the-badge&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/React-19-008378?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-00685f?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_9-fea619?style=for-the-badge&logo=mongodb&logoColor=111c2d" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ed?style=for-the-badge&logo=docker&logoColor=white" alt="Docker Compose" />
</p>

</div>

---

> **WELCOME TO RMS** — **Manage Your Roommates with Ease.**
> Simplify shared living. Track expenses, organize chores, and manage debts effortlessly in one unified space.

If you've ever had to manually track *"who paid for groceries"* and *"who still owes rent"* in a group chat, **RMS (Roommate Management System)** replaces the guesswork with a clean, structured, shared record.

---

## Everything you need, in one place

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>🧾 Expense Tracking</h3>
      <p>Log shared bills instantly. See who paid what and keep the math transparent for everyone in the house — split evenly across a room or a custom subset of members.</p>
    </td>
    <td width="33%" valign="top">
      <h3>🧹 Chore Management</h3>
      <p>Assign recurring tasks, set reminders, and rotate responsibilities so the home stays clean without the conflict.</p>
    </td>
    <td width="33%" valign="top">
      <h3>💳 Manage Debts</h3>
      <p>Automatically calculate complex balances. Settle up seamlessly with partial payment support, automatic <code>Paid</code> status, and clear records of all past transactions.</p>
    </td>
  </tr>
</table>

### Additional Core Capabilities
- **Email OTP Authentication** — Secure registration, login, logout, and password reset powered by JWT (in-memory access tokens + `httpOnly` refresh cookies) and Gmail API OAuth2.
- **Multi-Room Support** — Create rooms, join via room code with email verification, and manage roles (`creator`, `admin`, `member`).
- **Full-Stack Experience** — Responsive React 19 UI with Landing Page, Auth flow, Dashboard, My Rooms, Room Details, and Profile views.

---

## How It Works

| Step | Action | What Happens |
| :---: | :--- | :--- |
| **1** | **Create a Group** | Invite your roommates to a shared space using a simple room code and email verification. |
| **2** | **Add Expenses & Tasks** | Start logging shared bills or creating chore schedules immediately. |
| **3** | **Stay in Sync** | Everyone sees real-time updates, balances, and clear settlement records. |

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js (`>=22`), [Express 5](https://expressjs.com/), [MongoDB](https://www.mongodb.com/) & [Mongoose 9](https://mongoosejs.com/), [jsonwebtoken](https://www.npmjs.com/package/jsonwebtoken), [bcryptjs](https://www.npmjs.com/package/bcryptjs), [googleapis](https://www.npmjs.com/package/googleapis) (Gmail API), Helmet & Express Rate Limit |
| **Frontend** | [React 19](https://react.dev/), [Vite](https://vitejs.dev/), [Tailwind CSS 4](https://tailwindcss.com/) (Material Design 3 token palette), [React Router v7](https://reactrouter.com/), [Axios](https://axios-http.com/) |
| **Testing & Quality** | [Vitest](https://vitest.dev/), [Supertest](https://github.com/ladjs/supertest), `mongodb-memory-server`, [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), [ESLint](https://eslint.org/) |
| **Containerization** | [Docker](https://www.docker.com/) (`node:24-alpine`) & [Docker Compose](https://docs.docker.com/compose/) (`compose.yaml`) |

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/mudabeer/RMS.git
cd RMS
```

### Option A: Run with Docker Compose

Ensure `backend/.env` exists (copy from `backend/.env.example` and fill in your values — note that `MONGO_URI` must be reachable from inside the container, e.g., MongoDB Atlas or `host.docker.internal`):

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

This builds and starts both services using `node:24-alpine`:
- **Backend API:** `http://localhost:3000`
- **Frontend (Vite):** `http://localhost:5173`

Stop the containers with:

```bash
docker compose down
```

### Option B: Manual Local Setup

#### 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your configuration (see [`backend/.env.example`](./backend/.env.example)):

```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/rms

JWT_ACCESS_SECRET=your_access_token_secret
JWT_ACCESS_LIFETIME=15m
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_REFRESH_LIFETIME=7d

CLIENT_URL=http://localhost:5173
FRONTEND_URL=http://localhost:5173

EMAIL=your_email@gmail.com
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REFRESH_TOKEN=your_google_oauth_refresh_token
```

> [!NOTE]
> The Gmail API refresh token requires an OAuth client with the `gmail.send` scope (you can run `npm run gmail-auth` in `backend/` to assist setup). External OAuth apps left in **Testing** mode issue refresh tokens that expire after 7 days.

Start the backend development server:

```bash
npm run dev
```

#### 2. Frontend setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

This starts the Vite dev server at `http://localhost:5173`, matching `FRONTEND_URL` / `CLIENT_URL` in `backend/.env`.

### Tests & Linting

```bash
# Backend tests & lint
cd backend && npm test && npm run lint

# Frontend tests & lint
cd frontend && npm test && npm run lint
```

---

## Project Structure

```text
RMS/
├── backend/          # Express 5 + Mongoose API, auth, rooms, transactions, chores (+ Dockerfile)
├── frontend/         # React 19 + Vite + Tailwind CSS 4 SPA (+ Dockerfile)
├── docs/             # Developer documentation & README visual assets
├── specs/            # Project mission, tech stack, and roadmap
├── compose.yaml      # Docker Compose setup for backend & frontend services
├── AGENTS.md         # AI & contributor project guide
├── CONTRIBUTING.md   # Contribution guidelines
└── README.md
```

---

## Documentation

- [docs/FEATURES.md](./docs/FEATURES.md) — Feature inventory and completion status
- [docs/BACKEND.md](./docs/BACKEND.md) — Backend architecture, models, and API routes
- [docs/FRONTEND.md](./docs/FRONTEND.md) — Frontend structure, pages, components, and styling
- [docs/UI-UX.md](./docs/UI-UX.md) — Design tokens, typography, and Stitch UI workflow
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Setup, branching, and pull request guidelines

---

## Contributing

Contributions are welcome — whether that's frontend/backend code, UI/UX design, documentation, or bug reports. Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

## License

This project currently has **no license file**. Until one is added, all rights are reserved by the project owner, and no usage or distribution permissions are implied.
