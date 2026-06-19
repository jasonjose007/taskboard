# Taskboard — Project Management Tool

A full-stack collaborative project management app (Trello/Asana-style) with authentication, group projects, task assignment, comments, and real-time WebSocket notifications.

## Features

- **Authentication** — Register, login, JWT-based sessions
- **Group projects** — Create projects and invite team members by email
- **Project boards** — Kanban columns (To Do, In Progress, Done)
- **Task cards** — Create, edit, move, assign, and delete tasks
- **Comments** — Communicate within each task
- **Real-time updates** — WebSocket events for tasks, comments, and member changes
- **Notifications** — In-app alerts for assignments, invites, and comments

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Backend  | Node.js, Express, TypeScript        |
| Database | JSON file storage (no native build tools required) |
| Real-time| Socket.io                           |

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm

### 1. Open in VS Code

```bash
code C:\Users\jason\taskboard
```

### 2. Install dependencies

From the project root:

```bash
npm install
npm run install:all
```

Or install each part separately:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Run the app

From the project root (runs both servers):

```bash
npm run dev
```

Or run separately in two terminals:

```bash
# Terminal 1 — API + WebSockets on http://localhost:3001
cd backend
npm run dev

# Terminal 2 — Frontend on http://localhost:5173
cd frontend
npm run dev
```

### 4. Use the app

1. Open **http://localhost:5173**
2. Register a new account
3. Create a project
4. Add tasks, assign teammates, and comment on tasks
5. Register a second account (different email) and invite them to your project to test collaboration

## Project Structure

```
taskboard/
├── backend/
│   ├── src/
│   │   ├── index.ts          # Express + Socket.io server
│   │   ├── db.ts             # SQLite schema
│   │   ├── auth.ts           # JWT middleware
│   │   ├── socket.ts         # WebSocket handlers
│   │   └── routes/           # REST API routes
│   └── data/                 # JSON database (created at runtime)
├── frontend/
│   └── src/
│       ├── pages/            # Auth, Dashboard, Project Board
│       ├── components/       # TaskCard, TaskModal, Notifications
│       ├── context/          # Auth + Socket providers
│       └── api.ts            # API client
└── package.json              # Root scripts
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| GET | `/api/projects` | List projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Project board data |
| POST | `/api/projects/:id/members` | Add member |
| POST | `/api/tasks` | Create task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/comments/task/:id` | List comments |
| POST | `/api/comments/task/:id` | Add comment |
| GET | `/api/notifications` | List notifications |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend port |
| `JWT_SECRET` | dev secret | Change in production |

## License

MIT
