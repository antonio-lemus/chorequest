"use client";

import React, { useState } from "react";
import { Check, RotateCcw, ShieldAlert } from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";

export function ApprovalQueueSection() {
  const {
    activeMember,
    householdMembers,
    pendingApprovalChores,
    approveSubmission,
    rejectSubmission,
  } = useChoreQuest();

  const [redoNoteByChore, setRedoNoteByChore] = useState<Record<string, string>>(
    {}
  );

  if (activeMember?.role !== "admin" || pendingApprovalChores.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Admin Approval Queue"
      className="rounded-3xl border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-black text-slate-900">
              Admin Approval Queue ({pendingApprovalChores.length})
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Inspect photo proofs to release XP, Gold & Boss damage
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {pendingApprovalChores.map((chore) => {
          const submitter = householdMembers.find(
            (m) => m.id === (chore.submittedById || chore.assigneeId)
          );

          return (
            <div
              key={chore.id}
              className="flex flex-col justify-between rounded-2xl border-2 border-indigo-100 bg-white p-3.5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {submitter && (
                      <AvatarBadge avatarId={submitter.avatarId} size="xs" />
                    )}
                    <span className="text-xs font-extrabold text-slate-700">
                      {submitter?.name ?? "Player"} submitted proof
                    </span>
                  </div>
                  <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                    +{chore.xpReward} XP / +{chore.goldReward} Gold
                  </span>
                </div>

                <h3 className="mt-2 font-display text-base font-black text-slate-900">
                  {chore.title}
                </h3>

                {chore.photoProofDataUrl && (
                  <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <img
                      src={chore.photoProofDataUrl}
                      alt={`Photo proof for ${chore.title}`}
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}

                {chore.photoProofNote && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                    “{chore.photoProofNote}”
                  </p>
                )}
              </div>

              <div className="mt-3 space-y-2">
                <input
                  type="text"
                  value={redoNoteByChore[chore.id] ?? ""}
                  onChange={(e) =>
                    setRedoNoteByChore((prev) => ({
                      ...prev,
                      [chore.id]: e.target.value,
                    }))
                  }
                  placeholder="Optional redo note if rejecting..."
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium focus:border-indigo-400 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      rejectSubmission(chore.id, redoNoteByChore[chore.id])
                    }
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl border-2 border-slate-200 px-3 py-2 text-xs font-extrabold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Request Redo
                  </button>
                  <button
                    type="button"
                    onClick={() => approveSubmission(chore.id)}
                    className="btn-tactile flex flex-1 items-center justify-center gap-1 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-3 py-2 font-display text-xs font-black text-white hover:bg-emerald-600"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    Approve
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
