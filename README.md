<p align="center">
  <img src="./frontend/public/images/mirro-readme-banner.png" alt="Mirro — Realtime Collaborative Whiteboard with AI Facilitator" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%20%2B%20tldraw-1F4D3A?style=for-the-badge" alt="Frontend" />
  <img src="https://img.shields.io/badge/Backend-Express%205%20%2B%20PostgreSQL-222222?style=for-the-badge" alt="Backend" />
  <img src="https://img.shields.io/badge/Realtime-Yjs%20%2B%20WebSocket%20%2B%20Redis-B5563A?style=for-the-badge" alt="Realtime" />
  <img src="https://img.shields.io/badge/AI%20Worker-BullMQ%20%2B%20Gemini-1F4D3A?style=for-the-badge" alt="AI Worker" />
</p>

<p align="center">
  <strong>Mirro is an AI-powered online whiteboard where teams think, draw, and plan together in real time.</strong><br/>
  Simple to use, fast, secure, and works smoothly on desktop, tablet, and phone.
</p>

---

## What You Can Do With Mirro

- **Draw & Brainstorm Together Live** — Add sticky notes, shapes, text, arrows, drawings, frames, and images on an infinite canvas. See teammates' cursors and edits instantly.
- **Work Safely With Team Roles** — Four clear roles (**Owner**, **Editor**, **Commenter**, **Viewer**) enforced on the server, database, WebSocket, and AI jobs.
- **Never Lose Your Work** — Edits save automatically to PostgreSQL (with auto-snapshots every 50 edits). You can also edit offline and restore older versions anytime.
- **Chat Right Inside Every Board** — Live team chat with quoted replies, `@mentions`, role labels, and instant notifications.
- **Use Built-In AI Help** — Let AI group messy sticky notes into neat frames, generate editable diagrams from plain English, or summarize an entire board into action items.
- **Guided First-Time Tour** — Friendly step-by-step tours show new users how every page and whiteboard tool works (and can be replayed anytime from Help & Support).

---

## Current Status

| Part | What's Inside | Status |
| :--- | :--- | :--- |
| **Landing & Legal Pages** | Home page, features, footer subscribe form, Terms/Privacy/Cookies | **Done** |
| **Login & Accounts** | Register, 6-digit email OTP, Login with CAPTCHA, Forgot Password, JWT security | **Done** |
| **Dashboard & Sidebar** | Live stats (Workspaces, Boards, Members, AI runs), Notifications, Recently Opened, clean `Inter` font | **Done** |
| **Workspaces & Boards** | Create/edit/delete workspaces & boards, search, filters, grid/list view, templates, pagination | **Done** |
| **Team & Permissions (RBAC)** | 4 roles, Manage Members modal, hashed email invites, rate limiting (`429`), ownership transfer | **Done & Tested** |
| **Whiteboard Editor** | `tldraw` canvas, 6 core object types, colors/styles, lock/unlock all, undo/redo, shortcuts | **Done & Tested** |
| **Live Collaboration** | Yjs real-time sync, live cursors, Redis Pub/Sub across multiple servers, per-user Undo/Redo | **Done & Tested** |
| **Persistence & Offline** | PostgreSQL `BYTEA` snapshots, 50-update compaction, version history/restore, `y-indexeddb` offline mode | **Done & Tested** |
| **Chat & Notifications** | Persistent board chat, replies, `@mentions`, live notification feed + unread badges | **Done & Tested** |
| **AI Facilitator** | Separate `ai-worker/` with BullMQ + Redis + Gemini (`gemini-3.5-flash-lite`) for Clustering, Diagrams & Summaries | **Done & Tested** |
| **Interactive User Tours** | Welcome modal + pointed tours on all 10 app pages (34 steps total, saved in PostgreSQL per user) | **Done & Tested** |
| **Mobile Responsive** | Responsive grids, slide-over mobile panel on whiteboard, no sideways scroll | **Done** |
| **Next Up** | PNG / SVG / PDF export, automated E2E tests, cloud deployment | **Planned** |

---

## How It Works (Simple Architecture)

```mermaid
flowchart LR
    User["Browser\n(React + tldraw + Yjs)"]
    API["Backend API\n(Express + Roles)"]
    RT["Realtime Server\n(WebSocket :1234)"]
    AI["AI Worker\n(BullMQ + Gemini)"]
    Redis[("Redis\n(Live Sync + Job Queue)")]
    DB[("PostgreSQL\n(Saved Data)")]

    User -->|Login, Boards, Chat, Tours| API
    User <-->|Live Canvas & Cursors| RT
    API <--> DB
    RT <--> DB
    RT <--> Redis
    API -->|Queue AI Task| Redis
    Redis <--> AI
    AI <--> DB
```

