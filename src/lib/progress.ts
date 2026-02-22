import type { Task, Phase, DelayStatus, ForecastResult, ProgressSnapshot, EVMResult } from '@/types';

/**
 * Calculate weighted progress for a collection of tasks.
 * Each task contributes: (task.weight / totalWeight) * task.progress
 */
export function calculateTaskProgress(tasks: Task[]): number {
  if (!tasks.length) return 0;

  const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0);
  if (totalWeight === 0) return 0;

  const weighted = tasks.reduce((sum, t) => {
    return sum + (t.weight / totalWeight) * t.progress;
  }, 0);

  return parseFloat(weighted.toFixed(2));
}

/**
 * Phase progress is the weighted progress of its tasks.
 */
export function calculatePhaseProgress(tasks: Task[]): number {
  return calculateTaskProgress(tasks);
}

/**
 * Project overall progress is the weighted average of its phases.
 * Each phase.weight represents its relative importance.
 */
export function calculateProjectProgress(phases: Phase[]): number {
  if (!phases.length) return 0;

  const totalWeight = phases.reduce((sum, p) => sum + p.weight, 0);
  if (totalWeight === 0) return 0;

  const weighted = phases.reduce((sum, p) => {
    return sum + (p.weight / totalWeight) * p.progress;
  }, 0);

  return parseFloat(weighted.toFixed(2));
}

/**
 * Returns a Tailwind colour class based on progress value.
 */
export function progressColor(progress: number): string {
  if (progress >= 100) return 'bg-green-500';
  if (progress >= 75) return 'bg-blue-500';
  if (progress >= 50) return 'bg-yellow-500';
  if (progress >= 25) return 'bg-orange-500';
  return 'bg-red-500';
}

/**
 * Returns a status badge colour class.
 */
export function statusColor(status: string): string {
  const map: Record<string, string> = {
    planning: 'bg-gray-100 text-gray-700',
    active: 'bg-blue-100 text-blue-700',
    on_hold: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
    not_started: 'bg-gray-100 text-gray-600',
    in_progress: 'bg-blue-100 text-blue-700',
    blocked: 'bg-red-100 text-red-700',
  };
  return map[status] ?? 'bg-gray-100 text-gray-700';
}

// --- Delay / Schedule helpers --------------------------------------------------

/**
 * Determine delay status for a phase or project by comparing planned end to today.
 * - on_track  : not yet past planned end OR progress - expected at this date
 * - at_risk   : within 10 % of planned duration remaining but behind schedule
 * - delayed   : past planned end and not yet 100 %
 */
export function phaseDelayStatus(
  progress: number,
  plannedStart: string | null,
  plannedEnd: string | null,
): DelayStatus {
  if (progress >= 100) return 'on_track';
  if (!plannedStart || !plannedEnd) return 'on_track';

  const now = Date.now();
  const start = new Date(plannedStart).getTime();
  const end = new Date(plannedEnd).getTime();

  if (now > end) return 'delayed';

  const totalMs = end - start;
  if (totalMs <= 0) return 'on_track';

  const elapsed = now - start;
  const expectedProgress = Math.min(100, (elapsed / totalMs) * 100);
  const gap = expectedProgress - progress;

  if (gap > 15) return 'delayed';
  if (gap > 5) return 'at_risk';
  return 'on_track';
}

/** Tailwind classes for each delay status */
export function delayColor(status: DelayStatus): string {
  if (status === 'on_track') return 'bg-green-100 text-green-700';
  if (status === 'at_risk')  return 'bg-yellow-100 text-yellow-700';
  return 'bg-red-100 text-red-700';
}

export function delayLabel(status: DelayStatus): string {
  if (status === 'on_track') return 'On Track';
  if (status === 'at_risk')  return 'At Risk';
  return 'Delayed';
}

// --- Forecast helpers ----------------------------------------------------------

/**
 * Compute forecast from a series of historical progress snapshots.
 * Snapshots must be ordered oldest - newest.
 */
export function calculateForecast(
  currentProgress: number,
  plannedEnd: string | null,
  snapshots: ProgressSnapshot[],
  startDate?: string | null,
): ForecastResult {
  const remaining = Math.max(0, 100 - currentProgress);

  // Average daily rate over all recorded snapshots (use last 14 for recency)
  let avgDailyRate = 0;
  const recent = snapshots.slice(-14);
  if (recent.length >= 2) {
    const first = recent[0];
    const last = recent[recent.length - 1];
    const daysDiff =
      (new Date(last.snapshot_date).getTime() - new Date(first.snapshot_date).getTime()) /
      (1000 * 60 * 60 * 24);
    const progressDiff = last.progress - first.progress;
    if (daysDiff > 0 && progressDiff > 0) {
      avgDailyRate = progressDiff / daysDiff;
    }
  }

  // Fallback: estimate rate from project start_date - today using current progress
  if (avgDailyRate === 0 && currentProgress > 0 && startDate) {
    const start = new Date(startDate).getTime();
    const now = Date.now();
    const daysSinceStart = (now - start) / (1000 * 60 * 60 * 24);
    if (daysSinceStart > 0) {
      avgDailyRate = currentProgress / daysSinceStart;
    }
  }

  const daysToComplete = avgDailyRate > 0 ? Math.ceil(remaining / avgDailyRate) : null;
  const forecastDate =
    daysToComplete !== null
      ? new Date(Date.now() + daysToComplete * 24 * 60 * 60 * 1000)
      : null;

  let delayStatus: DelayStatus = 'on_track';
  if (plannedEnd && forecastDate) {
    const planned = new Date(plannedEnd).getTime();
    const diff = forecastDate.getTime() - planned;
    if (diff > 7 * 24 * 60 * 60 * 1000) delayStatus = 'delayed';
    else if (diff > 0) delayStatus = 'at_risk';
  }

  return { remainingPct: remaining, avgDailyRate, daysToComplete, forecastDate, delayStatus };
}

