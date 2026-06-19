import { Router, Response } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { AuthRequest, authMiddleware } from "../auth.js";
import { emitToProject, createNotification } from "../socket.js";

const router = Router();
const DEFAULT_COLUMNS = ["To Do", "In Progress", "Done"];

router.use(authMiddleware);

router.get("/", (req: AuthRequest, res: Response) => {
  const projects = db.projects.allForUser(req.user!.userId);
  res.json({ projects });
});

router.post("/", (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  if (!name?.trim()) {
    res.status(400).json({ error: "Project name is required" });
    return;
  }

  const projectId = uuid();
  const userId = req.user!.userId;
  const now = new Date().toISOString();

  db.projects.insert({
    id: projectId,
    name: name.trim(),
    description: description?.trim() || null,
    owner_id: userId,
    created_at: now,
  });

  db.project_members.insert({
    project_id: projectId,
    user_id: userId,
    role: "owner",
    joined_at: now,
  });

  DEFAULT_COLUMNS.forEach((title, index) => {
    db.columns.insert({ id: uuid(), project_id: projectId, title, position: index });
  });

  const project = db.projects.findById(projectId);
  res.status(201).json({ project });
});

router.get("/:id", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  if (!db.access.hasProjectAccess(id, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const project = db.projects.findById(id);
  const members = db.project_members.membersWithUsers(id);
  const columns = db.columns.forProject(id);
  const tasks = db.tasks.forProject(id);

  res.json({ project, members, columns, tasks });
});

router.post("/:id/members", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { email } = req.body;

  const project = db.projects.findById(id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  if (project.owner_id !== req.user!.userId) {
    res.status(403).json({ error: "Only the project owner can add members" });
    return;
  }

  const user = db.users.findByEmail(email);
  if (!user) {
    res.status(404).json({ error: "User not found with that email" });
    return;
  }

  if (db.project_members.find(id, user.id)) {
    res.status(409).json({ error: "User is already a member" });
    return;
  }

  db.project_members.insert({
    project_id: id,
    user_id: user.id,
    role: "member",
    joined_at: new Date().toISOString(),
  });

  createNotification(
    user.id,
    "project_invite",
    `You were added to project "${project.name}"`,
    id
  );

  emitToProject(id, "member:added", { user: { id: user.id, name: user.name, email: user.email }, projectId: id });
  emitToProject(id, "notification", { userId: user.id });

  res.status(201).json({ member: { id: user.id, name: user.name, email: user.email } });
});

export default router;
