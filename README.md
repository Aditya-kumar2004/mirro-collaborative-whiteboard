<p align="center">
  <img src="./frontend/public/images/mirro-readme-banner.png" alt="Mirro — Realtime Collaborative Whiteboard with AI Facilitator" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%20%2B%20Tailwind%20v4-1F4D3A?style=for-the-badge" alt="Frontend Stack" />
  <img src="https://img.shields.io/badge/State-Redux%20Toolkit%20%2B%20Axios-B5563A?style=for-the-badge" alt="State & HTTP" />
  <img src="https://img.shields.io/badge/Status-In%20Active%20Development-222222?style=for-the-badge" alt="Project Status" />
</p>

<p align="center">
  <strong>An AI-powered, real-time collaborative digital whiteboard SaaS platform.</strong><br/>
  Brainstorm, design diagrams, organize sticky notes, collaborate offline or online, track version history, and let the AI Facilitator turn ideas into action.
</p>

---

## Overview

**Mirro** solves the limitations of traditional brainstorming and diagramming tools by combining:

- **Real-time CRDT collaboration** (`Yjs` + `y-websocket` + `Redis Pub/Sub`)
- **Offline-first editing** (`y-indexeddb`) with automatic merge on reconnect
- **Persistent version history** (PostgreSQL `BYTEA` snapshots + crash-safe compaction every 50 updates)
- **Role-based access control** (`Owner`, `Editor`, `Commenter`, `Viewer`) strictly enforced on the backend
- **Object-anchored comments, replies, `@mentions`, and notifications**
- **Asynchronous AI Facilitator** (`BullMQ` + `Redis` + LLM API) for smart clustering, text-to-diagram generation, and board summarization

This repository is being built **systematically, phase by phase**. Below is the exact, honest status of what is **completed** and what is **still left to build**.

---

## Progress Snapshot

| Phase | Module | Status |
| :--- | :--- | :--- |
| Phase 0 | Architecture & Planning | **Done** |
| Landing Page | Navbar, Hero, Features, AI Facilitator, How It Works, Footer | **Done** |
| Auth UI | Login, Register, Verify OTP, Forgot Password (4 stages) | **Done** |
| Legal Pages | Terms of Service, Privacy Policy, Cookie Policy | **Done** |
| Frontend Core | Vite + React 19 + Tailwind v4, React Router, Axios, Redux Toolkit | **Done** |
| Backend API | Express + TypeScript + PostgreSQL + JWT + bcrypt + OTP email | **Left to build** |
| Dashboard & RBAC | Workspaces, boards, invites, 4 roles enforced server-side | **Left to build** |
| Whiteboard Engine | `tldraw` canvas, 6 mandatory object types, Yjs adapter, `Y.UndoManager` | **Left to build** |
| Realtime & Offline | `y-websocket`, `Y.Map('objects')`, live cursors, Redis Pub/Sub, `y-indexeddb` | **Left to build** |
| Persistence & Versions | `BYTEA` snapshots/updates, 50-update compaction, restore, 2,000-obj benchmark | **Left to build** |
| Comments & Notifications | Object-anchored comments, replies, `@mentions`, notifications | **Left to build** |
| AI Facilitator Worker | BullMQ, Redis, LLM API, clustering, text-to-diagram, summarization | **Left to build** |
| Eval Hooks & Testing | `ENABLE_EVAL_HOOKS=true`, Vitest, Supertest, Playwright | **Left to build** |
| Bonus & Deployment | Exports, templates, 2 realtime instances, AI critique, voice-to-notes, deploy | **Left to build** |

---

## What Is Completed So Far

### Landing Page (`/`)
- [x] **Navbar** — official Mirro logo, dynamic scroll-spy active underline, smooth cross-page section links, `Log In` & `Get Started` buttons, responsive mobile menu.
- [x] **Hero Section** — full-screen hero, Fraunces headline with terracotta underline accent, realistic **URL Shortener** whiteboard preview, floating **AI Facilitator** panel, zoom controls, and bottom highlight strip.
- [x] **Features Section** — interactive 5-item feature list paired with a **Product Roadmap** whiteboard preview and live collaborator cursors.
- [x] **AI Facilitator Section** — interactive preview switching between **Cluster sticky notes**, **Text to diagram**, and **Summarize board**, plus 3-column capability row.
- [x] **How It Works Section** — 3-step visual onboarding cards (`Create a workspace`, `Invite your team`, `Collaborate and let AI help`) and 4-column benefits strip.
- [x] **Footer** — rounded deep forest-green footer (`#0E3724`), white Mirro logo, `Stay in the loop` subscribe form, custom generated panoramic line-art banner, white brush `M` watermark, and legal links.

