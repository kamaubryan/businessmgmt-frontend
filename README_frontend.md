# BusinessSystem — Frontend

The React frontend for the BusinessSystem task-management backend. Supervisors can create employees, spin up tasks, and confirm when work is done. Employees see their assigned tasks, move them through the workflow, and upload or download supporting files. Notifications keep both sides in the loop without anyone having to ask "what's the status?"

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Authentication](#authentication)
- [Pages](#pages)
- [Task Workflow in the UI](#task-workflow-in-the-ui)
- [Project Structure](#project-structure)
- [Responsiveness](#responsiveness)
- [Manual Test Walkthrough](#manual-test-walkthrough)
- [Common Gotchas](#common-gotchas)
- [NPM Scripts](#npm-scripts)

---

## Tech Stack

- **React 19** via Create React App (`react-scripts 5.0.1`)
- **Ant Design 6** — Grid, Drawer, Table, Form, and most other UI components
- **react-router-dom 7** for client-side routing
- **axios** for API calls
- **dayjs** for date handling (pulled in transitively by AntD)

> **No Tailwind.** There's no PostCSS or Tailwind setup wired into this CRA build, so any `className="flex min-h-screen …"` style utilities are no-ops. Everything you see is from AntD components and `index.css`.
>
> You'll also notice some TanStack Router files in `src/router.tsx`, `src/routes/`, etc. These came with the original scaffold and are **dead code** — CRA's entry point is `src/index.js`, so those files are never compiled. Don't bother editing them.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the dev server (http://localhost:3000)
npm start
```

The frontend talks to the backend, so make sure that's running too. From the `spring/` project:

```bash
./mvnw spring-boot:run
```

The backend starts on `http://localhost:8085` by default.

---

## Configuration

The backend URL is set via an environment variable. If you don't set one, it falls back to `http://localhost:8087/api`.

**Option 1 — inline:**
```bash
REACT_APP_API_URL=http://localhost:8087/api npm start
```

**Option 2 — `.env.local` file** (recommended, so you don't have to type it every time):
```
REACT_APP_API_URL=http://localhost:8087/api
```

Create that file in the project root and it'll be picked up automatically on `npm start`.

---

## Authentication

The backend uses HTTP Basic Auth — no JWT involved. When you log in, the frontend base64-encodes your `email:password` and stores it in `localStorage` under the `basic` key. That value gets attached as an `Authorization: Basic …` header on every outgoing request.

If the server returns a `401` at any point, the stored credentials are cleared and you're redirected to `/login`.

There's no self-registration. Supervisors create employee accounts from the Users page.

The backend seeds a default supervisor on first boot:

| Email | Password |
|---|---|
| `admin@business.local` | `admin123` |

---

## Pages

| Route | Who can access | What's there |
|---|---|---|
| `/login` | Anyone | Email + password sign-in. Two-pane card on desktop, single column on mobile. |
| `/dashboard` | Any authenticated user | The main tasks view. Supervisors see all tasks and can create, assign, and confirm them. Employees see only their own and can start or submit them. Stat cards at the top show counts per status. |
| `/users` | Supervisor only | Add and list employees and supervisors. Employees who try to navigate here get redirected to `/dashboard`. |
| `/notifications` | Any authenticated user | Full notification feed, newest first. Unread items are highlighted, and there's a "Mark all read" button to clear them in bulk. |

The header shows a live unread-notification badge that refreshes every 15 seconds.

---

## Task Workflow in the UI

The backend enforces the workflow strictly — any illegal transition returns a `409`. The UI reflects this by only showing the action button that's actually valid for the current task state and the current user's role:

```
CREATED ──assign──▶ ASSIGNED ──start──▶ IN_PROGRESS ──resolve──▶ RESOLVED ──confirm──▶ DONE
   (supervisor)          (assignee)              (assignee)             (creating supervisor)
```

Here's what each button looks like in the task table:

| Button | Shown to | Condition |
|---|---|---|
| **Assign / Reassign** | Supervisor | Task is `CREATED` or `ASSIGNED` |
| **▶ Start** | Assigned employee | Task is `ASSIGNED` |
| **✓ Submit for review** | Assigned employee | Task is `IN_PROGRESS` |
| **☑ Confirm done** | Creating supervisor | Task is `RESOLVED` |
| **📎 Files** | Anyone with access | Always visible |
| **🗑 Delete** | Creating supervisor | Task is not yet `DONE` |

The **Files modal** lets you view existing files (with sizes), upload new ones (10 MB max), download files as real binary attachments, and delete them. Upload permissions follow the same access rules as the rest of the app — supervisors and the assigned employee can upload; anyone with task access can download.

---

## Project Structure

```
src/
├── index.js                  CRA entry point — mounts <App />
├── index.css                 Global styles (header, login gradient, stat cards, status pills)
├── pages/
│   ├── App.jsx               Router setup, route table, AuthProvider, AntD theme config
│   ├── Login.jsx             Sign-in page
│   ├── Dashboard.jsx         Tasks list, stat row, create/assign/files modals
│   ├── Users.jsx             Supervisor-only user management
│   └── Notifications.jsx     Notifications feed
├── Components/
│   ├── Layout.jsx            Sticky header, horizontal nav (desktop), hamburger drawer (mobile)
│   └── ProtectedRoute.jsx    Redirects unauthenticated users to /login
└── lib/
    ├── api.js                axios instance, endpoint definitions, localStorage helpers
    └── auth.jsx              AuthContext — exposes user, isSupervisor, login, logout
```

> `src/Components/ui/` contains shadcn-style stubs from the original scaffold. None of them are wired up — you can safely ignore that folder unless you decide to migrate later.

---

## Responsiveness

The layout adapts to two breakpoints, driven by AntD's `Grid.useBreakpoint()` hook:

- **Mobile (< 768px):** The header collapses to a hamburger icon that opens a left-side Drawer with vertical navigation. Stat cards reflow to two per row. Tables scroll horizontally.
- **Desktop (≥ 768px):** Full horizontal nav in the header. The action column in the tasks table is pinned to the right. The login page splits into a brand panel on the left and the form on the right.

---

## Manual Test Walkthrough

With both the backend and frontend running, here's a quick end-to-end run:

1. **Log in** as `admin@business.local / admin123`.
2. Go to **Users → Add User** and create an employee — e.g. `jane@business.local / pass123`, role `EMPLOYEE`.
3. Go to **Tasks → New Task**, fill in the details, and assign it to Jane. The task should show up as `ASSIGNED` and Jane will get a notification.
4. Open the Files modal on that task and upload something.
5. Log out and log back in as Jane.
6. Check **Notifications** — the assignment alert should be there. Mark it read.
7. In **Tasks**, click **▶ Start** — the task moves to `IN_PROGRESS`. Then click **✓ Submit for review** — it moves to `RESOLVED`. (The Confirm button won't appear for Jane — that's by design.)
8. Log back in as admin. The notification about Jane's submission should be waiting. Click **☑ Confirm done** — task moves to `DONE`, and Jane gets a final notification.

Once a task reaches a terminal state, the action buttons disappear, so the UI naturally guides each role through only what they're allowed to do.

---

## Common Gotchas

**Tailwind classes do nothing**
There's no Tailwind config in this project. Any utility classes in JSX are silently ignored — all styling comes from AntD and `index.css`.

**"The form just does nothing" on login**
Almost always means the backend isn't running. Open your browser's DevTools console — if you see `ERR_CONNECTION_REFUSED` or a `NetworkError`, start the Spring Boot app.

**Getting 401 on every request after a backend restart**
Your browser still has old credentials in `localStorage`. Open DevTools → Application → Local Storage, delete the `basic` and `user` keys, then log in again.

**Data disappears between backend restarts**
That's expected if you're running the backend with the in-memory H2 config. Switch to the Postgres profile in `application.properties` to get persistence.

**The TanStack files aren't doing anything**
`src/router.tsx`, `src/routes/`, `routetree.gen.ts`, `start.ts`, `server.ts` — none of these are part of the CRA build. CRA's entry is `src/index.js`. You can delete these files if the clutter bothers you; nothing will break.

---

## NPM Scripts

| Command | What it does |
|---|---|
| `npm start` | Starts the dev server at `http://localhost:3000` with hot reload |
| `npm run build` | Builds for production into the `build/` folder |
| `npm test` | Runs CRA's interactive test runner (no tests written yet) |
| `npm run eject` | One-way escape hatch from CRA — don't use this unless you have a specific reason |
