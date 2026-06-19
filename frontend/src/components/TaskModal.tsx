import { useEffect, useState } from "react";
import { api } from "../api";
import { Comment, Member, Task } from "../types";
import { useAuth } from "../context/AuthContext";

interface TaskModalProps {
  task: Task;
  members: Member[];
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export default function TaskModal({ task, members, onClose, onUpdate, onDelete }: TaskModalProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [assigneeId, setAssigneeId] = useState(task.assignee_id || "");
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getComments(task.id).then(({ comments }) => setComments(comments));
  }, [task.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { task: updated } = await api.updateTask(task.id, {
        title,
        description,
        assigneeId: assigneeId || null,
      });
      onUpdate(updated);
    } finally {
      setSaving(false);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    const { comment } = await api.addComment(task.id, newComment);
    setComments((prev) => [...prev, comment]);
    setNewComment("");
  };

  const handleDelete = async () => {
    if (!confirm("Delete this task?")) return;
    await api.deleteTask(task.id);
    onDelete(task.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl">
        <div className="p-6 border-b border-slate-800 flex items-start justify-between gap-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleSave}
            className="text-xl font-semibold bg-transparent border-none focus:outline-none focus:ring-0 w-full"
          />
          <button onClick={onClose} className="text-slate-400 hover:text-white shrink-0">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5">
          <label className="block">
            <span className="text-sm text-slate-400">Description</span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={handleSave}
              rows={3}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:outline-none resize-none text-sm"
            />
          </label>

          <label className="block">
            <span className="text-sm text-slate-400">Assign to</span>
            <select
              value={assigneeId}
              onChange={(e) => {
                setAssigneeId(e.target.value);
                api
                  .updateTask(task.id, { assigneeId: e.target.value || null })
                  .then(({ task: updated }) => onUpdate(updated));
              }}
              className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <div>
            <h3 className="text-sm font-medium text-slate-400 mb-3">
              Comments ({comments.length})
            </h3>
            <div className="space-y-3 mb-4 max-h-48 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="bg-slate-800/50 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-indigo-300">{c.user_name}</span>
                    <span className="text-xs text-slate-500">
                      {new Date(c.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm">{c.content}</p>
                </div>
              ))}
              {comments.length === 0 && (
                <p className="text-sm text-slate-500">No comments yet. Start the conversation!</p>
              )}
            </div>
            <form onSubmit={handleComment} className="flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium"
              >
                Send
              </button>
            </form>
          </div>

          {task.created_by === user?.id && (
            <button
              onClick={handleDelete}
              className="text-sm text-red-400 hover:text-red-300"
            >
              Delete task
            </button>
          )}
          {saving && <p className="text-xs text-slate-500">Saving...</p>}
        </div>
      </div>
    </div>
  );
}
