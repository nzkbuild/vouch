import { z } from "zod";

const emailAuthSchema = z
  .object({
    mode: z.enum(["login", "register"]),
    fullName: z.string().trim().min(2).max(100).optional(),
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8).max(128),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "register" && !data.fullName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fullName"],
        message: "Full name is required for registration.",
      });
    }
  });

const oauthSchema = z.object({
  provider: z.enum(["google", "discord"]),
});

export function toSafeOrigin(urlLike: string | null | undefined) {
  if (!urlLike) return null;

  try {
    const url = new URL(urlLike);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function normalizeAuthError(
  mode: "login" | "register",
  message: string | null | undefined,
) {
  const fallback =
    mode === "login"
      ? "Unable to sign in right now. Please try again."
      : "Unable to create your account right now. Please try again.";

  const sanitized = message?.trim();
  if (!sanitized) return fallback;

  const normalized = sanitized.toLowerCase();
  if (mode === "login" && normalized.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }
  if (mode === "login" && normalized.includes("email not confirmed")) {
    return "Please verify your email before signing in.";
  }
  if (mode === "register" && normalized.includes("already registered")) {
    return "An account with this email already exists. Please sign in instead.";
  }

  return sanitized;
}

export function validateEmailAuthInput(input: unknown) {
  return emailAuthSchema.safeParse(input);
}

export function validateOAuthInput(input: unknown) {
  return oauthSchema.safeParse(input);
}