### Authentication UI
- [x] **Login** (`/login`) — email, password visibility toggle, Remember me, Forgot password link, whiteboard preview, single-screen responsive fit.
- [x] **Registration** (`/register`) — first/last name, email, password strength validation, confirm password, redirects to OTP verification.
- [x] **OTP Verification** (`/verify-otp`) — reusable 6-digit OTP input (auto-focus, backspace, paste support), 30s resend countdown, custom envelope SVG illustration.
- [x] **Forgot Password** (`/forgot-password`) — complete 4-stage flow (`Enter Email` → `Verify OTP` → `Create New Password` with live rules checklist → `Success`), balanced 3-column layout, custom generated Account Recovery illustration.

### Legal Pages
- [x] **Terms of Service** (`/terms`), **Privacy Policy** (`/privacy`), and **Cookie Policy** (`/cookies`) — soft sage editorial header, `Key Highlights` card, underline tab switcher, sticky contents sidebar, and Mirro-specific clauses.

### Frontend Infrastructure
- [x] **Vite + React 19 + Tailwind CSS v4** with custom Mirro theme tokens and Google Fonts (`Fraunces` & `Source Sans 3`).
- [x] **React Router** configured for all implemented routes.
- [x] **Axios client** (`frontend/src/lib/api.js`) with automatic JWT `Authorization: Bearer <token>` interceptor.
- [x] **Redux Toolkit store** (`frontend/src/store/store.js`, `authSlice.js`) wired into `main.jsx`.
- [x] **Clean production build verified** (`npm run build`).

---

## What Is Left To Build

### 1. Backend API Server (`backend/`)
- [ ] Express + TypeScript server setup, Zod request validation, error middleware, `.env.example`.
- [ ] PostgreSQL connection and schema migrations (`users`, `otp_codes`, `refresh_tokens`, `workspaces`, `workspace_members`, `boards`, `board_members`, `board_snapshots`, `board_updates`, `comments`, `comment_replies`, `notifications`, `ai_jobs`).
- [ ] Real authentication endpoints: register, duplicate email check, bcrypt password hashing, single-use expiring email OTP verification, login, JWT + refresh tokens, resend OTP, forgot/reset password.
- [ ] SMTP email service for sending OTP codes.

### 2. Dashboard, Workspaces & RBAC
- [ ] Dashboard UI (My Workspaces, My Boards, Recently Opened, Shared With Me, Create Workspace/Board, Search, Profile, Notifications).
- [ ] Team member invitations and role management.
- [ ] Strict backend-enforced RBAC for all **4 roles**: `Owner`, `Editor`, `Commenter`, `Viewer`.

### 3. Whiteboard Engine
- [ ] Integrate `tldraw` infinite canvas.
- [ ] Implement all **6 mandatory object types**: `Sticky`, `Rectangle`, `Ellipse`, `Text`, `Connector`, `Frame`.
- [ ] Full operations: create, select, move, resize, edit text, delete, connect objects, pan, zoom, undo, redo.
- [ ] Custom bidirectional **tldraw ↔ Yjs adapter** using one canonical object schema and transaction origins.
- [ ] Per-user undo/redo via `Y.UndoManager` with tracked user origins.

### 4. Realtime Synchronization & Offline Support (`realtime/`)
- [ ] `y-websocket` server with `Y.Map('objects')`.
- [ ] Yjs Awareness for live cursors, collaborator names, and distinct cursor colors (never persisted as board data).
- [ ] Support 10+ concurrent editors, disconnect handling, and auto-reconnection.
- [ ] Redis Pub/Sub cross-instance communication (2 realtime server instances).
- [ ] `y-indexeddb` offline editing with automatic merge on reconnect and clear online/offline UI indicator.

