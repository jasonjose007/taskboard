import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { Notification } from "../types";
import { api } from "../api";
import { useAuth } from "./AuthContext";

interface SocketContextValue {
  socket: Socket | null;
  notifications: Notification[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  joinProject: (projectId: string) => void;
  leaveProject: (projectId: string) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    const { notifications: list } = await api.getNotifications();
    setNotifications(list);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setSocket(null);
      setNotifications([]);
      return;
    }

    const token = localStorage.getItem("token");
    const s = io("http://localhost:3001", { auth: { token } });
    setSocket(s);

    refreshNotifications();

    s.on("notification:new", () => refreshNotifications());
    s.on("notification", () => refreshNotifications());

    return () => {
      s.disconnect();
    };
  }, [user, refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id: string) => {
    await api.markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: 1 } : n)));
  };

  const markAllRead = async () => {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: 1 })));
  };

  const joinProject = (projectId: string) => socket?.emit("join:project", projectId);
  const leaveProject = (projectId: string) => socket?.emit("leave:project", projectId);

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        refreshNotifications,
        markRead,
        markAllRead,
        joinProject,
        leaveProject,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
