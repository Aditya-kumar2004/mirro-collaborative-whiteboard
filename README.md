<p align="center">
  <img src="./frontend/public/images/mirro-readme-banner.png" alt="Mirro — Realtime Collaborative Whiteboard with AI Facilitator" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%20%2B%20tldraw-1F4D3A?style=for-the-badge" alt="Frontend Stack" />
  <img src="https://img.shields.io/badge/Backend-Express%205%20%2B%20PostgreSQL-222222?style=for-the-badge" alt="Backend Stack" />
  <img src="https://img.shields.io/badge/Realtime-Yjs%20%2B%20WebSocket%20%2B%20Redis-B5563A?style=for-the-badge" alt="Realtime Stack" />
</p>

<p align="center">
  <strong>An AI-powered, real-time collaborative digital whiteboard SaaS platform.</strong><br/>
  Brainstorm, design diagrams, organize sticky notes, collaborate live across teams with strict RBAC, track version history, and let the AI Facilitator turn ideas into action.
</p>

---

## Overview

**Mirro** solves the limitations of traditional brainstorming and diagramming tools by combining:

- **Real-time CRDT collaboration** (`Yjs` + `y-websocket` + `Redis Pub/Sub`)
- **Strict 4-role RBAC & security hardening** (`Owner`, `Editor`, `Commenter`, `Viewer`) enforced across REST APIs, PostgreSQL, and WebSocket servers
- **Offline-first editing** (`y-indexeddb`) with automatic merge on reconnect *(Phase 5)*
- **Persistent version history** (PostgreSQL `BYTEA` snapshots + crash-safe compaction every 50 updates) *(Phase 5)*
- **Object-anchored comments, replies, `@mentions`, and notifications** *(Phase 7)*
- **Asynchronous AI Facilitator** (`BullMQ` + `Redis` + LLM API) for smart clustering, text-to-diagram generation, and board summarization *(Phase 8)*

This repository is built **systematically, phase by phase**. Below is the exact, verified status of what is **completed** and what is **still left to build**.

---

## Progress Snapshot

| Phase | Module | Status |
| :--- | :--- | :--- |
| **Phase 0** | Architecture & Planning | **Done** |
| **Landing & Legal** | Navbar, Hero, Features, AI Facilitator, How It Works, Footer, Terms/Privacy/Cookies | **Done** |
| **Auth & Emails** | Login/Register/OTP/Forgot Password, JWT, bcrypt, SVG Captcha (30s refresh), branded SMTP emails | **Done** |
| **Workspaces & Boards** | Dashboard, Workspace CRUD, Board CRUD, templates, search/filter/grid/list, star/duplicate/move | **Done** |
| **RBAC & Security** | 4 roles, Manage Members UI, SHA-256 hashed invites, rate limiting (`429`), atomic ownership transfer | **Done & Verified** |
| **Whiteboard Phase 1–3** | `tldraw` canvas, 6 object types, floating top bar, unified right panel, lock/unlock all, shortcuts | **Done & Verified** |
| **Whiteboard Phase 4** | Yjs `Y.Map('objects')`, `y-websocket`, live cursors, Redis Pub/Sub (2 instances), 10-editor test, per-user Undo/Redo | **Done & Verified** |
| **Phase 5** | PostgreSQL `BYTEA` snapshots, 50-update compaction, version history/restore, `y-indexeddb` offline sync | **Next** |
| **Phase 6–7** | Persistent object-anchored comments, replies, `@mentions`, notifications | **Left to build** |
| **Phase 8** | AI Facilitator Worker (`BullMQ` + `Redis` + LLM API) | **Left to build** |
| **Phase 9–10** | Mandatory Eval Hooks (`ENABLE_EVAL_HOOKS=true`), exports, templates, Playwright E2E, deployment | **Left to build** |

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

---

## What Is Left To Build

- **Phase 5 — Persistence & Offline Support**: PostgreSQL `BYTEA` Yjs snapshots, incremental updates, crash-safe compaction every 50 updates, version history & non-destructive restore, `y-indexeddb` offline editing, and 2,000-object load benchmark (< 2s).
- **Phase 6–7 — Comments & Notifications**: Object-anchored comment threads, replies, `@mentions`, and notifications stored in PostgreSQL.
- **Phase 8 — AI Facilitator Worker (`ai-worker/`)**: `BullMQ` + `Redis` + LLM API for Smart Clustering, Text-to-Diagram (validated JSON → live Yjs objects), and Board Summarization with server-side `owner`/`editor` RBAC.
- **Phase 9 — Automated Eval Hooks & E2E Tests**: `ENABLE_EVAL_HOOKS=true` endpoints reading/writing the live Yjs doc, Vitest, Supertest, and Playwright.
- **Phase 10 — Bonus & Deployment**: PNG/SVG/PDF export, templates, Docker Compose, and production deployment (Frontend, Backend, Realtime, AI Worker, PostgreSQL, Redis).

---

## Architecture

```mermaid
flowchart LR
    Client["Frontend\n(React + tldraw + Yjs)"]
    API["Backend API\n(Express 5 + RBAC + Rate Limit)"]
    RT1["Realtime Server 1\n(ws :1234)"]
    RT2["Realtime Server 2\n(ws :1235+)"]
    Worker["AI Worker (Phase 8)\n(BullMQ + LLM)"]
    Redis[("Redis\n(Pub/Sub + Queues)")]
    PG[("PostgreSQL\n(Users, Workspaces, Boards, Invites)")]

    Client -->|HTTPS / JWT| API
    Client <-->|WSS / Yjs Sync| RT1
    Client <-->|WSS / Yjs Sync| RT2
    API <--> PG
    RT1 <-->|Pub/Sub| Redis
    RT2 <-->|Pub/Sub| Redis
    API -.->|Phase 8| Redis
    Redis -.->|Phase 8| Worker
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

### 4. Start Frontend (Terminal 3 — port `5173`)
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
| `/boards/:boardId` | Real-Time Collaborative Whiteboard Editor |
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
