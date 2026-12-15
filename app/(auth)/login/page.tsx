"use client";

import { BookOpenCheck, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { syncUserProfile } from "@/src/actions/auth";
import { getAuthErrorMessage } from "@/src/lib/auth-error-message";
import { createClient } from "@/src/lib/supabase/client";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Alamat email wajib diisi.")
    .pipe(z.email("Masukkan alamat email yang valid.")),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

function resetOnHide(form: HTMLFormElement | null) {
  return () => form?.reset();
}

export default function LoginPage() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useLayoutEffect(() => {
    return () => setErrorMessage(null);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const form = event.currentTarget;
    const formData = new FormData(form);
    const emailValue = formData.get("email");
    const passwordValue = formData.get("password");
    const parsed = loginSchema.safeParse({
      email: typeof emailValue === "string" ? emailValue : "",
      password: typeof passwordValue === "string" ? passwordValue : "",
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Periksa kembali email dan kata sandi Anda.",
      );
      return;
    }

    setIsPending(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error) {
        setErrorMessage(getAuthErrorMessage(error, "sign-in"));
        return;
      }

      try {
        await syncUserProfile();
      } catch (error) {
        setErrorMessage(getAuthErrorMessage(error, "profile"));
        return;
      }

      form.reset();
      router.replace("/");
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, "sign-in"));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12 text-slate-900">
      <section className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-cyan-600 via-blue-700 to-indigo-800 p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <BookOpenCheck aria-hidden="true" size={23} />
            </span>
            <span className="text-xl font-semibold tracking-tight">EduClass</span>
          </div>

          <div className="flex flex-1 flex-col justify-center max-w-md">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              Cara yang lebih mudah untuk mengajar, belajar, dan berkembang.
            </h1>
            <p className="mt-5 text-base leading-7 text-blue-100">
              Kelola mata kuliah, tugas, pengumpulan, dan umpan balik dalam satu ruang kelas.
            </p>
          </div>
        </div>

        <div className="px-6 py-10 sm:px-12 sm:py-14">
          <div className="mb-9 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <BookOpenCheck aria-hidden="true" size={21} />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">EduClass</span>
          </div>

          <div className="mb-8">
            <p className="text-sm font-semibold text-blue-700">Selamat datang kembali</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Masuk ke akun Anda
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Masukkan email dan kata sandi Anda untuk melanjutkan.
            </p>
          </div>

          <form
            autoComplete="off"
            className="space-y-5"
            noValidate
            onSubmit={handleSubmit}
            ref={resetOnHide}
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-800" htmlFor="email">
                Alamat email
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  autoComplete="off"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  id="email"
                  name="email"
                  placeholder="nama@contoh.com"
                  required
                  type="email"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-4">
                <label className="block text-sm font-medium text-slate-800" htmlFor="password">
                  Kata sandi
                </label>
              </div>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  autoComplete="off"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  id="password"
                  name="password"
                  placeholder="Masukkan kata sandi Anda"
                  required
                  type="password"
                />
              </div>
            </div>

            {errorMessage && (
              <p
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                role="alert"
              >
                {errorMessage}
              </p>
            )}

            <button
              className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:bg-blue-400"
              disabled={isPending}
              type="submit"
            >
              {isPending ? "Sedang masuk..." : "Masuk"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-600">
            Baru di EduClass?{" "}
            <Link
              className="font-semibold text-blue-700 underline-offset-4 hover:underline"
              href="/register"
            >
              Buat akun
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
