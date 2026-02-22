import { AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  budgetUsedPct, budgetStatusColor, formatCurrency,
  computePlannedPct, computeEVM, evmIndicatorColor,
} from '@/lib/progress';
import type { Project, Phase } from '@/types';

interface Props {
  project: Project;
  phases?: Phase[];
}

function IndexPill({ label, value }: { label: string; value: number | null }) {
  const color = evmIndicatorColor(value);
  const bg    = value === null ? 'bg-gray-50 border-gray-200' : value >= 1 ? 'bg-emerald-50 border-emerald-200' : value >= 0.9 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';
  const Icon  = value === null ? Minus : value >= 1 ? TrendingUp : TrendingDown;
  return (
    <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 ${bg}`}>
      <Icon className={`h-4 w-4 shrink-0 ${color}`} />
      <div>
        <p className="text-xs text-gray-500 leading-none mb-0.5">{label}</p>
        <p className={`text-sm font-bold leading-none ${color}`}>
          {value !== null ? value.toFixed(2) : '—'}
        </p>
      </div>
    </div>
  );
}

function MetricRow({ label, value, sub, alert }: { label: string; value: string; sub?: string; alert?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <div className="text-right">
        <span className={`text-sm font-semibold ${alert ? 'text-red-600' : 'text-gray-900'}`}>{value}</span>
        {sub && <p className={`text-xs ${alert ? 'text-red-400' : 'text-gray-400'}`}>{sub}</p>}
      </div>
    </div>
  );
}

export default function BudgetCard({ project, phases }: Props) {
  const bac = project.budget ?? 0;
  const ac  = project.budget_used ?? 0;

  const plannedPct = computePlannedPct(project.start_date, project.projected_end);
  const evm = bac > 0
    ? computeEVM(bac, ac, project.overall_progress, plannedPct, phases)
    : null;

  const usedPct  = budgetUsedPct(project.budget, project.budget_used);
  const barColor = budgetStatusColor(usedPct);
  const evPct    = evm ? Math.min(100, evm.evPct) : null;

  return (
    <div className="card p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="bg-emerald-100 rounded-lg p-2">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-emerald-600">
            <path d="M6 21V3" /><path d="M6 3 C6 3 16 3 16 7 C16 11 6 11 6 11" />
            <line x1="3" y1="7.5" x2="15" y2="7.5" /><line x1="3" y1="11" x2="15" y2="11" />
          </svg>
        </div>
        <h3 className="font-semibold text-gray-900 text-sm">Budget &amp; Earned Value</h3>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">BAC</p>
          <p className="mt-1 text-sm font-bold text-gray-900">{formatCurrency(bac || null)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide">AC (Spent)</p>
          <p className="mt-1 text-sm font-bold text-gray-900">{formatCurrency(ac || null)}</p>
        </div>
        <div>
          <p className="text-xs text-blue-500 uppercase tracking-wide">EV (Earned)</p>
          <p className="mt-1 text-sm font-bold text-blue-700">{evm ? formatCurrency(evm.ev) : '—'}</p>
        </div>
        <div>
          <p className="text-xs text-violet-500 uppercase tracking-wide">PV (Planned)</p>
          <p className="mt-1 text-sm font-bold text-violet-700">{evm ? formatCurrency(evm.pv) : '—'}</p>
        </div>
      </div>

      {/* Progress bars */}
      {bac > 0 && (
        <div className="space-y-2">
          {evPct !== null && (
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>EV <span className="text-blue-600 font-semibold">(Earned Value)</span></span>
                <span className="font-semibold text-blue-600">{evPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${evPct}%` }} />
              </div>
            </div>
          )}
          {evm && (
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>PV <span className="text-violet-600 font-semibold">(Planned Value)</span></span>
                <span className="font-semibold text-violet-600">{evm.pvPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full bg-violet-400 transition-all" style={{ width: `${Math.min(100, evm.pvPct)}%` }} />
              </div>
            </div>
          )}
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>AC <span className="text-gray-600 font-semibold">(Actual Cost)</span></span>
              <span className="font-semibold">{usedPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
              <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${usedPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* CPI / SPI */}
      {evm && (
        <div className="grid grid-cols-2 gap-3">
          <IndexPill label="CPI (Cost)" value={evm.cpi} />
          <IndexPill label="SPI (Schedule)" value={evm.spi} />
        </div>
      )}

      {/* Detail table */}
      {evm && (
        <div className="rounded-xl bg-gray-50 px-4 py-1">
          <MetricRow label="EAC (Forecast Final)" value={formatCurrency(evm.eac)}
            sub={evm.eac && bac ? (evm.eac > bac ? `▲ ${formatCurrency(evm.eac - bac)} over` : `▼ ${formatCurrency(bac - evm.eac)} under`) : undefined}
            alert={!!(evm.eac && bac && evm.eac > bac)} />
          <MetricRow label="ETC (To Complete)" value={formatCurrency(evm.etc)} />
          <MetricRow label="CV (Cost Variance)" value={formatCurrency(evm.cv)}
            sub={evm.cv < 0 ? 'Over-spending vs earned' : evm.cv > 0 ? 'Under-spending' : undefined}
            alert={evm.cv < -0.01 * bac} />
          <MetricRow label="SV (Schedule Variance)" value={formatCurrency(evm.sv)}
            sub={evm.sv < 0 ? 'Behind schedule' : evm.sv > 0 ? 'Ahead of schedule' : undefined}
            alert={evm.sv < -0.01 * bac} />
          <MetricRow label="Remaining Budget" value={formatCurrency(bac - ac)} alert={ac > bac} />
        </div>
      )}

      {!evm && (
        <p className="text-xs text-gray-400 text-center py-1">Set a project budget to activate EVM (EV, CPI, SPI, EAC).</p>
      )}

      {usedPct >= 85 && (
        <p className={`text-xs font-medium flex items-center gap-1 ${usedPct >= 100 ? 'text-red-600' : 'text-orange-500'}`}>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {usedPct >= 100 ? 'Actual spend has exceeded the budget!' : 'Approaching budget limit'}
        </p>
      )}
    </div>
  );
}
