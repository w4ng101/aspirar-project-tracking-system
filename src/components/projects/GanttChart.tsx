'use client';

import type { Phase } from '@/types';
import { phaseDelayStatus, delayColor, delayLabel } from '@/lib/progress';

interface Props {
  phases: Phase[];
  projectStart: string | null;
  projectEnd: string | null;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

/** Returns a position (0-100 %) and width on the timeline ruler */
function barGeometry(
  winStart: Date,
  totalMs: number,
  start: string | null,
  end: string | null,
): { left: number; width: number } | null {
  if (!start || !end) return null;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (e <= s || totalMs <= 0) return null;

  const left  = Math.round(clamp(((s - winStart.getTime()) / totalMs) * 100, 0, 100) * 100) / 100;
  const right = Math.round(clamp(((e - winStart.getTime()) / totalMs) * 100, 0, 100) * 100) / 100;
  const width = Math.round((right - left) * 100) / 100;
  if (width <= 0) return null;

  return { left, width };
}

function fmtMonth(ts: number) {
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export default function GanttChart({ phases, projectStart, projectEnd }: Props) {
  // Compute overall timeline window from all phase dates + project dates
  const allDates: number[] = [];
  if (projectStart) allDates.push(new Date(projectStart).getTime());
  if (projectEnd)   allDates.push(new Date(projectEnd).getTime());
  phases.forEach((p) => {
    if (p.planned_start) allDates.push(new Date(p.planned_start).getTime());
    if (p.planned_end)   allDates.push(new Date(p.planned_end).getTime());
    if (p.actual_start)  allDates.push(new Date(p.actual_start).getTime());
    if (p.actual_end)    allDates.push(new Date(p.actual_end).getTime());
  });

  if (allDates.length < 2) {
    return (
      <div className="py-8 text-center text-sm text-gray-400">
        Add planned start / end dates to phases to see the Gantt timeline.
      </div>
    );
  }

  const minTs = Math.min(...allDates) - 7 * 24 * 60 * 60 * 1000; // 1-week pad
  const maxTs = Math.max(...allDates) + 7 * 24 * 60 * 60 * 1000;
  const totalMs = maxTs - minTs;
  const winStart = new Date(minTs);

  // Build 6 tick marks
  const ticks = Array.from({ length: 7 }, (_, i) => minTs + (totalMs / 6) * i);

  // Today's position
  const todayPct = Math.round(clamp(((Date.now() - minTs) / totalMs) * 100, 0, 100) * 100) / 100;

  return (
    <div className="card p-5 overflow-x-auto">
      <h3 className="font-semibold text-gray-900 text-sm mb-4">
        Planned vs Actual Timeline
      </h3>

      {/* Ruler */}
      <div className="relative mb-1 ml-36">
        <div className="flex justify-between">
          {ticks.map((ts) => (
            <span key={ts} className="text-xs text-gray-400">{fmtMonth(ts)}</span>
          ))}
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-3">
        {phases.map((phase) => {
          const plannedBar = barGeometry(winStart, totalMs, phase.planned_start, phase.planned_end);
          const actualBar  = barGeometry(winStart, totalMs, phase.actual_start, phase.actual_end);
          const delay      = phaseDelayStatus(phase.progress, phase.planned_start, phase.planned_end);

          return (
            <div key={phase.id} className="flex items-start gap-2">
              {/* Phase label */}
              <div className="w-36 shrink-0 pt-1">
                <p className="text-xs font-semibold text-gray-700 truncate">{phase.name}</p>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${delayColor(delay)}`}>
                  {delayLabel(delay)}
                </span>
              </div>

              {/* Bar area */}
              <div className="flex-1 relative">
                {/* Grid lines */}
                <div className="absolute inset-0 flex">
                  {ticks.map((ts) => (
                    <div key={ts} className="flex-1 border-l border-gray-100" />
                  ))}
                </div>

                {/* Planned bar */}
                <div className="relative h-5 rounded mb-1 bg-transparent">
                  {plannedBar && (
                    <div
                      className="absolute h-full rounded bg-blue-200 border border-blue-300"
                      style={{ left: `${plannedBar.left}%`, width: `${plannedBar.width}%` }}
                      title={`Planned: ${phase.planned_start} to ${phase.planned_end}`}
                    >
                      <div
                        className="h-full rounded-l bg-blue-500 opacity-70"
                        style={{ width: `${phase.progress}%` }}
                      />
                    </div>
                  )}
                  {!plannedBar && (
                    <div className="h-full flex items-center">
                      <span className="text-xs text-gray-300 ml-1 italic">no planned dates</span>
                    </div>
                  )}
                </div>

                {/* Actual bar */}
                <div className="relative h-3 rounded bg-transparent">
                  {actualBar && (
                    <div
                      className="absolute h-full rounded bg-emerald-200 border border-emerald-400"
                      style={{ left: `${actualBar.left}%`, width: `${actualBar.width}%` }}
                      title={`Actual: ${phase.actual_start} to ${phase.actual_end}`}
                    >
                      <div className="h-full w-full rounded bg-emerald-500 opacity-80" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Today marker (absolute over the bar area, needs positioning trick) */}
      <div className="relative mt-1 ml-36">
        <div
          className="absolute top-0 bottom-0 w-px bg-red-400 opacity-60"
          style={{ left: `${todayPct}%` }}
          suppressHydrationWarning
        />
        <div
          className="absolute -top-1 text-xs text-red-500 font-semibold -translate-x-1/2"
          style={{ left: `${todayPct}%` }}
          suppressHydrationWarning
        >
          Today
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 mt-6 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-6 h-3 rounded bg-blue-300 border border-blue-400" />
          Planned (fill = progress)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-6 h-3 rounded bg-emerald-400" />
          Actual
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-px h-4 bg-red-400" />
          Today
        </span>
      </div>
    </div>
  );
}
