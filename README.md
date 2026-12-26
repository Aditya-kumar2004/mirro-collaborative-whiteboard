<p align="center">
  <img src="./frontend/public/images/mirro-readme-banner.png" alt="Mirro — Realtime Collaborative Whiteboard with AI Facilitator" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%20%2B%20tldraw-1F4D3A?style=for-the-badge" alt="Frontend Stack" />
  <img src="https://img.shields.io/badge/Backend-Express%205%20%2B%20PostgreSQL-222222?style=for-the-badge" alt="Backend Stack" />
  <img src="https://img.shields.io/badge/Realtime-Yjs%20%2B%20WebSocket%20%2B%20Redis-B5563A?style=for-the-badge" alt="Realtime Stack" />
  <img src="https://img.shields.io/badge/AI%20Worker-BullMQ%20%2B%20Gemini-1F4D3A?style=for-the-badge" alt="AI Worker Stack" />
</p>

<p align="center">
  <strong>An AI-powered, real-time collaborative digital whiteboard SaaS platform.</strong><br/>
  Brainstorm, design diagrams, organize sticky notes, collaborate live across teams with strict RBAC, track version history, and let the AI Facilitator turn ideas into action.
</p>

---

## Overview

**Mirro** solves the limitations of traditional brainstorming and diagramming tools by combining:

- **Real-time CRDT collaboration** (`Yjs` + `y-websocket` + `Redis Pub/Sub`)
- **Strict 4-role RBAC & security hardening** (`Owner`, `Editor`, `Commenter`, `Viewer`) enforced across REST APIs, PostgreSQL, WebSocket servers, and AI jobs
- **Offline-first editing** (`y-indexeddb`) with automatic merge on reconnect
- **Persistent version history** (PostgreSQL `BYTEA` snapshots + crash-safe compaction every 50 updates + Owner-only non-destructive restore)
- **Live team chat & notifications** (WhatsApp-style board chat, replies, `@mentions`, role badges, invitation-accepted alerts)
- **Asynchronous AI Facilitator** (`ai-worker/` with `BullMQ` + `Redis` + real **Gemini / OpenAI** LLM API) for Smart Clustering, Text-to-Diagram generation, and Board Summarization

This repository is built **systematically, phase by phase**. Below is the exact, verified status of what is **completed** and what is **still left to build**.

---

## Progress Snapshot

| Phase | Module | Status |
| :--- | :--- | :--- |
| **Phase 0** | Architecture & Planning | **Done** |
| **Landing & Legal** | Navbar, Hero, Features, AI Facilitator, How It Works, Footer, Terms/Privacy/Cookies | **Done** |
| **Auth & Emails** | Login/Register/OTP/Forgot Password, JWT, bcrypt, SVG Captcha (30s refresh), branded SMTP emails | **Done** |
| **Workspaces, Boards & Sidebar** | Dashboard, Workspaces, Boards, Shared, Starred, Templates, Notifications, Help, Settings | **Done** |
| **RBAC & Security** | 4 roles, Manage Members UI, SHA-256 hashed invites, rate limiting (`429`), atomic ownership transfer | **Done & Verified** |
| **Whiteboard Phase 1–3** | `tldraw` canvas, 6 object types, floating top bar, unified right panel, lock/unlock all, shortcuts | **Done & Verified** |
| **Whiteboard Phase 4** | Yjs `Y.Map('objects')`, `y-websocket`, live cursors, Redis Pub/Sub (2 instances), 10-editor test, per-user Undo/Redo | **Done & Verified** |
| **Phase 5** | PostgreSQL `BYTEA` snapshots, 50-update compaction, version history/restore, `y-indexeddb` offline sync | **Done & Verified** |
| **Chat & Notifications** | Persistent board chat, quoted replies, `@mentions`, role labels, in-app notifications | **Done & Verified** |
| **Phase 6 — AI Facilitator** | `ai-worker/` (`BullMQ` + `Redis` + `gemini-3.5-flash-lite`), Smart Clustering, Text-to-Diagram, Summarize | **Done & Verified** |
| **Phase 7+** | PNG/SVG/PDF export, E2E test suite, Docker Compose & production deployment | **Left to build** |

---

## Completed & Verified Features

