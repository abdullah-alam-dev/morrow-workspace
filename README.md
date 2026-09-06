<div align="center">

# 🌿 morrow

**A calmer command center for focused teams.**

![Next.js](https://img.shields.io/badge/Next.js-15.5-black?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux%20Toolkit-domain%20store-764abc?logo=redux&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Status](https://img.shields.io/badge/status-live%20demo-ee725f)

**[🔗 Live Demo](https://morrow-workspace.vercel.app/)** &nbsp;·&nbsp; **[💻 Source Code](https://github.com/abdullah-alam-dev/morrow-workspace)**

</div>

---

## 📋 Table of contents

- [The problem](#-the-problem)
- [The solution](#-the-solution)
- [Features](#-features)
- [Try it in 60 seconds](#-try-it-in-60-seconds)
- [How it's built](#️-how-its-built)
- [Tech stack](#-tech-stack)
- [Run locally](#-run-locally)
- [Project structure](#-project-structure)
- [What's next](#️-whats-next)
- [License](#-license)

## 🧩 The problem

Teams juggle five different apps just to know what to work on next, who owns what, and what was said about it. Most project tools fall into one of two traps: they're cluttered with noise and notifications, or they're so simple they can't hold a real team's workflow. The context of *why* a task exists gets lost the moment you switch tabs.

## 💡 The solution

**Morrow** brings projects, tasks, and conversation into one calm, focused workspace. It's built local-first — no sign-up flow, no API keys, no database to configure. Open the app, pick a seeded demo profile, and every feature works instantly, entirely in the browser.

The goal was to prove that a productivity tool can be both **fully-featured** and **quiet**: generous spacing, clear task states, and just enough personality to make planning feel less like administration.

## ✨ Features

| Category | What it does |
|---|---|
| 🗂️ **Workspaces** | Separate teams, clients, or areas of work, each with their own members and settings |
| 👥 **Roles & permissions** | Owner, admin, member, and viewer roles gate who can edit vs. just view |
| 📋 **Multiple views** | Switch a project between Kanban, list, and calendar layouts |
| ✅ **Rich tasks** | Priorities, due dates, labels, assignees, subtasks, and file attachments |
| ⚡ **Bulk actions** | Update or delete several tasks at once |
| ↩️ **Undo & redo** | Full history for task changes, so mistakes are never permanent |
| 💬 **Comments & @mentions** | Conversation stays attached to the exact task it's about |
| 📜 **Activity feed** | A filterable audit trail of everything happening in a workspace |
| 🔔 **Notifications** | Assignment, mention, and due-date alerts with per-type preferences |
| 📐 **Project templates** | Start from Website launch, Research sprint, or Content calendar presets |
| 🌗 **Light & dark themes** | A responsive interface that adapts to preference |
| 🔄 **Import & export** | Download a full workspace snapshot as JSON and restore it anytime |
| ⌘ **Command palette** | Keyboard-driven quick actions (⌘K) for power users |

## 🚀 Try it in 60 seconds

1. Open the **[Live Demo](https://morrow-workspace.vercel.app/)**
2. Sign in with a seeded profile — any password with 4+ characters works:

   | Name | Email | Role |
   | --- | --- | --- |
   | Maya Chen | `maya@northstar.co` | Owner |
   | Jonah Williams | `jonah@northstar.co` | Admin |
   | Alina Stone | `alina@northstar.co` | Member |

3. Open a project's **Kanban board**, drag a card between columns, and open a task to leave a comment.
4. Press **⌘K** (or Ctrl+K) to try the command palette, or **N** to jump straight to creating a task.

## 🏗️ How it's built

Morrow runs as a single client-side application with **Redux Toolkit** as its domain store — workspaces, projects, tasks, comments, activity, and notifications are all normalized state managed through typed reducers and actions. Seed data makes the demo immediately useful on first load, and state is persisted to `localStorage` (mirrored to IndexedDB) so changes survive a refresh.

The architecture keeps a clear seam between UI and data: every mutation flows through a dispatched action, never direct state edits. That boundary means swapping the local store for a real API and server-side auth later is a natural extension, not a rewrite.

## 🧱 Tech stack

- **[Next.js](https://nextjs.org/) 15** — App Router, client-rendered application shell
- **[React](https://react.dev/) 19** — component model and hooks
- **[Redux Toolkit](https://redux-toolkit.js.org/)** + React Redux — domain state and actions
- **[Tailwind CSS](https://tailwindcss.com/) 4** — utility-first styling
- **TypeScript** — end-to-end type safety
- **DM Sans** & **Playfair Display** — interface typography
- Deployed on **[Vercel](https://vercel.com/)**

## 🏃 Run locally

**Requirements:** Node.js 20+ and npm

```bash
git clone https://github.com/abdullah-alam-dev/morrow-workspace.git
cd morrow-workspace
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). For a production build:

```bash
npm run build
npm run start
```

## 📁 Project structure

```text
app/
  globals.css   # Design tokens, typography, theme overrides, and shared styles
  layout.tsx    # Root layout and page metadata
  page.tsx      # Main client application and UI flows
  store.ts      # Redux store, domain types, seed data, and reducers
```

## 🛣️ What's next

- [ ] A real backend with persistent, multi-user shared data
- [ ] Real-time presence and live collaborative editing
- [ ] Server-side authentication with granular permission controls
- [ ] Cloud file storage for task attachments
- [ ] Automated reminders and integrations (Slack, calendar sync)

## 📄 License

This project was built for hackathon submission and is intended for demonstration purposes.

---

<div align="center">
<sub>Built by <a href="https://github.com/abdullah-alam-dev">Abdullah</a></sub>
</div>
