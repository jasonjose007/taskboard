import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
const dbFile = path.join(dataDir, "db.json");

export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
  role: string;
  joined_at: string;
}

export interface Column {
  id: string;
  project_id: string;
  title: string;
  position: number;
}

export interface Task {
  id: string;
  column_id: string;
  project_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  position: number;
  created_by: string;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  message: string;
  project_id: string | null;
  task_id: string | null;
  read: number;
  created_at: string;
}

interface Database {
  users: User[];
  projects: Project[];
  project_members: ProjectMember[];
  columns: Column[];
  tasks: Task[];
  comments: Comment[];
  notifications: Notification[];
}

let cache: Database | null = null;

function defaultDb(): Database {
  return {
    users: [],
    projects: [],
    project_members: [],
    columns: [],
    tasks: [],
    comments: [],
    notifications: [],
  };
}

function load(): Database {
  if (cache) return cache;
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (fs.existsSync(dbFile)) {
    cache = JSON.parse(fs.readFileSync(dbFile, "utf-8")) as Database;
  } else {
    cache = defaultDb();
    save();
  }
  return cache!;
}

function save() {
  if (!cache) return;
  fs.writeFileSync(dbFile, JSON.stringify(cache, null, 2));
}

export function initDb() {
  load();
}

export const db = {
  users: {
    findByEmail(email: string) {
      return load().users.find((u) => u.email === email);
    },
    findById(id: string) {
      return load().users.find((u) => u.id === id);
    },
    insert(user: User) {
      load().users.push(user);
      save();
    },
  },
  projects: {
    allForUser(userId: string) {
      const data = load();
      const ids = new Set<string>();
      for (const p of data.projects) {
        if (p.owner_id === userId) ids.add(p.id);
      }
      for (const m of data.project_members) {
        if (m.user_id === userId) ids.add(m.project_id);
      }
      return data.projects
        .filter((p) => ids.has(p.id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    findById(id: string) {
      return load().projects.find((p) => p.id === id);
    },
    insert(project: Project) {
      load().projects.push(project);
      save();
    },
  },
  project_members: {
    allForProject(projectId: string) {
      return load().project_members.filter((m) => m.project_id === projectId);
    },
    find(projectId: string, userId: string) {
      return load().project_members.find(
        (m) => m.project_id === projectId && m.user_id === userId
      );
    },
    insert(member: ProjectMember) {
      load().project_members.push(member);
      save();
    },
    membersWithUsers(projectId: string) {
      const data = load();
      return data.project_members
        .filter((m) => m.project_id === projectId)
        .map((m) => {
          const u = data.users.find((x) => x.id === m.user_id)!;
          return { id: u.id, name: u.name, email: u.email, role: m.role };
        });
    },
  },
  columns: {
    forProject(projectId: string) {
      return load()
        .columns.filter((c) => c.project_id === projectId)
        .sort((a, b) => a.position - b.position);
    },
    insert(column: Column) {
      load().columns.push(column);
      save();
    },
  },
  tasks: {
    forProject(projectId: string) {
      const data = load();
      return data.tasks
        .filter((t) => t.project_id === projectId)
        .sort((a, b) => a.position - b.position)
        .map((t) => ({
          ...t,
          assignee_name: t.assignee_id
            ? data.users.find((u) => u.id === t.assignee_id)?.name ?? null
            : null,
        }));
    },
    findById(id: string) {
      return load().tasks.find((t) => t.id === id);
    },
    maxPosition(columnId: string) {
      const tasks = load().tasks.filter((t) => t.column_id === columnId);
      return tasks.length ? Math.max(...tasks.map((t) => t.position)) : -1;
    },
    insert(task: Task) {
      load().tasks.push(task);
      save();
    },
    update(id: string, updates: Partial<Task>) {
      const task = load().tasks.find((t) => t.id === id);
      if (task) Object.assign(task, updates);
      save();
      return task;
    },
    delete(id: string) {
      const data = load();
      data.tasks = data.tasks.filter((t) => t.id !== id);
      data.comments = data.comments.filter((c) => c.task_id !== id);
      save();
    },
    withAssignee(id: string) {
      const data = load();
      const t = data.tasks.find((x) => x.id === id);
      if (!t) return undefined;
      return {
        ...t,
        assignee_name: t.assignee_id
          ? data.users.find((u) => u.id === t.assignee_id)?.name ?? null
          : null,
      };
    },
  },
  comments: {
    forTask(taskId: string) {
      const data = load();
      return data.comments
        .filter((c) => c.task_id === taskId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((c) => ({
          ...c,
          user_name: data.users.find((u) => u.id === c.user_id)?.name ?? "Unknown",
        }));
    },
    insert(comment: Comment) {
      load().comments.push(comment);
      save();
    },
    withUser(id: string) {
      const data = load();
      const c = data.comments.find((x) => x.id === id);
      if (!c) return undefined;
      return {
        ...c,
        user_name: data.users.find((u) => u.id === c.user_id)?.name ?? "Unknown",
      };
    },
  },
  notifications: {
    forUser(userId: string) {
      return load()
        .notifications.filter((n) => n.user_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 50);
    },
    insert(notification: Notification) {
      load().notifications.push(notification);
      save();
    },
    markRead(id: string, userId: string) {
      const n = load().notifications.find((x) => x.id === id && x.user_id === userId);
      if (n) {
        n.read = 1;
        save();
        return true;
      }
      return false;
    },
    markAllRead(userId: string) {
      for (const n of load().notifications) {
        if (n.user_id === userId) n.read = 1;
      }
      save();
    },
  },
  access: {
    hasProjectAccess(projectId: string, userId: string) {
      const project = load().projects.find((p) => p.id === projectId);
      if (!project) return false;
      if (project.owner_id === userId) return true;
      return !!load().project_members.find(
        (m) => m.project_id === projectId && m.user_id === userId
      );
    },
  },
};
