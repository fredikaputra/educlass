export default function CourseDetailLoading() {
  return (
    <section aria-busy="true" aria-label="Memuat detail mata kuliah" className="space-y-8">
      <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-8 w-72 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-10 w-32 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
        {[1, 2].map((item) => (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" key={item}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="h-6 w-60 animate-pulse rounded bg-slate-200" />
              <div className="h-6 w-28 animate-pulse rounded-lg bg-slate-100" />
            </div>
            <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="h-5 w-44 animate-pulse rounded bg-slate-100" />
              <div className="h-9 w-48 animate-pulse rounded-xl bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
