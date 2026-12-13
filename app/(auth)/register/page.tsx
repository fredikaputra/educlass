"use client";

import { BookOpenCheck, GraduationCap, LockKeyhole, Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { syncUserProfile } from "@/src/actions/auth";
import { getAuthErrorMessage } from "@/src/lib/auth-error-message";
import { createClient } from "@/src/lib/supabase/client";

const registrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Nama lengkap wajib diisi.")
    .max(255, "Nama lengkap maksimal 255 karakter."),
  email: z.email("Masukkan alamat email yang valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
  role: z.enum(["LECTURER", "STUDENT"]),
});

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"LECTURER" | "STUDENT">("LECTURER");
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(event.currentTarget);
    const parsed = registrationSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Periksa kembali data pendaftaran Anda.");
      return;
    }

    setIsPending(true);

    try {
      const { fullName, email, password, role: selectedRole } = parsed.data;
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            fullName,
            role: selectedRole,
          },
        },
      });

      if (error) {
        setErrorMessage(getAuthErrorMessage(error, "sign-up"));
        return;
      }

      if (data.session) {
        try {
          await syncUserProfile({ fullName, role: selectedRole });
        } catch (error) {
          setErrorMessage(getAuthErrorMessage(error, "profile"));
          return;
        }

        router.replace("/");
        return;
      }

      setSuccessMessage("Akun berhasil dibuat. Anda dapat masuk sekarang.");
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, "sign-up"));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="relative flex h-dvh items-center justify-center overflow-hidden bg-slate-950 px-4 py-4 text-slate-900">
      <section className="relative grid h-[min(38rem,calc(100dvh-2rem))] min-h-0 w-full max-w-5xl grid-rows-[minmax(0,1fr)] overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 lg:h-[min(34rem,calc(100dvh-2rem))] lg:grid-cols-[1.05fr_0.95fr] lg:grid-rows-1">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-cyan-600 via-blue-700 to-indigo-800 p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <BookOpenCheck aria-hidden="true" size={23} />
            </span>
            <span className="text-xl font-semibold tracking-tight">EduClass</span>
          </div>

          <div className="flex flex-1 flex-col justify-center max-w-md">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              Ciptakan ruang kelas yang mendukung semua orang untuk berkembang.
            </h1>
            <p className="mt-5 text-base leading-7 text-blue-100">
              Gunakan EduClass untuk mengelola mata kuliah, tugas, pengumpulan, dan umpan balik.
            </p>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain px-6 py-6 sm:px-12 sm:py-8 lg:py-10">
          <div className="mb-6 flex shrink-0 items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-700">
              <BookOpenCheck aria-hidden="true" size={21} />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">EduClass</span>
          </div>

          <div className="mb-6 shrink-0">
            <p className="text-sm font-semibold text-blue-700">Mulai sekarang</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Buat akun Anda
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Pilih peran Anda di EduClass dan masukkan data yang diperlukan.
            </p>
          </div>

          <form className="space-y-5" noValidate onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-800" htmlFor="fullName">
                Nama lengkap
              </label>
              <div className="relative">
                <UserRound
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  autoComplete="name"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  id="fullName"
                  name="fullName"
                  placeholder="Nama lengkap Anda"
                  required
                  type="text"
                />
              </div>
            </div>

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
                  autoComplete="email"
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
              <label className="mb-2 block text-sm font-medium text-slate-800" htmlFor="password">
                Kata sandi
              </label>
              <div className="relative">
                <LockKeyhole
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  autoComplete="new-password"
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  id="password"
                  minLength={6}
                  name="password"
                  placeholder="Minimal 6 karakter"
                  required
                  type="password"
                />
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 block text-sm font-medium text-slate-800">Saya adalah</legend>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50">
                  <input
                    aria-label="Dosen"
                    checked={role === "LECTURER"}
                    className="mt-1 accent-blue-700"
                    name="role"
                    onChange={() => setRole("LECTURER")}
                    type="radio"
                    value="LECTURER"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <BookOpenCheck aria-hidden="true" size={16} />
                      Dosen
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-600">
                      Mengajar dan mengelola mata kuliah
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 transition has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50">
                  <input
                    aria-label="Mahasiswa"
                    checked={role === "STUDENT"}
                    className="mt-1 accent-blue-700"
                    name="role"
                    onChange={() => setRole("STUDENT")}
                    type="radio"
                    value="STUDENT"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <GraduationCap aria-hidden="true" size={16} />
                      Mahasiswa
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-slate-600">
                      Mengikuti mata kuliah dan mengumpulkan tugas
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            {errorMessage && (
              <p
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                role="alert"
              >
                {errorMessage}
              </p>
            )}

            {successMessage && (
              <output className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {successMessage}{" "}
                <Link className="font-semibold underline-offset-4 hover:underline" href="/login">
                  Masuk
                </Link>
              </output>
            )}

            <button
              className="flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:bg-blue-400"
              disabled={isPending}
              type="submit"
            >
              {isPending ? "Sedang membuat akun..." : "Buat akun"}
            </button>
          </form>

          <p className="mt-4 shrink-0 text-center text-sm text-slate-600">
            Sudah punya akun?{" "}
            <Link
              className="font-semibold text-blue-700 underline-offset-4 hover:underline"
              href="/login"
            >
              Masuk
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