### 1. Landing Page & Legal Pages
- [x] **Landing Page (`/`)**: Responsive Navbar with scroll-spy, full-screen Hero with interactive whiteboard preview, Features section, AI Facilitator preview tabs, How It Works, and forest-green Footer with custom panoramic illustration + working PostgreSQL `Stay in the loop` subscribe form.
- [x] **Legal Pages (`/terms`, `/privacy`, `/cookies`)**: Editorial layout with `Key Highlights` card, tab switcher, and sticky contents sidebar.

### 2. Authentication & Branded Emails
- [x] **Backend Auth (`backend/src/routes/auth.ts`)**: Registration with Zod validation, bcrypt password hashing, expiring single-use 6-digit OTP (max **3 attempts**), login with **JWT** + server-side SVG **CAPTCHA** (`0-9, a-z, A-Z`, 30s auto-refresh), and 4-stage forgot/reset password flow.
- [x] **Branded HTML Emails (`backend/src/utils/email.ts`)**: Pooled SMTP transport with inline CID Mirro logo for Subscribe Welcome, Email Verification OTP, Password Reset OTP, Account Active Welcome, and **Workspace Invitation** emails.
- [x] **Security**: Removed unauthenticated `GET /api/subscribe` test endpoint (`404`).

### 3. Workspaces, Boards & RBAC Security Hardening
- [x] **Workspace Management (`backend/src/routes/workspaces.ts`)**: Full CRUD, search, real board/member counts, owner-only edit/delete.
- [x] **Board Management (`backend/src/routes/boards.ts`)**: Create, list/filter/search, rename, move, duplicate, personal star (`board_stars`), delete (owner or creator only).
- [x] **Member Management & Invitations (`backend/src/routes/members.ts`, `ManageMembersPanel.jsx`, `InviteAcceptPage.jsx`)**:
  - Owner-only invites (`POST /api/workspaces/:id/members`), role changes (`PATCH`), and removal (`DELETE`).
  - **SHA-256 hashed invitation tokens at rest** (`token_hash` column; legacy plaintext `token` column migrated and dropped). Raw tokens are never returned in API responses or logs.
  - Single-use, 7-day expiry, invited-email match required (`403` wrong user, `409` reused, `410` expired).
  - **Sliding-window rate limiting** (`backend/src/middleware/rateLimit.ts`) returning HTTP `429` with `Retry-After` on invite creation, lookup, and accept/reject.
  - **Atomic workspace ownership transfer** (`POST /api/workspaces/:id/transfer-ownership`) with `FOR UPDATE` row locks in deterministic order so a workspace always has at least one owner.
  - Branded invite email linking to `/invitations/:token` with Accept / Decline UI.
- [x] **AI Role Guard**: `EditorRightSidebar.jsx` locks AI modification buttons for `commenter` and `viewer`.

### 4. Whiteboard Editor (Phases 1–3)
- [x] **`tldraw` infinite canvas** with warm-white dotted grid and custom forest-green outlined **Select** cursor.
- [x] **All 6 mandatory object types**: `Sticky`, `Rectangle`, `Ellipse`, `Text`, `Connector` (straight/elbow + arrowheads + native anchor binding), and `Frame` (inline rename).
- [x] **Modern UI**: Floating two-island top bar (`Back`, menu, logo, editable title, star, role badge, AI button, live avatars, connection dot, `Share`), left drawing toolbar with 8 sticky quick-drop colors + 11 geo shapes + Titled Idea Card button, bottom zoom/undo/redo bar, and **unified right-side contextual style panel** (`EditorStyleBar.jsx`).
- [x] **Advanced editing**: Single/multi-select, `Group`/`Ungroup`, `Align` (6 directions), `Distribute` (Horiz/Vert), `Layer Order`, `Copy`/`Cut`/`Paste`/`Duplicate`, `Lock` + **`Unlock All (N)`** button, and input-safe keyboard shortcuts (Windows `Ctrl` + Mac `Cmd`).

