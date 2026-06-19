import { Router, Response } from "express";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { AuthRequest, authMiddleware } from "../auth.js";
import { emitToProject, createNotification } from "../socket.js";

const router = Router();

router.use(authMiddleware);

router.get("/task/:taskId", (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;
  const task = db.tasks.findById(taskId);
  if (!task || !db.access.hasProjectAccess(task.project_id, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  res.json({ comments: db.comments.forTask(taskId) });
});

router.post("/task/:taskId", (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;
  const { content } = req.body;
  if (!content?.trim()) {
    res.status(400).json({ error: "Comment content is required" });
    return;
  }

  const task = db.tasks.findById(taskId);
  if (!task || !db.access.hasProjectAccess(task.project_id, req.user!.userId)) {
    res.status(403).json({ error: "Access denied" });
    return;
  }

  const commentId = uuid();
  db.comments.insert({
    id: commentId,
    task_id: taskId,
    user_id: req.user!.userId,
    content: content.trim(),
    created_at: new Date().toISOString(),
  });

  const comment = db.comments.withUser(commentId)!;
  const author = db.users.findById(req.user!.userId)!;

  for (const m of db.project_members.allForProject(task.project_id)) {
    if (m.user_id !== req.user!.userId) {
      createNotification(
        m.user_id,
        "comment",
        `${author.name} commented on "${task.title}"`,
        task.project_id,
        taskId
      );
      emitToProject(task.project_id, "notification", { userId: m.user_id });
    }
  }

  emitToProject(task.project_id, "comment:created", { taskId, comment });
  res.status(201).json({ comment });
});

export default router;
