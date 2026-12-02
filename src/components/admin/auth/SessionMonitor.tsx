
"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, ShieldAlert } from "lucide-react";

import {
  sessionActivityAction,
  logoutAction,
} from "@/actions/auth.actions";

import { securityConfig } from "@/config/security";

const config = securityConfig.session;

export default function SessionMonitor() {
  const lastActivity = useRef(0);
  const lastSync = useRef(0);
  const syncing = useRef(false);
  const signingOut = useRef(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    let disposed = false;

    lastActivity.current = Date.now();

    async function signOut() {
      if (signingOut.current || disposed) return;

      signingOut.current = true;

      try {
        await logoutAction();
      } catch {
        window.location.replace("/admin/login");
      }
    }

    async function syncActivity() {
      if (syncing.current || signingOut.current || disposed) return;

      syncing.current = true;

      try {
        const valid = await sessionActivityAction();

        if (disposed) return;

        if (!valid) {
          await signOut();
          return;
        }

        lastSync.current = Date.now();
      } catch {
        // Retry on the next user activity.
      } finally {
        syncing.current = false;
      }
    }

    function handleActivity() {
      const now = Date.now();

      if (now - lastActivity.current >= config.idleTimeoutMs) {
        void signOut();
        return;
      }

      if (signingOut.current) return;

      lastActivity.current = now;
      setRemaining(null);

      if (now - lastSync.current >= config.activitySyncMs) {
        void syncActivity();
      }
    }

    const events = [
      "pointermove",
      "pointerdown",
      "keydown",
      "scroll",
      "touchstart",
    ] as const;

    events.forEach((event) => {
      window.addEventListener(event, handleActivity, {
        passive: true,
        capture: true,
      });
    });

    const timer = window.setInterval(() => {
      const idleTime = Date.now() - lastActivity.current;
      const timeLeft = config.idleTimeoutMs - idleTime;

      if (timeLeft <= 0) {
        void signOut();
        return;
      }

      if (timeLeft <= config.warningBeforeMs) {
        setRemaining(Math.ceil(timeLeft / 1000));
      }
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(timer);

      events.forEach((event) => {
        window.removeEventListener(
          event,
          handleActivity,
          true
        );
      });
    };
  }, []);

  if (remaining === null) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0b162c]/65 p-5 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-warning-title"
        className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-2xl"
      >
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert size={32} />
        </div>

        <h2
          id="session-warning-title"
          className="text-xl font-bold text-[#203164]"
        >
          Session Expiring
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          Your session is about to expire due to inactivity.
        </p>

        <div className="my-6 flex items-center justify-center gap-3 text-3xl font-bold tabular-nums text-[#203164]">
          <Clock size={25} />

          {String(Math.floor(remaining / 60)).padStart(2, "0")}
          :
          {String(remaining % 60).padStart(2, "0")}
        </div>

        <button
          type="button"
          onClick={async () => {
            try {
              const valid = await sessionActivityAction();

              if (!valid) {
                await logoutAction();
                return;
              }

              lastActivity.current = Date.now();
              lastSync.current = Date.now();
              setRemaining(null);
            } catch {
              window.location.replace("/admin/login");
            }
          }}
          className="w-full rounded-xl bg-[#203164] py-3 text-sm font-semibold text-white transition hover:bg-[#0b162c]"
        >
          Stay Logged In
        </button>

        <form action={logoutAction}>
          <button
            type="submit"
            className="mt-3 w-full rounded-xl py-3 text-sm font-medium text-slate-500 hover:bg-slate-100"
          >
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );
}
