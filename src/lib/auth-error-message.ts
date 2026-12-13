type AuthErrorContext = "sign-in" | "sign-up" | "profile";

const genericErrorMessage = "Terjadi kesalahan. Silakan coba lagi.";

export function getAuthErrorMessage(error: unknown, context: AuthErrorContext): string {
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === "string"
        ? error.toLowerCase()
        : typeof error === "object" &&
            error !== null &&
            "message" in error &&
            typeof error.message === "string"
          ? error.message.toLowerCase()
          : "";
  const code =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code.toLowerCase()
      : "";

  if (message.includes("supabase public environment variables are required")) {
    return genericErrorMessage;
  }

  if (context === "sign-in") {
    if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
      return "Alamat email atau kata sandi tidak sesuai.";
    }

    if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
      return "Alamat email Anda belum dikonfirmasi.";
    }

    return genericErrorMessage;
  }

  if (context === "sign-up") {
    if (
      code === "user_already_exists" ||
      code === "email_exists" ||
      message.includes("user already registered") ||
      message.includes("user already exists")
    ) {
      return "Email ini sudah terdaftar. Silakan masuk.";
    }

    if (code === "email_address_invalid" || message.includes("email address is invalid")) {
      return "Alamat email tidak valid.";
    }

    if (code === "weak_password" || message.includes("password should be at least")) {
      return "Kata sandi terlalu lemah. Gunakan kata sandi yang lebih kuat.";
    }

    return genericErrorMessage;
  }

  return genericErrorMessage;
}
