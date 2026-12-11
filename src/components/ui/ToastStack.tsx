"use client";

import { AlertCircle, CheckCircle2, Coins, X } from "lucide-react";
import { useChoreQuest } from "@/context/ChoreQuestContext";

export function ToastStack() {
  const { toasts, dismissToast } = useChoreQuest();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 top-16 z-50 flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-full sm:max-w-sm lg:top-5"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === "error";
        const isGold = toast.variant === "gold";
        return (
          <div
            key={toast.id}
            className={`animate-pop-in pointer-events-auto flex items-start gap-3 rounded-2xl border-2 px-4 py-3 shadow-lg ${
              isError
                ? "border-rose-200 bg-rose-50 text-rose-900"
                : isGold
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-emerald-200 bg-emerald-50 text-emerald-950"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isError ? (
                <AlertCircle className="h-5 w-5 text-rose-600" />
              ) : isGold ? (
                <Coins className="h-5 w-5 text-amber-500" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-extrabold leading-snug">
                {toast.title}
              </p>
              {toast.detail && (
                <p className="mt-0.5 text-xs font-medium opacity-85">
                  {toast.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
