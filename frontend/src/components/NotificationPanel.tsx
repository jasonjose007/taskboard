import { useSocket } from "../context/SocketContext";

export default function NotificationPanel({ onClose }: { onClose: () => void }) {
  const { notifications, markRead, markAllRead } = useSocket();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold">Notifications</h2>
          <div className="flex gap-2">
            <button
              onClick={markAllRead}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              Mark all read
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white">
              ✕
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto max-h-[80vh]">
          {notifications.length === 0 ? (
            <p className="p-6 text-slate-500 text-sm text-center">No notifications</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => !n.read && markRead(n.id)}
                className={`w-full text-left p-4 border-b border-slate-800/50 hover:bg-slate-800/50 transition ${
                  !n.read ? "bg-indigo-500/5" : ""
                }`}
              >
                <p className="text-sm">{n.message}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
