"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Camera,
  Check,
  Coins,
  Dices,
  Plus,
  Repeat,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import { RouletteModal } from "@/components/bounties/RouletteModal";
import { ChoreFormModal } from "@/components/chores/ChoreFormModal";
import { PhotoProofModal } from "@/components/chores/PhotoProofModal";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { DIFFICULTY_CONFIG } from "@/lib/rpg/constants";
import {
  calculateChorePayout,
  formatRecurrenceLabel,
} from "@/lib/rpg/engine";
import type { Chore, ChoreDifficulty } from "@/types/chorequest";

export default function BountyBoardPage() {
  const {
    activeMember,
    openBountyChores,
    claimBounty,
    completeOrSubmitChore,
  } = useChoreQuest();

  const [difficultyFilter, setDifficultyFilter] = useState<
    "all" | ChoreDifficulty
  >("all");
  const [rouletteOpen, setRouletteOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [photoProofChore, setPhotoProofChore] = useState<Chore | null>(null);

  const filteredBounties = useMemo(() => {
    if (difficultyFilter === "all") return openBountyChores;
    return openBountyChores.filter((c) => c.difficulty === difficultyFilter);
  }, [openBountyChores, difficultyFilter]);

  const handleQuickComplete = (chore: Chore) => {
    if (chore.requiresPhotoProof) {
      setPhotoProofChore(chore);
      return;
    }
    completeOrSubmitChore({ choreId: chore.id });
  };

  const handlePhotoProofSubmit = (
    choreId: string,
    photoDataUrl: string,
    note: string
  ) => {
    const res = completeOrSubmitChore({
      choreId,
      photoProofDataUrl: photoDataUrl,
      photoProofNote: note,
    });
    if (res.ok) setPhotoProofChore(null);
  };

  return (
    <div className="space-y-5">
      {/* Header + Chore Roulette Hero */}
      <section className="overflow-hidden rounded-3xl border-2 border-cyan-200 bg-gradient-to-br from-cyan-600 via-sky-600 to-indigo-700 p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
              <Swords className="h-3.5 w-3.5" />
              Open Bounty Board
            </span>
            <h1 className="mt-2 font-display text-2xl font-black sm:text-3xl">
              Claim Bounties for Bonus Gold
            </h1>
            <p className="mt-1 max-w-xl text-sm font-medium text-sky-100">
              Unassigned household chores pay an automatic +25% Bounty Bonus —
              or spin Chore Roulette for an extra +20% payout!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRouletteOpen(true)}
              className="btn-tactile inline-flex items-center gap-2 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-4 py-3 font-display text-sm font-black text-slate-900 hover:bg-amber-300"
            >
              <Dices className="h-5 w-5" />
              Spin the Wheel (+20%)
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-2xl border-2 border-white/30 bg-white/15 px-4 py-3 font-display text-sm font-black text-white hover:bg-white/25"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              Post Bounty
            </button>
          </div>
        </div>
      </section>

      {/* Difficulty Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(["all", "easy", "medium", "hard", "epic"] as const).map((tier) => {
          const active = difficultyFilter === tier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => setDifficultyFilter(tier)}
              className={`shrink-0 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold capitalize transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tier === "all"
                ? `All Bounties (${openBountyChores.length})`
                : DIFFICULTY_CONFIG[tier].label}
            </button>
          );
        })}
      </div>

      {/* Bounty Grid */}
      {filteredBounties.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-amber-400" />
          <h2 className="mt-2 font-display text-lg font-black text-slate-900">
            No Open Bounties Here
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Post a new unassigned chore to reward whoever steps up!
          </p>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {filteredBounties.map((chore) => {
            const diff = DIFFICULTY_CONFIG[chore.difficulty];
            const payout = calculateChorePayout(
              chore,
              activeMember?.streakCount ?? 0
            );
            return (
              <article
                key={chore.id}
                className="flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-4 transition hover:border-amber-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${diff.badgeBg} ${diff.badgeText}`}
                      >
                        {diff.label}
                      </span>
                      <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                        +{chore.bountyBonusPercent}% Bonus
                      </span>
                    </div>
                    {chore.requiresPhotoProof && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sky-100 px-2 py-0.5 text-[11px] font-extrabold text-sky-800">
                        <Camera className="h-3 w-3" />
                        Photo Proof
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-lg font-black text-slate-900">
                    {chore.title}
                  </h3>
                  {chore.description && (
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {chore.description}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-sky-700">
                      <Zap className="h-3.5 w-3.5 fill-sky-500 text-sky-500" />+
                      {payout.finalXp} XP
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1 text-amber-700">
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
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => claimBounty(chore.id)}
                    className="btn-tactile flex-1 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-3 py-2.5 font-display text-xs font-black text-slate-900 hover:bg-amber-300"
                  >
                    Claim Quest
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickComplete(chore)}
                    className="btn-tactile inline-flex items-center justify-center gap-1 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2.5 font-display text-xs font-black text-emerald-700 hover:bg-emerald-100"
                  >
                    <Check className="h-4 w-4 stroke-[3]" />
                    Done Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RouletteModal open={rouletteOpen} onClose={() => setRouletteOpen(false)} />

      {createOpen && (
        <ChoreFormModal
          open={createOpen}
          defaultOpenBounty={true}
          onClose={() => setCreateOpen(false)}
        />
      )}

      <PhotoProofModal
        chore={photoProofChore}
        onClose={() => setPhotoProofChore(null)}
        onSubmit={handlePhotoProofSubmit}
      />
    </div>
  );
}