### 5. Real-Time Collaboration (Phase 4)
- [x] **Realtime Service (`realtime/`)**: Separate Node.js + TypeScript + `ws` + `lib0` + `Yjs` + `ioredis` server with `/health` endpoint.
- [x] **JWT & RBAC WebSocket Auth**: Rejects missing token, invalid JWT, and non-members with **`401`**. Blocks Yjs writes from `viewer` and `commenter` server-side.
- [x] **Bidirectional `tldraw ↔ Y.Map('objects')` Adapter (`frontend/src/lib/yjsTldrawAdapter.js`)**: Loop-free sync via `LOCAL_ORIGIN` + `editor.store.mergeRemoteChanges(...)` (syncs shapes + connector bindings).
- [x] **Live Cursors & Presence (`LiveCursors.jsx`)**: Throttled (~25 Hz) Yjs Awareness cursors with user names, distinct colors, live header avatars, and clean removal on disconnect.
- [x] **Redis Pub/Sub**: Board-isolated channels (`mirro:board:<id>`) verified syncing live across **2 realtime server instances** (`:1234` ↔ `:1239`).
- [x] **Verified Test Suites**:
  - RBAC audit & hardening: **19/19** and **15/15** live HTTP/DB/WS checks passed.
  - Phase 4 real-time audit: **17/17** passed (including **10 simultaneous editors** converging in `466ms` and cross-instance Redis Pub/Sub relay).
  - Per-user `Y.UndoManager` verification: **9/9** passed (isolated undo/redo stacks; remote edits excluded).

### 6. Persistence, Version History & Offline Support (Phase 5)
- [x] **PostgreSQL Binary Persistence (`realtime/src/persistence.ts`)**: `board_sync_state`, `board_snapshots` (`BYTEA`), and `board_updates` (`BYTEA`, monotonic `seq`).
- [x] **Auto-Compaction Every 50 Updates**: Crash-safe binary Yjs snapshot compaction guarded by in-process lock + PostgreSQL `pg_try_advisory_xact_lock`.
- [x] **Offline Editing (`y-indexeddb`)**: Edits persist locally while offline and merge automatically into the shared Yjs room upon reconnection.
- [x] **Version History & Non-Destructive Restore (`backend/src/routes/versions.ts`, `VersionHistoryPanel.jsx`)**: All members can view history; only **Owners** can restore (creates a new version and broadcasts live via Redis Pub/Sub). Includes a custom Mirro restore confirmation card.
- [x] **Load Benchmark**: `100` objects → `3.03ms`, `500` → `5.5ms`, `1,000` → `9.64ms`, `2,000` → **`19.36ms`** (`208 KB` snapshot).

### 7. Live Board Chat & Persistent Notifications
- [x] **Persistent Notifications (`backend/src/routes/notifications.ts`, `NotificationsPage.jsx`)**: Tracks invitation-accepted alerts, `@mentions`, and comment replies with unread badge counts and mark-read actions.
- [x] **WhatsApp-Style Board Chat (`backend/src/routes/comments.ts`, `EditorRightSidebar.jsx`)**: Live polling (`2.5s`), object anchoring, quoted replies, `@mentions`, delete own/owner messages, and role labels in brackets (e.g., `Owner`, `Editor`, `Commenter`). Verified **6/6** live tests (`viewer` `403`, `commenter` `201`).

### 8. AI Facilitator (Phase 6)
- [x] **Separate Worker Service (`ai-worker/`)**: Node.js + TypeScript + **`BullMQ`** + **Redis** (`mirro-ai-jobs`) + **PostgreSQL** (`ai_jobs`) + **Zod** + real **Gemini (`gemini-3.5-flash-lite`)** / OpenAI-compatible REST integration (no fake/hardcoded responses).
- [x] **Smart Clustering**: Clusters sticky notes (supports both direct note text and floating Text tool overlays) into labeled native `tldraw` frames with preview before applying.
- [x] **Text-to-Diagram**: Generates real editable `geo`/`note`/`text` shapes and edge-connected `arrow` connectors placed cleanly in open canvas space (auto-zooms to selection).
- [x] **Board Summarization**: Extracts **Overview**, **Main Topics**, **Important Ideas**, **Decisions**, **Action Items**, **Potential Risks**, and **Suggested Next Steps** with **Copy Summary**.
- [x] **Backend RBAC & Queue Controls (`backend/src/routes/ai.ts`)**: `owner`/`editor` only (`403` for `commenter`, `viewer`, `outsider`), duplicate active job prevention (`409`), cancellation, retry/backoff, and Yjs/`tldraw` undoable apply. Verified **15/15** RBAC tests + live Gemini E2E tests.
- [x] **Frontend Surfaces**: Full AI tab in `EditorRightSidebar.jsx` and dedicated `/ai` (`AiFacilitatorPage.jsx`) with live polling and real session history.

---

## What Is Left To Build

