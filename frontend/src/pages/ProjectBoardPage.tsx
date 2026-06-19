import { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Column, Member, Task } from "../types";
import { useSocket } from "../context/SocketContext";
import TaskCard from "../components/TaskCard";
import TaskModal from "../components/TaskModal";

export default function ProjectBoardPage() {
  const { id } = useParams<{ id: string }>();
  const { socket, joinProject, leaveProject } = useSocket();
  const [projectName, setProjectName] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTaskColumn, setNewTaskColumn] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberError, setMemberError] = useState("");

  const loadProject = useCallback(async () => {
    if (!id) return;
    const data = await api.getProject(id);
    setProjectName(data.project.name);
    setMembers(data.members);
    setColumns(data.columns);
    setTasks(data.tasks);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    if (!id) return;
    joinProject(id);
    return () => leaveProject(id);
  }, [id, joinProject, leaveProject]);

  useEffect(() => {
    if (!socket || !id) return;

    const onTaskCreated = ({ task }: { task: Task }) => {
      setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev : [...prev, task]));
    };
    const onTaskUpdated = ({ task }: { task: Task }) => {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      setSelectedTask((prev) => (prev?.id === task.id ? task : prev));
    };
    const onTaskDeleted = ({ taskId }: { taskId: string }) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setSelectedTask((prev) => (prev?.id === taskId ? null : prev));
    };
    const onCommentCreated = ({ taskId, comment }: { taskId: string; comment: unknown }) => {
      if (selectedTask?.id === taskId) {
        /* TaskModal loads its own comments; real-time refresh handled there via re-open */
      }
      void comment;
    };

    socket.on("task:created", onTaskCreated);
    socket.on("task:updated", onTaskUpdated);
    socket.on("task:deleted", onTaskDeleted);
    socket.on("comment:created", onCommentCreated);
    socket.on("member:added", () => loadProject());

    return () => {
      socket.off("task:created", onTaskCreated);
      socket.off("task:updated", onTaskUpdated);
      socket.off("task:deleted", onTaskDeleted);
      socket.off("comment:created", onCommentCreated);
      socket.off("member:added", () => loadProject());
    };
  }, [socket, id, loadProject, selectedTask?.id]);

  const handleCreateTask = async (columnId: string) => {
    if (!newTaskTitle.trim() || !id) return;
    const { task } = await api.createTask({
      columnId,
      projectId: id,
      title: newTaskTitle,
    });
    setTasks((prev) => [...prev, task]);
    setNewTaskTitle("");
    setNewTaskColumn(null);
  };

  const handleMoveTask = async (taskId: string, columnId: string) => {
    const { task } = await api.updateTask(taskId, { columnId });
    setTasks((prev) => prev.map((t) => (t.id === taskId ? task : t)));
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !memberEmail.trim()) return;
    setMemberError("");
    try {
      const { member } = await api.addMember(id, memberEmail.trim());
      setMembers((prev) => [...prev, { ...member, role: "member" }]);
      setMemberEmail("");
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : "Failed to add member");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading board...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="text-slate-400 hover:text-white shrink-0">
              ← Back
            </Link>
            <h1 className="font-semibold text-lg truncate">{projectName}</h1>
          </div>
          <form onSubmit={handleAddMember} className="flex items-center gap-2 shrink-0">
            <input
              type="email"
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="Add member by email"
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-sm w-48 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm"
            >
              Invite
            </button>
          </form>
        </div>
        {memberError && (
          <p className="px-4 pb-2 text-sm text-red-400">{memberError}</p>
        )}
      </header>

      <div className="flex-1 overflow-x-auto p-4">
        <div className="flex gap-4 min-h-[calc(100vh-80px)]">
          {columns.map((column) => {
            const columnTasks = tasks
              .filter((t) => t.column_id === column.id)
              .sort((a, b) => a.position - b.position);

            return (
              <div
                key={column.id}
                className="w-72 shrink-0 flex flex-col bg-slate-900/50 rounded-xl border border-slate-800"
              >
                <div className="p-3 border-b border-slate-800">
                  <h2 className="font-medium text-sm text-slate-300">
                    {column.title}
                    <span className="ml-2 text-slate-500">({columnTasks.length})</span>
                  </h2>
                </div>
                <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      members={members}
                      columns={columns}
                      onClick={() => setSelectedTask(task)}
                      onMove={(colId) => handleMoveTask(task.id, colId)}
                    />
                  ))}
                </div>
                <div className="p-2 border-t border-slate-800">
                  {newTaskColumn === column.id ? (
                    <div className="space-y-2">
                      <input
                        autoFocus
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleCreateTask(column.id);
                          if (e.key === "Escape") setNewTaskColumn(null);
                        }}
                        placeholder="Task title..."
                        className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleCreateTask(column.id)}
                          className="px-3 py-1 rounded bg-indigo-600 text-sm"
                        >
                          Add
                        </button>
                        <button
                          onClick={() => setNewTaskColumn(null)}
                          className="px-3 py-1 text-sm text-slate-400"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setNewTaskColumn(column.id)}
                      className="w-full py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                    >
                      + Add task
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedTask && (
        <TaskModal
          task={selectedTask}
          members={members}
          onClose={() => setSelectedTask(null)}
          onUpdate={(updated) => {
            setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
            setSelectedTask(updated);
          }}
          onDelete={(taskId) => {
            setTasks((prev) => prev.filter((t) => t.id !== taskId));
          }}
        />
      )}
    </div>
  );
}
