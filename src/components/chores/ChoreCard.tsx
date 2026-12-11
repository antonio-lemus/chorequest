"use client";

import React from "react";
import {
  Calendar,
  Camera,
  Check,
  Clock,
  Coins,
  Pencil,
  Repeat,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { DIFFICULTY_CONFIG } from "@/lib/rpg/constants";
import {
  calculateChorePayout,
  formatRecurrenceLabel,
} from "@/lib/rpg/engine";
import type { Chore, Member } from "@/types/chorequest";

interface ChoreCardProps {
  chore: Chore;
  assignee?: Member;
  activeMember: Member | null;
  onCompleteClick: (chore: Chore) => void;
  onEditClick?: (chore: Chore) => void;
  onDeleteClick?: (choreId: string) => void;
  onTogglePhotoProof?: (chore: Chore) => void;
}

export function ChoreCard({
  chore,
  assignee,
  activeMember,
  onCompleteClick,
  onEditClick,
  onDeleteClick,
  onTogglePhotoProof,
}: ChoreCardProps) {
  const diff = DIFFICULTY_CONFIG[chore.difficulty];
  const isCompleted = chore.status === "completed";
  const isPending = chore.status === "pending_approval";
  const isAdmin = activeMember?.role === "admin";
  const canManage = isAdmin || chore.createdById === activeMember?.id;

  const payout = calculateChorePayout(chore, activeMember?.streakCount ?? 0);

  return (
    <article
      className={`group relative rounded-3xl border-2 bg-white p-4 transition-all ${
        isCompleted
          ? "border-slate-200/70 bg-slate-50/70 opacity-75"
          : isPending
          ? "border-amber-200 bg-amber-50/30"
          : "border-slate-200 hover:border-sky-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Quick-Complete Checkbox */}
        <button
          type="button"
          disabled={isCompleted || isPending}
          onClick={() => onCompleteClick(chore)}
          aria-label={
            isCompleted
              ? `${chore.title} completed`
              : isPending
              ? `${chore.title} awaiting approval`
              : `Complete ${chore.title}`
          }
          className={`btn-tactile mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 transition ${
            isCompleted
              ? "border-emerald-500 bg-emerald-500 text-white"
              : isPending
              ? "border-amber-400 bg-amber-100 text-amber-700"
              : "border-slate-300 bg-white text-transparent hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600"
          }`}
        >
          {isPending ? (
            <Clock className="h-4 w-4 text-amber-600" />
          ) : (
            <Check className="h-4 w-4 stroke-[3]" />
          )}
        </button>

        {/* Chore Details */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${diff.badgeBg} ${diff.badgeText}`}
            >
              {diff.label}
            </span>

            {chore.isOpenBounty && (
              <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                🎯 Bounty +{chore.bountyBonusPercent}%
              </span>
            )}

            {chore.rouletteBonusPercent > 0 && (
              <span className="rounded-lg bg-cyan-100 px-2 py-0.5 text-[11px] font-extrabold text-cyan-800">
                🎡 Roulette +{chore.rouletteBonusPercent}%
              </span>
            )}

            {chore.requiresPhotoProof && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-extrabold text-sky-800">
                <Camera className="h-3 w-3" />
                Photo Proof
              </span>
            )}

            {isPending && (
              <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                Awaiting Admin Approval
              </span>
            )}
          </div>

          <h3
            className={`mt-1.5 font-display text-base font-extrabold leading-snug ${
              isCompleted ? "text-slate-500 line-through" : "text-slate-900"
            }`}
          >
            {chore.title}
          </h3>

          {chore.description && (
            <p className="mt-0.5 text-xs font-medium text-slate-500 line-clamp-2">
              {chore.description}
            </p>
          )}

          {chore.rejectionNote && !isCompleted && (
            <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700">
              Admin Redo Note: {chore.rejectionNote}
            </p>
          )}

          {/* Metadata & Rewards Footer */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2 py-1 text-sky-700">
                <Zap className="h-3.5 w-3.5 fill-sky-500 text-sky-500" />+
                {payout.finalXp} XP
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2 py-1 text-amber-700">
                <Coins className="h-3.5 w-3.5 text-amber-500" />+
                {payout.finalGold} Gold
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                {chore.dueDate}
              </span>
              {chore.recurrence.frequency !== "none" && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Repeat className="h-3.5 w-3.5" />
                  {formatRecurrenceLabel(chore.recurrence)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {assignee && (
                <div className="flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-1 pr-2.5 text-[11px] font-bold text-slate-700">
                  <AvatarBadge avatarId={assignee.avatarId} size="xs" />
                  <span>{assignee.name}</span>
                </div>
              )}

              {canManage && !isCompleted && (
                <div className="flex items-center gap-1">
                  {onTogglePhotoProof && (
                    <button
                      type="button"
                      onClick={() => onTogglePhotoProof(chore)}
                      title={
                        chore.requiresPhotoProof
                          ? "Disable Photo Proof requirement"
                          : "Require Photo Proof"
                      }
                      className={`rounded-xl p-1.5 transition ${
                        chore.requiresPhotoProof
                          ? "bg-sky-100 text-sky-700 hover:bg-sky-200"
                          : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      }`}
                    >
                      <Camera className="h-4 w-4" />
                    </button>
                  )}
                  {onEditClick && (
                    <button
                      type="button"
                      onClick={() => onEditClick(chore)}
                      aria-label={`Edit ${chore.title}`}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  {onDeleteClick && (
                    <button
                      type="button"
                      onClick={() => onDeleteClick(chore.id)}
                      aria-label={`Delete ${chore.title}`}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {!isCompleted && !isPending && payout.streakMultiplier > 1 && (
        <div className="mt-2.5 flex items-center gap-1 text-[11px] font-bold text-orange-600">
          <Sparkles className="h-3 w-3" />
          Includes your {payout.streakMultiplier}x streak multiplier!
        </div>
      )}
    </article>
  );
}