- **PNG / SVG / PDF Export**: High-resolution board exports from the canvas toolbar.
- **Automated E2E & Load Suite**: Playwright browser tests, Supertest, and CI pipeline.
- **Deployment**: Production Docker Compose / hosting for Frontend, Backend, Realtime, AI Worker, PostgreSQL, and Redis.

---

## Architecture

```mermaid
flowchart LR
    Client["Frontend\n(React + tldraw + Yjs + y-indexeddb)"]
    API["Backend API\n(Express 5 + RBAC + Rate Limit)"]
    RT1["Realtime Server 1\n(ws :1234)"]
    RT2["Realtime Server 2\n(ws :1235+)"]
    Worker["AI Worker\n(BullMQ + Gemini/OpenAI)"]
    Redis[("Redis\n(Pub/Sub + BullMQ)")]
    PG[("PostgreSQL\n(Snapshots, AI Jobs, Chat, Auth)")]

    Client -->|HTTPS / JWT| API
    Client <-->|WSS / Yjs Sync| RT1
    Client <-->|WSS / Yjs Sync| RT2
    API <--> PG
    RT1 <-->|Pub/Sub| Redis
    RT2 <-->|Pub/Sub| Redis
    RT1 <--> PG
    API -->|Enqueue Job| Redis
    Redis <--> Worker
    Worker <--> PG
```

---

## Running Locally (Windows)

### 1. Start Redis (Docker Desktop)
```powershell
docker run -d --name mirro-redis -p 6379:6379 redis:7-alpine
# Later restarts: docker start mirro-redis
docker exec mirro-redis redis-cli ping   # expects PONG
```

### 2. Start Backend API (Terminal 1 — port `5000`)
```powershell
cd C:\Users\hp\Desktop\Mirro\backend
npm run dev
```
*(Copy `.env.example` → `.env` and fill `DATABASE_URL`, `JWT_SECRET`, and `SMTP_*`.)*

### 3. Start Realtime Server (Terminal 2 — port `1234`)
```powershell
cd C:\Users\hp\Desktop\Mirro\realtime
npm run dev
```
*(Use the exact same `DATABASE_URL` and `JWT_SECRET` as `backend/.env`, plus `REDIS_URL=redis://127.0.0.1:6379`.)*

Health check: `http://localhost:1234/health` → `"redisConnected": true`.

### 4. Start AI Worker (Terminal 3)
```powershell
cd C:\Users\hp\Desktop\Mirro\ai-worker
npm run dev
```
*(Copy `.env.example` → `.env` and set `LLM_PROVIDER=gemini`, `LLM_MODEL=gemini-3.5-flash-lite`, and your `LLM_API_KEY`.)*

### 5. Start Frontend (Terminal 4 — port `5173`)
```powershell
cd C:\Users\hp\Desktop\Mirro\frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Implemented Routes

| Route | Description |
| :--- | :--- |
| `/` | Landing Page |
| `/login` | Login (JWT + SVG Captcha) |
| `/register` | Register (Email OTP verification) |
| `/verify-otp` | 6-Digit OTP Verification |
| `/forgot-password` | Forgot Password (4 stages) |
| `/dashboard` | Workspaces & Boards Dashboard |
| `/workspaces/:workspaceId` | Workspace Details, Boards & Manage Members |
| `/invitations/:token` | Accept / Decline Workspace Invitation |
| `/boards` | Board Management (search, filter, grid/list, templates) |
| `/boards/:boardId` | Real-Time Collaborative Whiteboard Editor (AI, Chat, History) |
| `/shared` | Shared With Me |
| `/starred` | Starred Boards |
| `/notifications` | Notifications Center |
| `/templates` | Board Templates Gallery |
| `/ai` | AI Facilitator Studio & Session History |
| `/settings` | Account & Notification Settings |
| `/help` | Help & Support |
| `/terms` / `/privacy` / `/cookies` | Legal Pages |

---

## Brand & Design System

| Token | Value |
| :--- | :--- |
| Warm White | `#FAF8F4` |
| Forest Green | `#1F4D3A` |
| Charcoal | `#222222` |
| Terracotta | `#B5563A` |
| Soft Sage | `#DCE9D9` |
| Light Grey | `#E8E6E0` |
| Heading Font | **Fraunces** |
| Body Font | **Source Sans 3** |

---

## Contact

- **Support:** `support@mirro.app`
