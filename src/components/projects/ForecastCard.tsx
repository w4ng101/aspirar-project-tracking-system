import { TrendingUp, Calendar, Zap } from 'lucide-react';
import type { Project, ProgressSnapshot } from '@/types';
import { calculateForecast, progressColor } from '@/lib/progress';
import DelayBadge from './DelayBadge';

interface Props {
  project: Project;
  snapshots: ProgressSnapshot[];
}

function fmt(date: Date | null): string {
  if (!date) return 'Unknown';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ForecastCard({ project, snapshots }: Props) {
  const forecast = calculateForecast(
    project.overall_progress,
    project.projected_end,
    snapshots,
    project.start_date,
  );

  const plannedEndFmt = project.projected_end
    ? new Date(project.projected_end).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric',
      })
    : null;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="bg-blue-100 rounded-lg p-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <h3 className="font-semibold text-gray-900 text-sm">Completion Forecast</h3>
        </div>
        <DelayBadge status={forecast.delayStatus} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">Current Progress</p>
          <p className="mt-1 text-xl font-bold text-gray-900">
            {Math.round(project.overall_progress)}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">Remaining</p>
          <p className="mt-1 text-xl font-bold text-gray-900">
            {Math.round(forecast.remainingPct)}%
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">
            <span className="flex items-center gap-1">
              <Zap className="h-3 w-3" /> Daily Rate
            </span>
          </p>
          <p className="mt-1 text-xl font-bold text-gray-900">
            {forecast.avgDailyRate > 0
              ? `${forecast.avgDailyRate.toFixed(2)}%`
              : <span className="text-gray-400 text-base">No data</span>}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">Est. Days Left</p>
          <p className="mt-1 text-xl font-bold text-gray-900">
            {forecast.daysToComplete != null ? forecast.daysToComplete : '-'}
          </p>
        </div>
      </div>

      {/* Timeline comparison */}
      <div className="rounded-xl bg-gray-50 p-4 space-y-2.5">
        {plannedEndFmt && (
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-gray-500">
              <Calendar className="h-3.5 w-3.5" />
              Planned Completion
            </span>
            <span className="font-semibold text-gray-800">{plannedEndFmt}</span>
          </div>
        )}
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-gray-500">
            <TrendingUp className="h-3.5 w-3.5" />
            Forecast Completion
          </span>
          <span
            className={`font-semibold ${
              forecast.delayStatus === 'delayed'
                ? 'text-red-600'
                : forecast.delayStatus === 'at_risk'
                ? 'text-yellow-600'
                : 'text-green-600'
            }`}
          >
            {fmt(forecast.forecastDate)}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4">
        <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${progressColor(project.overall_progress)}`}
            style={{ width: `${project.overall_progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1.5">
          {snapshots.length >= 2
            ? `Based on ${Math.min(snapshots.length, 14)} historical data point${snapshots.length !== 1 ? 's' : ''}`
            : project.start_date && project.overall_progress > 0
            ? 'Estimated from project start date - more accurate as progress snapshots accumulate'
            : 'No historical data - update task progress to generate a forecast'}
        </p>
      </div>
    </div>
  );
}
