export default function DashboardLoading() {
  return (
    <section aria-busy="true" aria-labelledby="dashboard-heading">
      <div className="mb-8">
        <h1
          className="text-3xl font-semibold tracking-tight text-slate-950"
          id="dashboard-heading"
        >
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">Pantau aktivitas perkuliahan Anda.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            key={item}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
              <div className="size-10 animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="mt-5 h-9 w-16 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </section>
  );
}
