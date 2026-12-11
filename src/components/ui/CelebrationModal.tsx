"use client";

import { Award, Crown, Sparkles, Swords } from "lucide-react";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { BADGE_DEFINITIONS } from "@/lib/rpg/constants";

export function CelebrationModal() {
  const { celebration, dismissCelebration } = useChoreQuest();

  if (!celebration) return null;

  const isBoss = celebration.kind === "boss_defeat";
  const isLevel = celebration.kind === "level_up";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={dismissCelebration}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-3xl border-2 border-white/80 bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl shadow-inner ${
            isBoss
              ? "bg-gradient-to-br from-purple-500 to-rose-500 text-white"
              : isLevel
              ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white"
              : "bg-gradient-to-br from-emerald-400 to-teal-500 text-white"
          }`}
        >
          {isBoss ? (
            <Swords className="h-10 w-10" />
          ) : isLevel ? (
            <Crown className="h-10 w-10" />
          ) : (
            <Award className="h-10 w-10" />
          )}
        </div>

        <p className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-800">
          <Sparkles className="h-3.5 w-3.5" />
          {isBoss
            ? "Boss Defeated!"
            : isLevel
            ? "Hero Rank Up!"
            : "Achievement Unlocked!"}
        </p>

        <h2 className="mt-3 font-display text-2xl font-black text-slate-900">
          {celebration.title}
        </h2>
        <p className="mt-1.5 text-sm font-medium text-slate-600">
          {celebration.subtitle}
        </p>

        {celebration.groupReward && (
          <div className="mt-4 rounded-2xl border-2 border-purple-200 bg-purple-50 p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-purple-700">
              Group Reward Unlocked
            </p>
            <p className="mt-1 font-display text-lg font-extrabold text-purple-950">
              {celebration.groupReward}
            </p>
          </div>
        )}

        {celebration.badgeIds && celebration.badgeIds.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {celebration.badgeIds.map((id) => {
              const badge = BADGE_DEFINITIONS.find((b) => b.id === id);
              if (!badge) return null;
              return (
                <div
                  key={id}
                  className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-left ${badge.colorClass}`}
                >
                  <span className="text-xl">{badge.icon}</span>
                  <div>
                    <p className="text-xs font-extrabold">{badge.name}</p>
                    <p className="text-[11px] opacity-80">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={dismissCelebration}
          className="btn-tactile mt-6 w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 font-display text-base font-extrabold text-white hover:bg-emerald-600"
        >
          Keep Questing!
        </button>
      </div>
    </div>
  );
}
