import { Member, Task } from "../types";

interface TaskCardProps {
  task: Task;
  members: Member[];
  onClick: () => void;
  onMove: (columnId: string) => void;
  columns: { id: string; title: string }[];
}

export default function TaskCard({ task, onClick, onMove, columns }: TaskCardProps) {
  return (
    <div
      className="bg-slate-800/80 border border-slate-700/50 rounded-lg p-3 cursor-pointer hover:border-indigo-500/40 hover:shadow-md transition group"
      onClick={onClick}
    >
      <p className="font-medium text-sm leading-snug">{task.title}</p>
      {task.description && (
        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{task.description}</p>
      )}
      {task.assignee_name && (
        <div className="mt-2 flex items-center gap-1.5">
          <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-300 text-xs flex items-center justify-center font-medium">
            {task.assignee_name.charAt(0).toUpperCase()}
          </span>
          <span className="text-xs text-slate-400">{task.assignee_name}</span>
        </div>
      )}
      <select
        className="mt-2 w-full text-xs bg-slate-900 border border-slate-700 rounded px-2 py-1 opacity-0 group-hover:opacity-100 transition"
        value={task.column_id}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          e.stopPropagation();
          onMove(e.target.value);
        }}
      >
        {columns.map((col) => (
          <option key={col.id} value={col.id}>
            Move to {col.title}
          </option>
        ))}
      </select>
    </div>
  );
}
