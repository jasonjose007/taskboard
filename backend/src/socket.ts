import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { v4 as uuid } from "uuid";
import { db } from "./db.js";
import { verifyToken } from "./auth.js";

let io: Server | null = null;

export function initSocket(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: ["http://localhost:5173", "http://127.0.0.1:5173"], credentials: true },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) {
      next(new Error("Authentication required"));
      return;
    }
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);

    socket.on("join:project", (projectId: string) => {
      if (db.access.hasProjectAccess(projectId, userId)) {
        socket.join(`project:${projectId}`);
      }
    });

    socket.on("leave:project", (projectId: string) => {
      socket.leave(`project:${projectId}`);
    });
  });

  return io;
}

export function emitToProject(projectId: string, event: string, data: unknown) {
  io?.to(`project:${projectId}`).emit(event, data);
}

export function emitToUser(userId: string, event: string, data: unknown) {
  io?.to(`user:${userId}`).emit(event, data);
}

export function createNotification(
  userId: string,
  type: string,
  message: string,
  projectId?: string,
  taskId?: string
) {
  const id = uuid();
  db.notifications.insert({
    id,
    user_id: userId,
    type,
    message,
    project_id: projectId ?? null,
    task_id: taskId ?? null,
    read: 0,
    created_at: new Date().toISOString(),
  });
  emitToUser(userId, "notification:new", {
    id,
    type,
    message,
    project_id: projectId,
    task_id: taskId,
  });
}
