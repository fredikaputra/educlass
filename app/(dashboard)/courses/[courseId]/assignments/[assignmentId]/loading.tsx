export default function AssignmentDetailLoading() {
  return (
    <section aria-busy="true" aria-label="Memuat detail tugas" className="space-y-8">
      <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-8 w-80 max-w-full animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-52 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200" />
        </div>
        <div className="mt-5 h-20 w-full animate-pulse rounded-xl bg-slate-100" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="h-6 w-44 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 space-y-3">
          {[1, 2, 3].map((item) => (
            <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100" key={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
