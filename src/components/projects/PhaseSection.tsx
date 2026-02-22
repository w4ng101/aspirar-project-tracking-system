'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { canEditTaskProgress } from '@/lib/roles';
import { progressColor, statusColor, formatCurrency } from '@/lib/progress';
import type { Phase, Task } from '@/types';
import { Plus, ChevronDown, ChevronRight, Trash2, Calendar } from 'lucide-react';

interface Props {
  projectId: string;
  phases: Phase[];
  phase?: Phase;
  showAddForm?: boolean;
  role?: string;
}

function fmt(date: string | null | undefined) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
}

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed',   label: 'Completed'   },
  { value: 'blocked',     label: 'Blocked'      },
] as const;

export default function PhaseSection({ projectId, phases, phase, showAddForm, role }: Props) {
  const isSuperAdmin = canEditTaskProgress(role);
  const router = useRouter();
  const [expanded, setExpanded] = useState(true);
  const [addingPhase, setAddingPhase] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [loading, setLoading] = useState(false);
  // Track which task is being inline-edited (progress or status)
  const [editTaskId, setEditTaskId] = useState<string | null>(null);
  const [editProgress, setEditProgress] = useState(0);
  const [editStatus, setEditStatus] = useState('not_started');

  // --- ADD PHASE ---
  async function handleAddPhase(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = e.currentTarget;
    const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement)?.value || null;
    const data = {
      project_id: projectId,
      name: val('name') as string,
      weight: parseFloat((form.elements.namedItem('weight') as HTMLInputElement).value) || 1,
      planned_start: val('planned_start'),
      planned_end: val('planned_end'),
    };
    const res = await fetch('/api/phases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setLoading(false);
    if (res.ok) { setAddingPhase(false); router.refresh(); }
  }

  // --- ADD TASK ---
  async function handleAddTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!phase) return;
    setLoading(true);
    const form = e.currentTarget;
    const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement)?.value || null;
    const data = {
      phase_id: phase.id,
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      weight: parseFloat((form.elements.namedItem('weight') as HTMLInputElement).value) || 1,
      assigned_to: val('assigned_to'),
      notes: val('notes'),
      budget: val('budget'),
      planned_start: val('planned_start'),
      planned_end: val('planned_end'),
    };
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    setLoading(false);
    if (res.ok) { setAddingTask(false); router.refresh(); }
  }

  // --- SAVE TASK INLINE EDIT ---
  async function saveTaskEdit(taskId: string) {
    await fetch(`/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress: editProgress, status: editStatus }),
    });
    setEditTaskId(null);
    router.refresh();
  }

  function startEdit(task: Task) {
    setEditTaskId(task.id);
    setEditProgress(task.progress);
    setEditStatus(task.status);
  }

  // --- DELETE ---
  async function handleDeleteTask(taskId: string) {
    if (!confirm('Delete this task?')) return;
    await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
    router.refresh();
  }

  async function handleDeletePhase() {
    if (!phase) return;
    if (!confirm('Delete this phase and all its tasks?')) return;
    await fetch(`/api/phases/${phase.id}`, { method: 'DELETE' });
    router.refresh();
  }

  // --- showAddForm: "Add Phase" panel only ---
  if (showAddForm && !phase) {
    return (
      <div>
        {addingPhase ? (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">New Phase</h3>
            <form onSubmit={handleAddPhase} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">Phase Name *</label>
                  <input name="name" required className="input" placeholder="e.g. Foundation" />
                </div>
                <div>
                  <label className="label">Weight (%)</label>
                  <input name="weight" type="number" min="0.1" step="0.1" defaultValue="20" className="input" />
                </div>
                <div />
                <div>
                  <label className="label">Planned Start</label>
                  <input name="planned_start" type="date" className="input" />
                </div>
                <div>
                  <label className="label">Planned End</label>
                  <input name="planned_end" type="date" className="input" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={loading} className="btn-primary text-xs !py-1.5">
                  {loading ? 'Adding...' : 'Add Phase'}
                </button>
                <button type="button" onClick={() => setAddingPhase(false)} className="btn-secondary text-xs !py-1.5">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        ) : (
          <button onClick={() => setAddingPhase(true)} className="btn-secondary text-sm">
            <Plus className="h-4 w-4" /> Add Phase
          </button>
        )}
      </div>
    );
  }

  if (!phase) return null;

    const tasks: Task[] = (phase as any).tasks ?? [];
  const hasBudgets = tasks.some((t) => t.budget && t.budget > 0);

  return (
    <div className="card overflow-hidden">
      {/* Phase header */}
      <div
        className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50 select-none"
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded
          ? <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />
          : <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />}

        {/* Name + date meta */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900">{phase.name}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-0.5">
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Planned: {fmt(phase.planned_start)} to {fmt(phase.planned_end)}
            </span>
            {(phase.actual_start || phase.actual_end) && (
              <span className="text-xs text-emerald-600 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Actual: {fmt(phase.actual_start)} to {fmt(phase.actual_end)}
              </span>
            )}
          </div>
        </div>

        {/* Weight + progress */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-center hidden sm:block">
            <p className="text-xs text-gray-400">Weight</p>
            <p className="text-sm font-bold text-gray-700">{phase.weight}%</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-400">Progress</p>
            <p className="text-sm font-bold text-gray-900">{Math.round(phase.progress)}%</p>
          </div>
          <div className="w-24 h-2 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${progressColor(phase.progress)}`}
              style={{ width: `${phase.progress}%` }}
            />
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); handleDeletePhase(); }}
            className="p-1.5 rounded-lg text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Task table */}
      {expanded && (
        <div className="border-t border-gray-100">
          {tasks.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left">
                    <th className="px-5 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Task</th>
                    <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center w-20">Weight %</th>
                    <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center w-32">Status</th>
                    <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide text-center w-40">Progress %</th>
                    {hasBudgets && <th className="px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide text-right w-36">Budget / EV</th>}
                    <th className="px-3 py-2.5 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {tasks.map((task) => {
                    const isEditing = editTaskId === task.id;
                    return (
                      <tr key={task.id} className="hover:bg-gray-50 group">
                        {/* Task name */}
                        <td className="px-5 py-3">
                          <p className="font-medium text-gray-800">{task.name}</p>
                          {task.assigned_to && (
                            <p className="text-xs text-gray-400 mt-0.5">@{task.assigned_to}</p>
                          )}
                          {task.notes && (
                            <p className="text-xs text-gray-400 italic mt-0.5">{task.notes}</p>
                          )}
                        </td>

                        {/* Weight */}
                        <td className="px-3 py-3 text-center">
                          <span className="text-sm font-semibold text-gray-700">{task.weight}%</span>
                        </td>

                        {/* Status */}
                        <td className="px-3 py-3 text-center">
                          {isEditing ? (
                            <select
                              value={editStatus}
                              onChange={(e) => setEditStatus(e.target.value)}
                              className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {STATUS_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                              ))}
                            </select>
                          ) : (
                            <button
                              onClick={isSuperAdmin ? () => startEdit(task) : undefined}
                              className={`badge text-xs ${isSuperAdmin ? 'cursor-pointer hover:opacity-80' : 'cursor-default'} ${statusColor(task.status)}`}
                            >
                              {task.status.replace('_', ' ')}
                            </button>
                          )}
                        </td>

                        {/* Progress */}
                        <td className="px-3 py-3">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={editProgress}
                                onChange={(e) => setEditProgress(Number(e.target.value))}
                                className="flex-1 accent-blue-600"
                              />
                              <span className="text-xs text-gray-700 w-8 text-right font-semibold">
                                {editProgress}%
                              </span>
                            </div>
                          ) : (
                            <button
                              onClick={isSuperAdmin ? () => startEdit(task) : undefined}
                              className={`w-full flex items-center gap-2 ${isSuperAdmin ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'}`}
                            >
                              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${progressColor(task.progress)}`}
                                  style={{ width: `${task.progress}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-gray-700 w-8 shrink-0 text-right">
                                {task.progress}%
                              </span>
                            </button>
                          )}
                        </td>

                        {/* Budget + EV */}
                        {hasBudgets && (
                          <td className="px-3 py-3 text-right">
                            {task.budget ? (
                              <div>
                                <p className="text-xs font-semibold text-gray-700">{formatCurrency(task.budget)}</p>
                                <p className="text-xs text-blue-600">EV: {formatCurrency((task.progress / 100) * task.budget)}</p>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-300">—</span>
                            )}
                          </td>
                        )}

                        {/* Actions */}
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={() => saveTaskEdit(task.id)}
                                  className="px-2 py-1 rounded text-xs bg-blue-600 text-white hover:bg-blue-700 font-medium"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditTaskId(null)}
                                  className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-600 hover:bg-gray-200 font-medium"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleDeleteTask(task.id)}
                                className="p-1.5 rounded-lg text-gray-300 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tasks.length === 0 && !addingTask && (
            <p className="text-xs text-gray-400 px-5 py-4">No tasks yet - add one below.</p>
          )}

          {/* Add task row */}
          <div className="px-5 py-3 border-t border-gray-50">
            {addingTask ? (
              <form onSubmit={handleAddTask} className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="col-span-2">
                    <label className="label text-xs">Task Name *</label>
                    <input name="name" required className="input text-sm !py-1.5" placeholder="Task name" />
                  </div>
                  <div>
                    <label className="label text-xs">Weight (%)</label>
                    <input name="weight" type="number" min="0.1" step="0.1" defaultValue="1" className="input text-sm !py-1.5" />
                  </div>
                  <div>
                    <label className="label text-xs">Assigned To</label>
                    <input name="assigned_to" className="input text-sm !py-1.5" placeholder="Name" />
                  </div>
                  <div>
                    <label className="label text-xs">Budget (&#8369;)</label>
                    <input name="budget" type="number" min="0" step="0.01" className="input text-sm !py-1.5" placeholder="0" />
                  </div>
                  <div>
                    <label className="label text-xs">Planned Start</label>
                    <input name="planned_start" type="date" className="input text-sm !py-1.5" />
                  </div>
                  <div>
                    <label className="label text-xs">Planned End</label>
                    <input name="planned_end" type="date" className="input text-sm !py-1.5" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label text-xs">Notes (optional)</label>
                    <input name="notes" className="input text-sm !py-1.5" placeholder="Any notes..." />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={loading} className="btn-primary text-xs !py-1.5">
                    {loading ? 'Adding...' : 'Add Task'}
                  </button>
                  <button type="button" onClick={() => setAddingTask(false)} className="btn-secondary text-xs !py-1.5">
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setAddingTask(true)}
                className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add Task
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

