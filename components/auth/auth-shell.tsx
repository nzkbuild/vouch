"use client";

import { useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";

import { authWithEmailAction, signInWithOAuthAction } from "@/app/auth/actions";

type AuthMode = "login" | "register";

type AuthShellProps = {
  initialMode: AuthMode;
  error?: string;
  success?: string;
};

type OAuthSubmitButtonProps = {
  label: string;
};

function OAuthSubmitButton({ label }: OAuthSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      aria-busy={pending}
      className="group flex w-full items-center justify-center space-x-3 rounded-xl border border-white/5 bg-white/[0.03] py-3 transition-all hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="text-[10px] font-black tracking-widest text-gray-300 uppercase group-hover:text-white">
        {pending ? "Connecting..." : label}
      </span>
    </button>
  );
}

type EmailFieldsProps = {
  mode: AuthMode;
  feedbackId?: string;
};

function EmailFields({ mode, feedbackId }: EmailFieldsProps) {
  const { pending } = useFormStatus();
  const fullNameId = useId();
  const emailId = useId();
  const passwordId = useId();

  return (
    <>
      {mode === "register" ? (
        <div>
          <label
            htmlFor={fullNameId}
            className="mb-2 block text-[10px] font-black tracking-widest text-gray-300 uppercase"
          >
            Full Name
          </label>
          <input
            id={fullNameId}
            name="fullName"
            type="text"
            placeholder="Ahmad Zaki"
            autoComplete="name"
            aria-describedby={feedbackId}
            required
            disabled={pending}
            className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white disabled:opacity-70"
          />
        </div>
      ) : null}

      <div>
        <label
          htmlFor={emailId}
          className="mb-2 block text-[10px] font-black tracking-widest text-gray-300 uppercase"
        >
          Email Address
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          placeholder="name@email.com"
          autoComplete="email"
          aria-describedby={feedbackId}
          required
          disabled={pending}
          className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white disabled:opacity-70"
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor={passwordId}
            className="block text-[10px] font-black tracking-widest text-gray-300 uppercase"
          >
            Password
          </label>
          {mode === "login" ? (
            <span className="text-[10px] font-black tracking-widest text-gray-500 uppercase">
              Reset in app
            </span>
          ) : null}
        </div>
        <input
          id={passwordId}
          name="password"
          type="password"
          placeholder="********"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          minLength={8}
          aria-describedby={feedbackId}
          required
          disabled={pending}
          className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white disabled:opacity-70"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        aria-busy={pending}
        className="btn-primary w-full rounded-2xl py-5 text-xs font-black tracking-widest uppercase shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-95 disabled:cursor-not-allowed disabled:opacity-65"
      >
        {pending
          ? mode === "register"
            ? "Creating Account..."
            : "Signing In..."
          : mode === "register"
            ? "Create Pro Account"
            : "Sign Into Arena"}
      </button>
    </>
  );
}

export function AuthShell({ initialMode, error, success }: AuthShellProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const feedbackId = useId();

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  return (
    <main
      id="main-content"
      className="hero-mesh flex min-h-screen items-start justify-center px-6 pt-44 pb-20"
    >
      <div className="relative z-10 w-full max-w-md">
        <section
          aria-labelledby="auth-heading"
          className="card-border-glow rounded-[2.5rem] bg-white/[0.02] p-10 shadow-2xl backdrop-blur-3xl"
        >
          <div
            aria-label="Authentication mode"
            className="mb-10 flex rounded-2xl bg-white/5 p-1"
          >
            <button
              type="button"
              onClick={() => setMode("login")}
              aria-pressed={mode === "login"}
              className={`flex-1 rounded-xl py-3 text-xs font-black tracking-widest uppercase transition-all focus-visible:outline-none ${
                mode === "login" ? "tab-active" : "text-gray-500 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              aria-pressed={mode === "register"}
              className={`flex-1 rounded-xl py-3 text-xs font-black tracking-widest uppercase transition-all focus-visible:outline-none ${
                mode === "register" ? "tab-active" : "text-gray-500 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>

          <div className="mb-6">
            <h2 id="auth-heading" className="mb-2 text-4xl font-black tracking-tighter uppercase italic">
              {mode === "register" ? "Join the Ranks" : "Welcome Back"}
            </h2>
            <p className="text-sm leading-relaxed font-medium text-gray-300">
              {mode === "register"
                ? "Start your competitive journey on Malaysia's #1 Hub."
                : "Enter your credentials to access the VouchPlay Arena."}
            </p>
          </div>

          {error ? (
            <p
              id={`${feedbackId}-error`}
              role="alert"
              aria-live="assertive"
              className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}

          {success ? (
            <p
              id={`${feedbackId}-success`}
              role="status"
              aria-live="polite"
              className="mb-6 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-200"
            >
              {success}
            </p>
          ) : null}

          <div className="mb-8 grid grid-cols-2 gap-4">
            <form action={signInWithOAuthAction}>
              <input type="hidden" name="provider" value="discord" />
              <OAuthSubmitButton label="Discord" />
            </form>
            <form action={signInWithOAuthAction}>
              <input type="hidden" name="provider" value="google" />
              <OAuthSubmitButton label="Google" />
            </form>
          </div>

          <div className="my-8 flex items-center">
            <div className="h-px flex-1 bg-white/5" />
            <span className="px-4 text-[10px] font-bold tracking-widest text-gray-600 uppercase">
              or email
            </span>
            <div className="h-px flex-1 bg-white/5" />
          </div>

          <form action={authWithEmailAction} className="space-y-6">
            <input type="hidden" name="mode" value={mode} />
            <EmailFields
              mode={mode}
              feedbackId={error ? `${feedbackId}-error` : success ? `${feedbackId}-success` : undefined}
            />
          </form>
        </section>
      </div>
    </main>
  );
}
