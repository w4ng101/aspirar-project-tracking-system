export default function ProjectDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 rounded-lg bg-gray-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-7 w-56 rounded-lg bg-gray-200" />
            <div className="h-5 w-16 rounded-full bg-gray-100" />
          </div>
          <div className="h-4 w-40 rounded bg-gray-100" />
        </div>
        <div className="h-8 w-16 rounded-lg bg-gray-100 hidden sm:block" />
        <div className="h-8 w-20 rounded-lg bg-gray-100 hidden sm:block" />
      </div>

      {/* Nav tabs */}
      <div className="flex gap-1 border-b border-gray-200 pb-0">
        <div className="h-8 w-24 rounded-t-lg bg-gray-200" />
        <div className="h-8 w-36 rounded-t-lg bg-gray-100" />
        <div className="h-8 w-24 rounded-t-lg bg-gray-100" />
      </div>

      {/* Metadata grid */}
      <div className="card p-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-16 rounded bg-gray-100" />
            <div className="h-5 w-20 rounded bg-gray-200" />
          </div>
        ))}
      </div>

      {/* Progress bar card */}
      <div className="card p-5 space-y-3">
        <div className="flex justify-between">
          <div className="h-4 w-40 rounded bg-gray-200" />
          <div className="h-4 w-10 rounded bg-gray-200" />
        </div>
        <div className="h-4 w-full rounded-full bg-gray-100" />
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-gray-50 rounded-lg p-3 space-y-2">
              <div className="h-3 w-20 rounded bg-gray-200" />
              <div className="h-2 w-full rounded-full bg-gray-200" />
            </div>
          ))}
        </div>
      </div>

      {/* Budget + Forecast row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-5 space-y-4">
          <div className="h-5 w-24 rounded bg-gray-200" />
          <div className="h-4 w-full rounded-full bg-gray-100" />
          <div className="grid grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-lg bg-gray-100" />)}
          </div>
        </div>
        <div className="card p-5 space-y-4">
          <div className="h-5 w-32 rounded bg-gray-200" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-12 rounded-lg bg-gray-100" />)}
          </div>
        </div>
      </div>

      {/* Gantt */}
      <div className="card p-5 space-y-3">
        <div className="h-5 w-28 rounded bg-gray-200" />
        <div className="h-32 w-full rounded-lg bg-gray-100" />
      </div>

      {/* Phases */}
      <div className="space-y-4">
        <div className="h-5 w-32 rounded bg-gray-200" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-4 space-y-3">
            <div className="h-5 w-40 rounded bg-gray-200" />
            <div className="h-2 w-full rounded-full bg-gray-100" />
            <div className="h-20 w-full rounded-lg bg-gray-50" />
          </div>
        ))}
      </div>
    </div>
  );
}
