const API_BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("token");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: import("./types").User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: import("./types").User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: import("./types").User }>("/auth/me"),

  getProjects: () => request<{ projects: import("./types").Project[] }>("/projects"),

  createProject: (name: string, description?: string) =>
    request<{ project: import("./types").Project }>("/projects", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    }),

  getProject: (id: string) =>
    request<{
      project: import("./types").Project;
      members: import("./types").Member[];
      columns: import("./types").Column[];
      tasks: import("./types").Task[];
    }>(`/projects/${id}`),

  addMember: (projectId: string, email: string) =>
    request<{ member: import("./types").Member }>(`/projects/${projectId}/members`, {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  createTask: (data: {
    columnId: string;
    projectId: string;
    title: string;
    description?: string;
    assigneeId?: string;
  }) =>
    request<{ task: import("./types").Task }>("/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateTask: (
    id: string,
    data: Partial<{
      title: string;
      description: string;
      assigneeId: string | null;
      columnId: string;
      position: number;
    }>
  ) =>
    request<{ task: import("./types").Task }>(`/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteTask: (id: string) =>
    request<{ success: boolean }>(`/tasks/${id}`, { method: "DELETE" }),

  getComments: (taskId: string) =>
    request<{ comments: import("./types").Comment[] }>(`/comments/task/${taskId}`),

  addComment: (taskId: string, content: string) =>
    request<{ comment: import("./types").Comment }>(`/comments/task/${taskId}`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),

  getNotifications: () =>
    request<{ notifications: import("./types").Notification[] }>("/notifications"),

  markNotificationRead: (id: string) =>
    request<{ success: boolean }>(`/notifications/${id}/read`, { method: "PATCH" }),

  markAllNotificationsRead: () =>
    request<{ success: boolean }>("/notifications/read-all", { method: "POST" }),
};