// --- Budget helpers ------------------------------------------------------------

export function budgetUsedPct(budget: number | null, used: number | null): number {
  if (!budget || budget <= 0) return 0;
  return Math.min(100, parseFloat((((used ?? 0) / budget) * 100).toFixed(1)));
}

export function budgetStatusColor(pct: number): string {
  if (pct >= 100) return 'bg-red-500';
  if (pct >= 85)  return 'bg-orange-400';
  if (pct >= 65)  return 'bg-yellow-400';
  return 'bg-emerald-500';
}

export function formatCurrency(n: number | null | undefined): string {
  if (n == null) return '—';
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(n);
}

// --- EVM (Earned Value Management) -------------------------------------------

/**
 * Compute time-based planned progress % for use as PV baseline.
 * Returns 0-100 based on how far along the project timeline we are today.
 */
export function computePlannedPct(
  startDate: string | null,
  projectedEnd: string | null,
): number {
  if (!startDate || !projectedEnd) return 0;
  const start = new Date(startDate).getTime();
  const end   = new Date(projectedEnd).getTime();
  const now   = Date.now();
  if (end <= start) return 100;
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

/**
 * Compute full EVM metrics.
 *
 * Strategy:
 *   - If tasks have budget fields → compute EV and PV bottom-up per task.
 *   - Otherwise fall back to project-level: EV = actual% × BAC, PV = planned% × BAC.
 *
 * @param bac        Budget at Completion (project.budget)
 * @param ac         Actual Cost (project.budget_used)
 * @param actualPct  Overall progress % (0-100)
 * @param plannedPct Time-interpolated planned % (0-100), see computePlannedPct()
 * @param phases     Optional phase + task tree for per-task computation
 */
export function computeEVM(
  bac: number,
  ac: number,
  actualPct: number,
  plannedPct: number,
  phases?: Phase[],
): EVMResult {
  let ev = (actualPct / 100) * bac;
  let pv = (plannedPct / 100) * bac;

  if (phases) {
    const tasks = phases.flatMap((p) => p.tasks ?? []);
    const budgetedTasks = tasks.filter((t) => t.budget && t.budget > 0);

    if (budgetedTasks.length > 0) {
      const today = Date.now();

      ev = budgetedTasks.reduce((sum, t) => sum + (t.progress / 100) * (t.budget ?? 0), 0);

      pv = budgetedTasks.reduce((sum, t) => {
        if (t.planned_start && t.planned_end) {
          const s = new Date(t.planned_start).getTime();
          const e = new Date(t.planned_end).getTime();
          const tPv = e > s ? Math.min(100, Math.max(0, ((today - s) / (e - s)) * 100)) : 100;
          return sum + (tPv / 100) * (t.budget ?? 0);
        }
        // fallback: use project plannedPct for tasks without individual dates
        return sum + (plannedPct / 100) * (t.budget ?? 0);
      }, 0);
    }
  }

  const cpi = ac > 0 ? ev / ac : null;
  const spi = pv > 0 ? ev / pv : null;
  const eac = cpi && cpi > 0 ? bac / cpi : null;
  const etc = eac !== null ? eac - ac : null;
  const cv  = ev - ac;
  const sv  = ev - pv;

  return {
    bac, ev, pv, ac, cpi, spi, eac, etc, cv, sv,
    evPct: bac > 0 ? (ev / bac) * 100 : 0,
    pvPct: bac > 0 ? (pv / bac) * 100 : 0,
  };
}

/** Colour class for a CPI / SPI value */
export function evmIndicatorColor(value: number | null): string {
  if (value === null) return 'text-gray-400';
  if (value >= 1.0)   return 'text-emerald-600';
  if (value >= 0.9)   return 'text-yellow-600';
  return 'text-red-600';
}

export function evmBarColor(value: number | null): string {
  if (value === null) return 'bg-gray-300';
  if (value >= 1.0)   return 'bg-emerald-500';
  if (value >= 0.9)   return 'bg-yellow-400';
  return 'bg-red-500';
}

