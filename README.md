<div align="center">

# 🌿 morrow

### Make space for the work that matters.

<img src="docs/readme/hero-sunrise.svg" alt="Animated sunrise over teal hills — the sun rises as the sky warms from dawn violet to cream and coral above the word morrow" width="100%">

**A calm, local-first command center where workspaces, projects, tasks, and conversation live in one quiet place — no sign-up wall, no API keys, no database to configure.**

Open it, pick a demo profile, and drag *“Review homepage concepts”* across the Kanban board. Everything you touch is already alive.

[![Next.js](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Redux Toolkit](https://img.shields.io/badge/Redux%20Toolkit-2.12-764abc?logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Live demo](https://img.shields.io/badge/live%20demo-online-ee725f)](https://morrow-workspace.vercel.app)

### 🚀 [Open the live demo → morrow-workspace.vercel.app](https://morrow-workspace.vercel.app)

**6 app views · 3 project layouts · 40 typed Redux actions · 4 workspace roles · 30-step task undo · 0 backend, API keys, or setup**

[First 60 seconds](#-your-first-60-seconds) · [Features](#-whats-inside) · [How it works](#-how-it-works) · [Quickstart](#-quickstart) · [Architecture](#-architecture) · [Honest limitations](#-honest-limitations) · [Roadmap](#-roadmap)

<img src="docs/readme/kanban-flow.svg" alt="Animated Kanban board — task cards glide from To do to In progress to Done, ending with a green check" width="49%"> <img src="docs/readme/command-palette.svg" alt="Animated command palette — pressing Command-K opens the palette, types new task, and highlights the results" width="49%">

</div>

---

## ⏳ Your first 60 seconds

1. **Open the [live demo](https://morrow-workspace.vercel.app).** The login screen is pre-filled with a demo profile — just press **Enter workspace**. (Any password of 4+ characters works; this is demo auth, see [limitations](#-honest-limitations).)
2. **You land in Northstar Studio** — one of 2 seeded workspaces, with 4 seeded projects and 5 seeded tasks already in motion. Nothing is an empty state begging to be filled.
3. **Open Views & Kanban** and drag a card between columns. Switch the same project to **list** or **calendar** layout — the data never moves, only your angle on it.
4. **Press `⌘K` / `Ctrl+K`** for the command palette, or **`N`** anywhere to create a task. Open a task, leave a comment, `@mention` a teammate.
5. **Refresh the page.** Your changes are still there — state persists locally in your browser.

Want to see the permission model? Sign in as each seeded profile:

| Name | Email | Role in Northstar Studio |
| --- | --- | --- |
| Maya Chen | `maya@northstar.co` | Owner |
| Jonah Williams | `jonah@northstar.co` | Admin |
| Alina Stone | `alina@northstar.co` | Member |

A fourth role, **viewer**, is read-only: editing actions are refused with an access-denied message.

## ✨ What's inside

| | |
|---|---|
| 🗂️ **Workspaces** | Separate teams, clients, or areas of work — each with its own members, roles, icon, color, and default view. Create, rename, switch, delete. |
| 👥 **Roles & permissions** | Owner, admin, member, and viewer. Only owners/admins manage workspace settings and members; viewers can't edit. |
| 📋 **Three project layouts** | Kanban (drag-and-drop, customizable columns you can add, remove, and reorder), sortable/groupable list, and calendar — remembered per project. |
| ✅ **Rich tasks** | Status, priority, due date, assignee, labels, description, subtasks (parent/child), duplicate, and file attachments. |
| ⚡ **Bulk actions** | Select many tasks; update status/assignee or delete them together. |
| ↩️ **Undo & redo** | Task history snapshots before every create/edit/bulk change, capped at 30 steps. |
| 💬 **Comments & @mentions** | Discussion attached to the exact task, with mention autocomplete and mention notifications. Edit/delete your own comments. |
| 📜 **Activity & team** | A filterable feed (by project, person, and action type) of creations, edits, status changes, and comments. |
| 🔔 **Notifications** | Assignment, mention, and due-date alerts with per-type on/off preferences and read/unread state. |
| 📐 **Project templates** | Blank, **Website launch**, **Research sprint**, or **Content calendar** — each preset seeds 3 starter tasks. Projects can also be archived, restored, and deleted. |
| 🔎 **Search & saved filters** | Search across tasks, projects, and workspaces; filter by assignee, label, priority, status, and due-date range; save filter presets. |
| ⌘ **Command palette & shortcuts** | `⌘K`/`Ctrl+K` palette, `N` for a new task, `Esc` to close — plus an in-app help center. |
| 🌗 **Light & dark themes** | A warm cream/teal/coral design system (DM Sans + Playfair Display) with a persisted dark theme and a responsive, mobile-menu layout. |
| 🔄 **Import & export** | Download the entire app state as a versioned JSON snapshot and restore it later — your data is never trapped. |

Six top-level views tie it together: **Overview, My tasks, Projects, Calendar, Views & Kanban,** and **Activity & Team**.

## 🧠 How it works

Morrow is a single client-side Next.js app. Every mutation — creating a task, dragging a card, posting a comment — flows through a dispatched Redux Toolkit action; the UI never edits state directly. That one seam is what makes the whole product feel coherent, and it's where a real API would slot in later.

```mermaid
flowchart LR
    UI["React UI<br/>app/page.tsx"] -->|"dispatch(action)"| STORE["Redux Toolkit store<br/>app/store.ts · 40 actions"]
    STORE --> STATE["Normalized state<br/>workspaces · projects · tasks<br/>comments · activity · notifications"]
    STATE --> LS["localStorage<br/>per-domain keys"]
    STATE --> IDB["IndexedDB mirror<br/>full-state snapshot"]
    STATE --> JSON["Export / import<br/>versioned JSON file"]
    SEED["Seed data<br/>3 users · 2 workspaces<br/>4 projects · 5 tasks"] --> STORE
```

- **Local-first persistence.** Workspaces, projects, tasks, collaboration, notifications, theme, filter presets, and session each persist to `localStorage`; a full-state payload is also mirrored to IndexedDB. Refresh-safe, account-free.
- **Side effects live in reducers.** Creating a task also writes an activity entry and an assignment notification; commenting with an `@mention` notifies that person. One dispatch, consistent ripples.
- **Demo life, honestly simulated.** Timers periodically add a “live update” activity entry and due-date reminders so the demo feels inhabited, and task saves include a small simulated sync-failure rollback. These are simulations, not a server — see below.

## 🚀 Quickstart

**Requirements:** Node.js and npm. No environment variables, API keys, or database.

```bash
git clone https://github.com/abdullah-alam-dev/morrow-workspace.git
cd morrow-workspace
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and press **Enter workspace** — the demo profile is pre-filled.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run Next.js lint |

## 🔧 Architecture

The entire product is deliberately compact — four source files in `app/`:

```text
app/
  page.tsx      # The whole client app (~4,360 lines): login, 6 views, modals,
                # command palette, drag-and-drop, search, settings, help center
  store.ts      # Domain types, seed data, and the Redux slice (40 actions)
  globals.css   # Design tokens, DM Sans / Playfair Display, dark-theme overrides
  layout.tsx    # Root layout and page metadata
```

**Stack** (versions resolved in `package-lock.json`): Next.js 15.5 (App Router) · React 19.2 · TypeScript 5.9 (strict) · Redux Toolkit 2.12 + React Redux 9.3 · Tailwind CSS 4.3 · deployed on Vercel.

**Data model, in one breath:** a `Workspace` has members with roles; a `Project` belongs to a workspace and remembers its layout and columns; a `Task` belongs to a project (and optionally a parent task) with status, priority, due date, assignee, labels, and attachments; `Comment`, `Activity`, and `Notification` records hang off tasks and people. All of it is typed end to end in `store.ts`.

## 🔍 Honest limitations

Morrow is a polished, fully interactive **front-end product demo**, and it doesn't pretend otherwise:

- **No backend.** Data lives in your browser (`localStorage` + IndexedDB). It is not shared between people or devices, and clearing site data clears the workspace — export JSON if you want a backup.
- **Demo authentication.** Any 4+ character password signs in a seeded profile, and “create account” creates a local profile. There is no server-side auth or real credential checking.
- **Simulated collaboration.** “Live updates,” due-date reminders, sync status, and the occasional save rollback are client-side simulations on timers, not real-time multi-user sync.
- **Attachments are data URLs** stored with the task in local storage, so large files will hit browser storage quotas.
- **The calendar layout renders September 2025**, matching the seeded due dates, rather than a rolling calendar.
- **No automated test suite** ships in this repo yet, and there is **no LICENSE file** — no open-source license is granted by default.

## 🧭 Roadmap

- [ ] Real backend with persistent, multi-user shared data
- [ ] Server-side authentication with the existing role model enforced remotely
- [ ] Real-time presence and collaborative editing (replacing the simulated activity)
- [ ] Cloud file storage for attachments
- [ ] A rolling calendar, automated reminders, and integrations (Slack, calendar sync)
- [ ] Automated tests around the Redux slice — the 40 actions are a natural test surface

---

<div align="center">

**Most project tools shout. Morrow whispers — and still gets the work done.** 🌿

[Open the live demo](https://morrow-workspace.vercel.app) · Built by [Abdullah](https://github.com/abdullah-alam-dev)

</div>
