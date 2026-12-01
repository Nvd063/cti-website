
"use client";

import { useActionState, useState } from "react";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

import {
  loginAction,
  type LoginState,
} from "@/actions/auth.actions";

const initialState: LoginState = {
  error: null,
};

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState
  );

  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          {state.error}
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Email Address
        </label>

        <div className="relative">
          <Mail
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Enter your admin email"
            required
            maxLength={191}
            disabled={pending}
            className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 text-sm outline-none transition focus:border-[#203164] focus:bg-white focus:ring-4 focus:ring-[#203164]/10 disabled:opacity-60"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-2 block text-sm font-semibold text-slate-700"
        >
          Password
        </label>

        <div className="relative">
          <LockKeyhole
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            minLength={8}
            maxLength={72}
            disabled={pending}
            className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-12 text-sm outline-none transition focus:border-[#203164] focus:bg-white focus:ring-4 focus:ring-[#203164]/10 disabled:opacity-60"
          />

          <button
            type="button"
            aria-label={
              showPassword ? "Hide password" : "Show password"
            }
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#203164]"
          >
            {showPassword ? (
              <EyeOff size={19} />
            ) : (
              <Eye size={19} />
            )}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="group flex h-13 w-full items-center justify-center gap-3 rounded-xl bg-[#203164] text-sm font-semibold text-white transition hover:bg-[#0b162c] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <>
            <LoaderCircle size={19} className="animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            Sign In to Dashboard
            <ArrowRight
              size={19}
              className="transition-transform group-hover:translate-x-1"
            />
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-2 pt-2 text-xs text-slate-500">
        <ShieldCheck size={16} className="text-green-600" />
        Authorized personnel only
      </div>
    </form>
  );
}
