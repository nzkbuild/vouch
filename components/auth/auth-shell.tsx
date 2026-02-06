"use client";

import { useEffect, useState } from "react";

import { authWithEmailAction, signInWithOAuthAction } from "@/app/auth/actions";

type AuthMode = "login" | "register";

type AuthShellProps = {
  initialMode: AuthMode;
  error?: string;
  success?: string;
};

export function AuthShell({ initialMode, error, success }: AuthShellProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  return (
    <div className="hero-mesh flex min-h-screen items-start justify-center px-6 pt-44 pb-20">
      <div className="relative z-10 w-full max-w-md">
        <div className="card-border-glow rounded-[2.5rem] bg-white/[0.02] p-10 shadow-2xl backdrop-blur-3xl">
          <div className="mb-10 flex rounded-2xl bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-xl py-3 text-xs font-black tracking-widest uppercase transition-all ${
                mode === "login" ? "tab-active" : "text-gray-500 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex-1 rounded-xl py-3 text-xs font-black tracking-widest uppercase transition-all ${
                mode === "register" ? "tab-active" : "text-gray-500 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>

          <div className="mb-6">
            <h2 className="mb-2 text-4xl font-black tracking-tighter uppercase italic">
              {mode === "register" ? "Join the Ranks" : "Welcome Back"}
            </h2>
            <p className="text-sm leading-relaxed font-medium text-gray-500">
              {mode === "register"
                ? "Start your competitive journey on Malaysia's #1 Hub."
                : "Enter your credentials to access the VouchPlay Arena."}
            </p>
          </div>

          {error ? (
            <p className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}

          {success ? (
            <p className="mb-6 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-200">
              {success}
            </p>
          ) : null}

          <div className="mb-8 grid grid-cols-2 gap-4">
            <form action={signInWithOAuthAction}>
              <input type="hidden" name="provider" value="discord" />
              <button
                type="submit"
                className="group flex w-full items-center justify-center space-x-3 rounded-xl border border-white/5 bg-white/[0.03] py-3 transition-all hover:bg-white/[0.06]"
              >
                <span className="text-[10px] font-black tracking-widest text-gray-400 uppercase group-hover:text-white">
                  Discord
                </span>
              </button>
            </form>
            <form action={signInWithOAuthAction}>
              <input type="hidden" name="provider" value="google" />
              <button
                type="submit"
                className="group flex w-full items-center justify-center space-x-3 rounded-xl border border-white/5 bg-white/[0.03] py-3 transition-all hover:bg-white/[0.06]"
              >
                <span className="text-[10px] font-black tracking-widest text-gray-400 uppercase group-hover:text-white">
                  Google
                </span>
              </button>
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

            {mode === "register" ? (
              <div>
                <label className="mb-2 block text-[10px] font-black tracking-widest text-gray-500 uppercase">
                  Full Name
                </label>
                <input
                  name="fullName"
                  type="text"
                  placeholder="Ahmad Zaki"
                  autoComplete="name"
                  required
                  className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white"
                />
              </div>
            ) : null}

            <div>
              <label className="mb-2 block text-[10px] font-black tracking-widest text-gray-500 uppercase">
                Email Address
              </label>
              <input
                name="email"
                type="email"
                placeholder="name@email.com"
                autoComplete="email"
                required
                className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-[10px] font-black tracking-widest text-gray-500 uppercase">
                  Password
                </label>
                {mode === "login" ? (
                  <button
                    type="button"
                    className="text-[10px] font-black tracking-widest text-indigo-500 uppercase transition-colors hover:text-indigo-400"
                  >
                    Forgot?
                  </button>
                ) : null}
              </div>
              <input
                name="password"
                type="password"
                placeholder="********"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={8}
                required
                className="form-input w-full rounded-2xl px-5 py-4 text-sm font-medium text-white"
              />
            </div>

            <button
              type="submit"
              className="btn-primary w-full rounded-2xl py-5 text-xs font-black tracking-widest uppercase shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-95"
            >
              {mode === "register" ? "Create Pro Account" : "Sign Into Arena"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
