import { Router, Response } from "express";
import { db } from "../db.js";
import { AuthRequest, authMiddleware } from "../auth.js";

const router = Router();

router.use(authMiddleware);

router.get("/", (req: AuthRequest, res: Response) => {
  const notifications = db.notifications.forUser(req.user!.userId);
  res.json({ notifications });
});

router.patch("/:id/read", (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  if (!db.notifications.markRead(id, req.user!.userId)) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  res.json({ success: true });
});

router.post("/read-all", (req: AuthRequest, res: Response) => {
  db.notifications.markAllRead(req.user!.userId);
  res.json({ success: true });
});

export default router;
