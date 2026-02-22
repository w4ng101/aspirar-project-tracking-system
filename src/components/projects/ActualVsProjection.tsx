'use client';

import type { Project, Phase, ProgressSnapshot } from '@/types';
import { progressColor, computeEVM, evmIndicatorColor } from '@/lib/progress';

interface Props {
  project: Project;
  phases: Phase[];
  snapshots: ProgressSnapshot[];
}

// --- SVG Chart helpers ---
const W = 620;
const H = 200;
const PAD = { top: 16, right: 24, bottom: 36, left: 44 };
const CW = W - PAD.left - PAD.right;
const CH = H - PAD.top - PAD.bottom;

function dateToX(ts: number, minTs: number, maxTs: number): number {
  if (maxTs === minTs) return PAD.left;
  return PAD.left + ((ts - minTs) / (maxTs - minTs)) * CW;
}

function pctToY(pct: number): number {
  return PAD.top + (1 - pct / 100) * CH;
}

function formatDateShort(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
}

// --- Main Component ------------------------------------------------------------
export default function ActualVsProjection({ project, phases, snapshots }: Props) {
  const today = new Date();
  const todayTs = today.getTime();

  const startTs = project.start_date ? new Date(project.start_date).getTime() : todayTs - 30 * 86400000;
  const projEndTs = project.projected_end ? new Date(project.projected_end).getTime() : startTs + 180 * 86400000;
  const lastSnap = snapshots.length ? new Date(snapshots[snapshots.length - 1].snapshot_date).getTime() : todayTs;
  const maxTs = Math.max(projEndTs, todayTs, lastSnap) + 86400000 * 3;

  // Planned line: linear 0% at start - 100% at projected_end
  const duration = projEndTs - startTs;
  const plannedNow = duration > 0 ? Math.min(100, Math.max(0, ((todayTs - startTs) / duration) * 100)) : 0;
  const actualNow = project.overall_progress;
  const variance = actualNow - plannedNow;

  // Build actual polyline from snapshots + current value
  const actualPoints: { ts: number; pct: number }[] = [
    ...(project.start_date ? [{ ts: startTs, pct: 0 }] : []),
    ...snapshots.map((s) => ({ ts: new Date(s.snapshot_date).getTime(), pct: s.progress })),
  ];
  if (actualPoints.length === 0 || actualPoints[actualPoints.length - 1].ts < todayTs - 86400000) {
    actualPoints.push({ ts: todayTs, pct: actualNow });
  }

  // Polyline paths
  function toPoints(pts: { ts: number; pct: number }[]) {
    return pts.map((p) => `${dateToX(p.ts, startTs, maxTs)},${pctToY(p.pct)}`).join(' ');
  }

  const plannedPts = [
    { ts: startTs, pct: 0 },
    { ts: projEndTs, pct: 100 },
  ];
  const plannedPolyline = toPoints(plannedPts);
  const actualPolyline = toPoints(actualPoints);

  // Today x
  const todayX = dateToX(todayTs, startTs, maxTs);

  // Y-axis labels: 0, 25, 50, 75, 100
  const yLabels = [0, 25, 50, 75, 100];

  // X-axis ticks: start, today, projected end
  const xTicks = [
    { ts: startTs, label: project.start_date ? formatDateShort(new Date(project.start_date)) : 'Start' },
    ...(Math.abs(todayTs - startTs) > 7 * 86400000 && Math.abs(todayTs - projEndTs) > 7 * 86400000
      ? [{ ts: todayTs, label: 'Today' }]
      : []),
    { ts: projEndTs, label: project.projected_end ? formatDateShort(new Date(project.projected_end)) : 'End' },
  ];

  // Variance badge color
  const varColor = variance >= 0 ? 'text-green-700 bg-green-50 border-green-200' : variance >= -10 ? 'text-yellow-700 bg-yellow-50 border-yellow-200' : 'text-red-700 bg-red-50 border-red-200';
  const varLabel = variance >= 0 ? `+${variance.toFixed(1)}% Ahead` : `${variance.toFixed(1)}% Behind`;

  // EVM at project level
  const bac = project.budget ?? 0;
  const ac  = project.budget_used ?? 0;
  const evm = bac > 0 ? computeEVM(bac, ac, actualNow, plannedNow, phases) : null;

  return (
    <div className="space-y-6">
      {/* -- KPI row -- */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <KpiBox label="Planned (Today)" value={`${plannedNow.toFixed(1)}%`} color="text-blue-600" />
        <KpiBox label="Actual Progress" value={`${actualNow.toFixed(1)}%`} color={progressColor(actualNow).replace('bg-', 'text-')} />
        <KpiBox label="Variance" value={varLabel} className={varColor} border />
        <KpiBox
          label="SPI"
          value={evm?.spi != null ? evm.spi.toFixed(2) : '—'}
          className={evm?.spi != null ? (evm.spi >= 1 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : evm.spi >= 0.9 ? 'text-yellow-700 bg-yellow-50 border-yellow-200' : 'text-red-700 bg-red-50 border-red-200') : ''}
          color={evmIndicatorColor(evm?.spi ?? null)}
          border
        />
        <KpiBox
          label="CPI"
          value={evm?.cpi != null ? evm.cpi.toFixed(2) : '—'}
          className={evm?.cpi != null ? (evm.cpi >= 1 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : evm.cpi >= 0.9 ? 'text-yellow-700 bg-yellow-50 border-yellow-200' : 'text-red-700 bg-red-50 border-red-200') : ''}
          color={evmIndicatorColor(evm?.cpi ?? null)}
          border
        />
        <KpiBox
          label="Projected Completion"
          value={
            project.actual_completion
              ? new Date(project.actual_completion).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : project.projected_end
              ? new Date(project.projected_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : '-'
          }
          color="text-gray-700"
        />
      </div>

      {/* -- SVG Progress Chart -- */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          Progress: Planned vs Actual
          <span className="text-xs font-normal text-gray-400">({snapshots.length} snapshot{snapshots.length !== 1 ? 's' : ''} recorded)</span>
        </h3>

        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[320px]" style={{ maxHeight: 220 }}>
            {/* Grid lines */}
            {yLabels.map((y) => (
              <line
                key={y}
                x1={PAD.left}
                x2={W - PAD.right}
                y1={pctToY(y)}
                y2={pctToY(y)}
                stroke="#f3f4f6"
                strokeWidth={1}
              />
            ))}

            {/* Y-axis labels */}
            {yLabels.map((y) => (
              <text key={y} x={PAD.left - 6} y={pctToY(y) + 4} textAnchor="end" fontSize={10} fill="#9ca3af">
                {y}%
              </text>
            ))}

            {/* Today vertical marker */}
            <line x1={todayX} x2={todayX} y1={PAD.top} y2={H - PAD.bottom} stroke="#6366f1" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={todayX + 3} y={PAD.top + 10} fontSize={9} fill="#6366f1" fontWeight="600">
              TODAY
            </text>

            {/* Planned line (dashed blue) */}
            <polyline
              points={plannedPolyline}
              fill="none"
              stroke="#3b82f6"
              strokeWidth={2}
              strokeDasharray="6 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Actual line (solid) */}
            <polyline
              points={actualPolyline}
              fill="none"
              stroke="#10b981"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Actual dots */}
            {actualPoints.map((pt, i) => (
              <circle
                key={i}
                cx={dateToX(pt.ts, startTs, maxTs)}
                cy={pctToY(pt.pct)}
                r={3}
                fill={i === actualPoints.length - 1 ? '#10b981' : '#d1fae5'}
                stroke="#10b981"
                strokeWidth={1.5}
              />
            ))}

            {/* X-axis ticks */}
            {xTicks.map(({ ts, label }) => (
              <g key={ts}>
                <line x1={dateToX(ts, startTs, maxTs)} x2={dateToX(ts, startTs, maxTs)} y1={H - PAD.bottom} y2={H - PAD.bottom + 4} stroke="#d1d5db" />
                <text x={dateToX(ts, startTs, maxTs)} y={H - 4} textAnchor="middle" fontSize={9} fill="#9ca3af">
                  {label}
                </text>
              </g>
            ))}

            {/* X-axis line */}
            <line x1={PAD.left} x2={W - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} stroke="#e5e7eb" />
          </svg>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-5 mt-3 text-xs text-gray-500">
          <span className="flex items-center gap-1.5">
            <svg width="24" height="10"><line x1="0" y1="5" x2="24" y2="5" stroke="#3b82f6" strokeWidth="2" strokeDasharray="5 3" /></svg>
            Planned (linear baseline)
          </span>
          <span className="flex items-center gap-1.5">
            <svg width="24" height="10"><line x1="0" y1="5" x2="24" y2="5" stroke="#10b981" strokeWidth="2.5" /></svg>
            Actual progress
          </span>
          <span className="flex items-center gap-1.5">
            <svg width="14" height="10"><line x1="7" y1="0" x2="7" y2="10" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="3 2" /></svg>
            Today
          </span>
        </div>
      </div>

      {/* -- Phase comparison table -- */}
      {phases.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">Phase: Planned vs Actual</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-2 text-left font-semibold">Phase</th>
                  <th className="px-4 py-2 text-left font-semibold">Planned Start</th>
                  <th className="px-4 py-2 text-left font-semibold">Planned End</th>
                  <th className="px-4 py-2 text-left font-semibold">Actual Start</th>
                  <th className="px-4 py-2 text-left font-semibold">Actual End</th>
                  <th className="px-4 py-2 text-right font-semibold">Progress</th>
                  <th className="px-4 py-2 text-right font-semibold">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {phases.map((ph) => {
                  const isLate =
                    ph.planned_end &&
                    ph.progress < 100 &&
                    new Date(ph.planned_end) < today;
                  return (
                    <tr key={ph.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-800">{ph.name}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {ph.planned_start ? new Date(ph.planned_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                      </td>
                      <td className={`px-4 py-3 ${isLate ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
                        {ph.planned_end ? new Date(ph.planned_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                        {isLate && <span className="ml-1 text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">LATE</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {ph.actual_start ? new Date(ph.actual_start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        {ph.actual_end ? new Date(ph.actual_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ph.progress >= 100 ? <span className="text-green-600 font-medium">Done</span> : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-20 h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${progressColor(ph.progress)}`}
                              style={{ width: `${ph.progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-gray-700 shrink-0 w-8 text-right">{Math.round(ph.progress)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-500">{ph.weight}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// --- KPI Box ------------------------------------------------------------------
function KpiBox({
  label,
  value,
  color = 'text-gray-900',
  className,
  border,
}: {
  label: string;
  value: string;
  color?: string;
  className?: string;
  border?: boolean;
}) {
  return (
    <div className={`card p-4 ${border ? `border ${className}` : ''}`}>
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
    </div>
  );
}
