import {
  LayoutDashboard,
  GitBranch,
  CheckSquare,
  BarChart3,
  FileText,
  Zap,
} from 'lucide-react';

const features = [
  {
    icon: LayoutDashboard,
    title: 'Unified Dashboard',
    description:
      'One command center for all your projects. Instantly see progress, delays, and status across your entire portfolio.',
    accent: 'from-blue-500 to-cyan-500',
  },
  {
    icon: GitBranch,
    title: 'Phase Management',
    description:
      'Break projects into weighted phases — Foundation, Structure, MEP, Finishes. Each phase drives the overall progress automatically.',
    accent: 'from-orange-500 to-amber-500',
  },
  {
    icon: CheckSquare,
    title: 'Task-Level Tracking',
    description:
      'Assign tasks within each phase with individual weights and progress sliders. No spreadsheets, no manual calculations.',
    accent: 'from-violet-500 to-purple-500',
  },
  {
    icon: BarChart3,
    title: 'Auto Progress Rollup',
    description:
      'Update a task and watch the phase and project progress recalculate instantly. Weighted averages, done for you.',
    accent: 'from-emerald-500 to-teal-500',
  },
  {
    icon: FileText,
    title: 'Daily Site Reports',
    description:
      'Log weather, manpower, materials, and issues directly from the field. Keep stakeholders informed with timestamped entries.',
    accent: 'from-yellow-500 to-orange-400',
  },
  {
    icon: Zap,
    title: 'Real-Time Updates',
    description:
      'Changes sync instantly across all team members. No more stale spreadsheets or version conflicts.',
    accent: 'from-amber-400 to-yellow-300',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="bg-gray-950 py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Section header */}
        <div className="text-center max-w-2xl mx-auto mb-20">
          <p className="text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
            Platform Features
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight mb-5">
            Everything a construction
            <br />
            <span className="bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">
              team actually needs
            </span>
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            Built by engineers for engineers. No bloat, no learning curve — just the tools
            that move projects forward.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-2xl border border-white/5 bg-white/3 hover:bg-white/7 p-6 transition-all hover:-translate-y-1 hover:border-white/10"
              style={{ background: 'rgba(255,255,255,0.03)' }}
            >
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.accent} flex items-center justify-center mb-4 shadow-lg`}
              >
                <f.icon className="h-5 w-5 text-white" />
              </div>
              <h3 className="font-display font-semibold text-white text-base mb-2">{f.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
