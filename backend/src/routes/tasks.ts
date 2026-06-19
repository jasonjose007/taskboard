import { Router, Response } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { AuthRequest, authMiddleware } from "../auth.js";
import { emitToProject, createNotification } from "../socket.js";

const router = Router();

router.use(authMiddleware);

router.post("/", (req: AuthRequest, res: Response) => {
  const { columnId, projectId, title, description, assigneeId } = req.body;
  if (!columnId || !projectId || !title?.trim()) {
    res.status(400).json({ error: "columnId, projectId, and title are required" });
    return;
  }
  if (!db.access.hasProjectAccess(projectId, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const taskId = uuid();
  db.tasks.insert({
    id: taskId,
    column_id: columnId,
    project_id: projectId,
    title: title.trim(),
    description: description?.trim() || null,
    assignee_id: assigneeId || null,
    position: db.tasks.maxPosition(columnId) + 1,
    created_by: req.user!.userId,
    created_at: new Date().toISOString(),
  });

  const task = db.tasks.withAssignee(taskId)!;

  if (assigneeId && assigneeId !== req.user!.userId) {
    const project = db.projects.findById(projectId)!;
    createNotification(
      assigneeId,
      "task_assigned",
      `You were assigned to "${title.trim()}" in ${project.name}`,
      projectId,
      taskId
    );
    emitToProject(projectId, "notification", { userId: assigneeId });
  }

  emitToProject(projectId, "task:created", { task });
  res.status(201).json({ task });
});

router.patch("/:id", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, assigneeId, columnId, position } = req.body;

  const existing = db.tasks.findById(id);
  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  if (!db.access.hasProjectAccess(existing.project_id, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (title !== undefined) updates.title = title.trim();
  if (description !== undefined) updates.description = description?.trim() || null;
  if (assigneeId !== undefined) updates.assignee_id = assigneeId;
  if (columnId !== undefined) updates.column_id = columnId;
  if (position !== undefined) updates.position = position;

  db.tasks.update(id, updates);

  if (assigneeId && assigneeId !== existing.assignee_id && assigneeId !== req.user!.userId) {
    const project = db.projects.findById(existing.project_id)!;
    const newTitle = (updates.title as string) ?? existing.title;
    createNotification(
      assigneeId,
      "task_assigned",
      `You were assigned to "${newTitle}" in ${project.name}`,
      existing.project_id,
      id
    );
    emitToProject(existing.project_id, "notification", { userId: assigneeId });
  }

  const task = db.tasks.withAssignee(id)!;
  emitToProject(existing.project_id, "task:updated", { task });
  res.json({ task });
});

router.delete("/:id", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const existing = db.tasks.findById(id);
  if (!existing) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  if (!db.access.hasProjectAccess(existing.project_id, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  db.tasks.delete(id);
  emitToProject(existing.project_id, "task:deleted", { taskId: id });
  res.json({ success: true });
});

export default router;
