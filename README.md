<p align="center">
  <img src="./frontend/public/images/mirro-logo.png" alt="Mirro Logo" width="260" />
</p>

<h3 align="center">Think Together. Build Better.</h3>

<p align="center">
  <strong>Realtime Collaborative Whiteboard with AI Facilitator</strong>
</p>

---

## Overview

**Mirro** is a collaborative digital whiteboard SaaS application designed to let teams brainstorm, draw diagrams, organize ideas, and work together on an infinite canvas — powered by real-time CRDT synchronization, offline editing, version history, object-anchored comments, and an asynchronous AI Facilitator.

This repository is being built **phase by phase**. The sections below accurately reflect what is currently implemented and what is planned next.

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

## What Is Completed So Far

### Landing Page (`/`)
- [x] **Navbar** — official Mirro logo, dynamic active underline with scroll-spy, smooth cross-page section navigation, `Log In` & `Get Started` buttons, responsive mobile menu.
- [x] **Hero Section** — full-screen hero, Fraunces headline with terracotta underline accent, realistic **URL Shortener** collaborative whiteboard preview with sticky notes, architecture diagram, floating **AI Facilitator** panel, zoom controls, and highlight strip.
- [x] **Features Section** — interactive 5-item feature list paired with a **Product Roadmap** whiteboard preview and live collaborator cursors.
- [x] **AI Facilitator Section** — interactive preview switching between **Cluster sticky notes**, **Text to diagram**, and **Summarize board**, plus 3-column capability strip.
- [x] **How It Works Section** — 3-step visual onboarding cards (`Create a workspace`, `Invite your team`, `Collaborate and let AI help`) and 4-column benefits strip.
- [x] **Footer** — deep forest-green rounded footer with white Mirro logo, `Stay in the loop` subscribe form, custom generated panoramic line-art illustration, brush `M` watermark, and links to legal pages.

### Authentication UI
- [x] **Login** (`/login`) — email, password toggle, remember me, forgot password link, whiteboard preview, wired to Axios & Redux Toolkit.
- [x] **Registration** (`/register`) — first/last name, email, password strength validation, confirm password, redirects to OTP verification.
- [x] **OTP Verification** (`/verify-otp`) — reusable 6-digit OTP input (auto-advance, backspace, paste support), 30s resend countdown, custom envelope SVG illustration.
- [x] **Forgot Password** (`/forgot-password`) — 4-stage flow (`Enter Email` → `Verify OTP` → `Create New Password` with live rules checklist → `Password Changed`), custom generated Account Recovery illustration, balanced 3-column layout.

### Legal Pages
- [x] **Terms of Service** (`/terms`), **Privacy Policy** (`/privacy`), and **Cookie Policy** (`/cookies`) — soft sage editorial header, `Key Highlights` card, underline tab switcher, sticky table of contents, and Mirro-specific clauses.

### Frontend Infrastructure
- [x] **Vite + React 19 + Tailwind CSS v4** setup with custom theme tokens and Google Fonts.
- [x] **React Router** navigation across all implemented pages.
- [x] **Axios** client (`frontend/src/lib/api.js`) with automatic JWT `Authorization` header interceptor.
- [x] **Redux Toolkit** store (`frontend/src/store/store.js`, `authSlice.js`) wired in `main.jsx`.
- [x] **Production build verified** (`npm run build` passes cleanly).

---

## Planned Phases (Not Yet Built)

- [ ] **Backend API Server** — Node.js, Express, TypeScript, PostgreSQL, JWT, bcrypt, Zod, SMTP OTP emails.
- [ ] **Dashboard & Workspaces** — workspace/board management, invites, 4 roles (`Owner`, `Editor`, `Commenter`, `Viewer`), backend-enforced RBAC.
- [ ] **Whiteboard Engine** — `tldraw` canvas, 6 mandatory object types (`Sticky`, `Rectangle`, `Ellipse`, `Text`, `Connector`, `Frame`), Yjs adapter, `Y.UndoManager`.
- [ ] **Realtime Sync & Offline** — `y-websocket`, `Y.Map('objects')`, Yjs Awareness live cursors, Redis Pub/Sub, `y-indexeddb`.
- [ ] **Persistence & Version History** — PostgreSQL `BYTEA` snapshots/updates, crash-safe compaction every 50 updates, restore, 2,000-object benchmark.
- [ ] **Comments & Notifications** — object-anchored comments, replies, `@mentions`, notifications.
- [ ] **AI Worker** — BullMQ, Redis, LLM API for clustering, text-to-diagram, and summarization applied to live Yjs docs.
- [ ] **Automated Evaluation Hooks & Testing** — `ENABLE_EVAL_HOOKS=true`, Vitest, Supertest, Playwright.
- [ ] **Deployment & Bonus Features** — exports, templates, 2 realtime instances, production hosting.

---

## Current Project Structure

```text
Mirro/
├── frontend/
│   ├── public/
│   │   └── images/
│   │       ├── mirro-logo.png
│   │       ├── footer-illustration.png
│   │       └── forgot-password-illustration.jpg
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── AuthIllustration.jsx
│   │   │   │   ├── AuthPreviewCard.jsx
│   │   │   │   └── OtpInput.jsx
│   │   │   └── landing/
│   │   │       ├── AIFacilitator.jsx
│   │   │       ├── Features.jsx
│   │   │       ├── Footer.jsx
│   │   │       ├── Hero.jsx
│   │   │       ├── HeroPreview.jsx
│   │   │       ├── HowItWorks.jsx
│   │   │       └── Navbar.jsx
│   │   ├── lib/
│   │   │   └── api.js
│   │   ├── pages/
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LegalPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── VerifyOtpPage.jsx
│   │   ├── store/
│   │   │   ├── authSlice.js
│   │   │   └── store.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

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
- `/` — Landing Page
- `/login` — Login
- `/register` — Register
- `/verify-otp` — OTP Verification
- `/forgot-password` — Forgot Password (4 stages)
- `/terms` — Terms of Service
- `/privacy` — Privacy Policy
- `/cookies` — Cookie Policy

---

## Build for Production

```powershell
cd C:\Users\hp\Desktop\Mirro\frontend
npm run build
```

---

## Contact

- **Support:** `support@mirro.app`
