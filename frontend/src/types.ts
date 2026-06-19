export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  created_at: string;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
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
  assignee_name?: string | null;
  position: number;
  created_by: string;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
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