### 5. Persistence & Version History
- [ ] Store binary Yjs snapshots and incremental updates in PostgreSQL (`BYTEA`).
- [ ] Crash-safe snapshot compaction after every **50 incremental updates**.
- [ ] Version history UI: view timestamps, select version, restore non-destructively (preserving prior versions).
- [ ] Benchmark test confirming **2,000 board objects load in under 2 seconds**.

### 6. Comments & Notifications
- [ ] Object-anchored comments tied to stable board object IDs (persists when objects move).
- [ ] Threaded comment replies and `@mentions`.
- [ ] Notifications for new mentions, new comments, and comment replies.

### 7. Asynchronous AI Facilitator Worker (`ai-worker/`)
- [ ] BullMQ + Redis job queue with progress tracking and `ai_jobs` metadata in PostgreSQL.
- [ ] **Smart Clustering** — read selected sticky notes, group related themes, create labeled frames, organize notes inside frames.
- [ ] **Text-to-Diagram** — prompt → strictly Zod-validated JSON → real editable shapes and connectors on the live board.
- [ ] **Board Summarization** — main topics, decisions, key ideas, pending tasks, action items, next steps.
- [ ] Apply all AI-generated changes directly to the authoritative live Yjs document (syncs to all connected users and remains undoable).

### 8. Mandatory Automated Evaluation Hooks & Testing (`tests/`)
- [ ] Gated behind `ENABLE_EVAL_HOOKS=true` (disabled by default) with Bearer JWT auth:
  - `POST /api/eval/session`
  - `GET /api/boards/{board_id}/objects`
  - `POST /api/boards/{board_id}/objects`
  - `PATCH /api/boards/{board_id}/objects/{id}`
- [ ] All eval APIs read/write through the **live Yjs document**, enforcing RBAC.
- [ ] Automated test suites with Vitest, Supertest, and Playwright (auth, RBAC, realtime, offline, persistence/compaction, AI jobs, eval hooks).

### 9. Bonus Features & Deployment
- [ ] PNG, SVG, and PDF export.
- [ ] Retrospective and User Journey templates.
- [ ] 60 FPS panning optimization with 2,000 objects.
- [ ] AI Critique System Design & Voice-to-sticky-notes.
- [ ] Docker Compose for local orchestration (`postgres`, `redis`, `backend`, `realtime`, `ai-worker`, `frontend`).
- [ ] Production deployment of frontend, API, realtime, AI worker, PostgreSQL, and Redis.

---

## Target Architecture

```mermaid
flowchart LR
    Client["Frontend\n(React + tldraw + Yjs + y-indexeddb)"]
    API["Backend API\n(Express + TypeScript + RBAC)"]
    RT1["Realtime Server 1\n(y-websocket)"]
    RT2["Realtime Server 2\n(y-websocket)"]
    Worker["AI Worker\n(BullMQ + LLM API)"]
    Redis[("Redis\n(Pub/Sub + BullMQ)")]
    PG[("PostgreSQL\n(Metadata + BYTEA Yjs)")]

    Client -->|HTTPS / JWT| API
    Client <-->|WSS / Yjs Sync| RT1
    Client <-->|WSS / Yjs Sync| RT2
    API <--> PG
    API -->|Enqueue AI Jobs| Redis
    RT1 <-->|Pub/Sub| Redis
    RT2 <-->|Pub/Sub| Redis
    RT1 -->|Snapshots & Updates| PG
    RT2 -->|Snapshots & Updates| PG
    Redis -->|Jobs| Worker
    Worker -->|Validated Yjs Updates| Redis
    Worker -->|Progress & Status| PG
```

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

## Running Locally (Windows PowerShell)

```powershell
# Go to the frontend folder
cd C:\Users\hp\Desktop\Mirro\frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser.

### Implemented Routes

| Route | Description |
| :--- | :--- |
| `/` | Landing Page |
| `/login` | Login |
| `/register` | Register |
| `/verify-otp` | 6-Digit OTP Verification |
| `/forgot-password` | Forgot Password (4 stages) |
| `/terms` | Terms of Service |
| `/privacy` | Privacy Policy |
| `/cookies` | Cookie Policy |

### Production Build

```powershell
cd C:\Users\hp\Desktop\Mirro\frontend
npm run build
```

---

## Contact

- **Support:** `support@mirro.app`