- **Frontend (`frontend/`)** — React 19, Vite, Tailwind CSS, `tldraw`, `Yjs`, `y-indexeddb`, `Inter` font.
- **Backend (`backend/`)** — Express 5, TypeScript, Zod validation, JWT auth, rate limiting, Nodemailer SMTP.
- **Realtime (`realtime/`)** — WebSocket server handling live cursors, Yjs syncing, Redis Pub/Sub, and automatic PostgreSQL snapshots.
- **AI Worker (`ai-worker/`)** — Background BullMQ worker that sends board data to **Gemini** (or OpenAI) and saves validated results safely.

---

## Folder Structure

```text
Mirro/
├── frontend/      # React website & whiteboard editor (port 5173)
├── backend/       # Main REST API & PostgreSQL setup (port 5000)
├── realtime/      # Live WebSocket collaboration server (port 1234)
├── ai-worker/     # Background AI job worker (BullMQ + Gemini)
└── README.md
```

---

## How to Run Locally (Windows)

### 1. Start Redis (Docker Desktop open)
```powershell
docker run -d --name mirro-redis -p 6379:6379 redis:7-alpine
# Next time you restart your PC: docker start mirro-redis
docker exec mirro-redis redis-cli ping
```
You should see: `PONG`

### 2. Start Backend API (Terminal 1 — port `5000`)
```powershell
cd C:\Users\hp\Desktop\Mirro\backend
npm run dev
```
*(Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `JWT_SECRET`, and `SMTP_*`.)*

### 3. Start Realtime Server (Terminal 2 — port `1234`)
```powershell
cd C:\Users\hp\Desktop\Mirro\realtime
npm run dev
```
*(Use the same `DATABASE_URL` and `JWT_SECRET` as `backend/.env`, plus `REDIS_URL=redis://127.0.0.1:6379`.)*

Check health: open `http://localhost:1234/health` → you should see `"redisConnected": true`.

### 4. Start AI Worker (Terminal 3)
```powershell
cd C:\Users\hp\Desktop\Mirro\ai-worker
npm run dev
```
*(Copy `.env.example` to `.env` and set `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.5-flash-lite`, and your real `LLM_API_KEY`.)*

### 5. Start Frontend (Terminal 4 — port `5173`)
```powershell
cd C:\Users\hp\Desktop\Mirro\frontend
npm run dev
```

Open **`http://localhost:5173`** in Chrome!

---

## Main Pages & Routes

| Page | URL | What It Does |
| :--- | :--- | :--- |
| Landing Page | `/` | Introduces Mirro with previews and email signup |
| Login / Register | `/login`, `/register` | Sign in or create an account with email OTP |
| Forgot Password | `/forgot-password` | Reset password securely via OTP |
| Dashboard | `/dashboard` | Live stats, workspaces, recent boards, notifications, welcome tour |
| Workspaces | `/workspaces/:workspaceId` | Manage workspace details, boards, members, and invites |
| Boards | `/boards` | Create, search, filter, star, move, duplicate, or delete boards |
| Whiteboard Editor | `/boards/:boardId` | Infinite live canvas with drawing tools, AI tab, chat & version history |
| Shared with Me | `/shared` | Workspaces and boards teammates shared with you |
| Starred | `/starred` | Quick access to your favorite boards and workspaces |
| Notifications | `/notifications` | Invites, comments, replies, and `@mentions` |
| Templates | `/templates` | Ready-made starting boards |
| AI Facilitator | `/ai` | Run AI tasks and browse paginated session history |
| Help & Support | `/help` | FAQs, keyboard shortcuts, and **Take a Tour** button |
| Settings | `/settings` | Profile, language, theme, default view, and logout |
| Invite Link | `/invitations/:token` | Accept or decline a workspace invitation |

---

## Security & Quality Highlights

- Passwords hashed with `bcrypt`; sessions secured with **JWT**.
- Invitation tokens are stored as **SHA-256 hashes** only (single-use, 7-day expiry, rate-limited with HTTP `429`).
- All permissions (`Owner`, `Editor`, `Commenter`, `Viewer`) are checked on the **server**, not just hidden in the UI.
- Real-time canvas writes from `Viewer` and `Commenter` are blocked at the **WebSocket server**.
- AI board-changing jobs are restricted to **Owner** and **Editor**; outputs are validated with **Zod** and shown as a preview before applying.
- **No `.env` secrets** are ever committed to GitHub.

---

## Contact

- **Support:** `support@mirro.app`
