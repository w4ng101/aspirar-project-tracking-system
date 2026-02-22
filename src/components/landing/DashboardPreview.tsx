import Link from 'next/link';
import { ArrowRight, TrendingUp, CheckCircle, Clock, AlertCircle } from 'lucide-react';

/** A purely visual, non-interactive mockup of the dashboard */
export default function DashboardPreview() {
  const projects = [
    { name: 'Tower B — Phase 2', client: 'Skyline Corp', progress: 72, status: 'active' },
    { name: 'Road Widening KM 42', client: 'DPWH', progress: 45, status: 'active' },
    { name: 'Residential Block C', client: 'Verde Homes', progress: 91, status: 'active' },
    { name: 'Bridge Repair — Lot 7', client: 'City Gov', progress: 18, status: 'planning' },
  ];

  return (
    <section className="bg-gray-950 pt-0 pb-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Label */}
        <div className="text-center mb-12">
          <p className="text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
            Live Preview
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight mb-5">
            See it in action
          </h2>
          <p className="text-gray-400 text-lg max-w-lg mx-auto">
            A real-time dashboard that gives you everything at a glance — no training required.
          </p>
        </div>

        {/* Browser mockup */}
        <div className="relative rounded-2xl border border-white/10 overflow-hidden shadow-2xl shadow-black/50">
          {/* Browser chrome */}
          <div className="bg-gray-800 border-b border-white/10 px-4 py-3 flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
            </div>
            <div className="flex-1 mx-4">
              <div className="rounded-md bg-gray-700 px-3 py-1.5 text-xs text-gray-400 text-center max-w-xs mx-auto">
                aspirar.vercel.app/dashboard
              </div>
            </div>
          </div>

          {/* App shell */}
          <div className="flex h-[480px] bg-gray-50 text-xs overflow-hidden">
            {/* Sidebar */}
            <div className="w-44 bg-gray-900 flex-shrink-0 flex flex-col p-3 gap-1">
              <div className="flex items-center gap-2 px-2 py-3 mb-2">
                <div className="w-6 h-6 rounded-md bg-orange-500 flex items-center justify-center">
                  <span className="text-white font-bold" style={{ fontSize: 9 }}>A</span>
                </div>
                <span className="text-white font-semibold text-xs">Aspirar</span>
              </div>
              {['Dashboard', 'Projects'].map((item, i) => (
                <div
                  key={item}
                  className={`rounded-md px-3 py-2 text-xs font-medium ${
                    i === 0
                      ? 'bg-orange-500 text-white'
                      : 'text-gray-400'
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>

            {/* Main content */}
            <div className="flex-1 overflow-auto">
              {/* Header */}
              <div className="bg-white border-b border-gray-200 px-5 py-3 flex items-center justify-between">
                <span className="font-semibold text-gray-700 text-xs">Dashboard</span>
                <div className="rounded-md bg-orange-500 text-white px-3 py-1 text-[10px] font-semibold">
                  + New Project
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* Stats cards */}
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Total', value: '12', icon: TrendingUp, color: 'bg-blue-500' },
                    { label: 'Active', value: '8', icon: Clock, color: 'bg-indigo-500' },
                    { label: 'Done', value: '3', icon: CheckCircle, color: 'bg-green-500' },
                    { label: 'On Hold', value: '1', icon: AlertCircle, color: 'bg-yellow-500' },
                  ].map((s) => (
                    <div key={s.label} className="card p-3 flex items-center gap-2">
                      <div className={`${s.color} rounded-lg p-1.5`}>
                        <s.icon className="h-3 w-3 text-white" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 text-sm leading-none">{s.value}</p>
                        <p className="text-gray-400" style={{ fontSize: 9 }}>{s.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Project list */}
                <div className="card overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <span className="font-semibold text-gray-900 text-xs">All Projects</span>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {projects.map((p) => (
                      <div
                        key={p.name}
                        className="flex items-center gap-3 px-4 py-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 truncate" style={{ fontSize: 11 }}>
                            {p.name}
                          </p>
                          <p className="text-gray-400" style={{ fontSize: 9 }}>{p.client}</p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 font-medium capitalize ${
                            p.status === 'active'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                          style={{ fontSize: 9 }}
                        >
                          {p.status}
                        </span>
                        <div className="w-24 shrink-0">
                          <div className="flex justify-between mb-1" style={{ fontSize: 9 }}>
                            <span className="text-gray-400">Progress</span>
                            <span className="text-gray-600 font-medium">{p.progress}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                p.progress >= 75
                                  ? 'bg-green-500'
                                  : p.progress >= 50
                                  ? 'bg-blue-500'
                                  : p.progress >= 25
                                  ? 'bg-yellow-500'
                                  : 'bg-orange-500'
                              }`}
                              style={{ width: `${p.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CTA under preview */}
        <div className="mt-8 text-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-300 font-semibold transition-colors text-sm"
          >
            Open the live dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
