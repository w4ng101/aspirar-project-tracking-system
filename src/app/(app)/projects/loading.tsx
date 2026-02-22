export default function ProjectsLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-32 rounded-lg bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-100" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-gray-200" />
      </div>

      {/* Filter bar */}
      <div className="flex gap-3">
        <div className="h-9 flex-1 rounded-lg bg-gray-100" />
        <div className="h-9 w-20 rounded-lg bg-gray-100" />
      </div>

      {/* Status pills */}
      <div className="flex gap-2">
        {[48, 36, 60, 52, 56, 64].map((w, i) => (
          <div key={i} className="h-7 rounded-full bg-gray-100" style={{ width: w }} />
        ))}
      </div>

      {/* Cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div className="h-5 w-40 rounded bg-gray-200" />
              <div className="h-5 w-16 rounded-full bg-gray-100" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-32 rounded bg-gray-100" />
              <div className="h-3 w-24 rounded bg-gray-100" />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <div className="h-3 w-16 rounded bg-gray-100" />
                <div className="h-3 w-8 rounded bg-gray-100" />
              </div>
              <div className="h-2.5 w-full rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-gray-200"
                  style={{ width: `${30 + i * 12}%` }}
                />
              </div>
            </div>
            <div className="flex gap-2 pt-3 border-t border-gray-100">
              <div className="h-8 flex-1 rounded-lg bg-gray-100" />
              <div className="h-8 flex-1 rounded-lg bg-gray-100" />
              <div className="h-8 flex-1 rounded-lg bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
