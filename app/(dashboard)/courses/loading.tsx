import { CoursesHeaderAction } from "./_components/courses-header-action";

export default function CoursesLoading() {
  return (
    <section aria-busy="true" aria-labelledby="courses-heading">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1
            className="text-3xl font-semibold tracking-tight text-slate-950"
            id="courses-heading"
          >
            Mata Kuliah
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Kelola dan ikuti mata kuliah semester ini.
          </p>
        </div>
        <CoursesHeaderAction />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            key={item}
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="h-6 w-16 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="mt-3 h-6 w-48 animate-pulse rounded bg-slate-200" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <div className="h-6 w-28 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-6 w-20 animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
