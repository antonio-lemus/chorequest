"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Dices,
  Flame,
  Plus,
  Snowflake,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import { BossBattleCard } from "@/components/boss/BossBattleCard";
import { RouletteModal } from "@/components/bounties/RouletteModal";
import { ApprovalQueueSection } from "@/components/chores/ApprovalQueueSection";
import { ChoreCard } from "@/components/chores/ChoreCard";
import { ChoreFormModal } from "@/components/chores/ChoreFormModal";
import { PhotoProofModal } from "@/components/chores/PhotoProofModal";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import {
  getLevelProgress,
  getLocalDateString,
  getNextStreakMilestone,
  getStreakMultiplier,
} from "@/lib/rpg/engine";
import type { Chore } from "@/types/chorequest";

type DashboardTab = "today" | "household" | "completed";

export default function DashboardPage() {
  const {
    syncMode,
    cloudUser,
    openCloudAuthModal,
    activeHousehold,
    activeMember,
    householdMembers,
    householdChores,
    openBountyChores,
    completeOrSubmitChore,
    updateChore,
    deleteChore,
  } = useChoreQuest();

  const [activeTab, setActiveTab] = useState<DashboardTab>("today");
  const [choreModalOpen, setChoreModalOpen] = useState(false);
  const [editingChore, setEditingChore] = useState<Chore | null>(null);
  const [photoProofChore, setPhotoProofChore] = useState<Chore | null>(null);
  const [rouletteOpen, setRouletteOpen] = useState(false);

  const todayStr = getLocalDateString();

  const myTodayChores = useMemo(() => {
    if (!activeMember) return [];
    return householdChores
      .filter(
        (c) =>
          c.assigneeId === activeMember.id &&
          c.status !== "completed" &&
          c.dueDate <= todayStr
      )
      .sort((a, b) => (a.status === "pending_approval" ? 1 : -1) - (b.status === "pending_approval" ? 1 : -1));
  }, [householdChores, activeMember, todayStr]);

  const allActiveChores = useMemo(
    () =>
      householdChores.filter(
        (c) => c.status !== "completed" && c.assigneeId !== null
      ),
    [householdChores]
  );

  const completedChores = useMemo(
    () =>
      householdChores
        .filter((c) => c.status === "completed")
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")),
    [householdChores]
  );

  const visibleChores =
    activeTab === "today"
      ? myTodayChores
      : activeTab === "household"
      ? allActiveChores
      : completedChores;

  const levelInfo = activeMember
    ? getLevelProgress(activeMember.xp)
    : { level: 1, xpIntoLevel: 0, xpNeededForNext: 100, progressPercent: 0 };
  const streakMultiplier = activeMember
    ? getStreakMultiplier(activeMember.streakCount)
    : 1;
  const nextMilestone = activeMember
    ? getNextStreakMilestone(activeMember.streakCount)
    : null;

  const handleCompleteClick = (chore: Chore) => {
    if (chore.requiresPhotoProof) {
      setPhotoProofChore(chore);
      return;
    }
    completeOrSubmitChore({ choreId: chore.id });
  };

  const handleSubmitPhotoProof = (
    choreId: string,
    photoDataUrl: string,
    note: string
  ) => {
    const res = completeOrSubmitChore({
      choreId,
      photoProofDataUrl: photoDataUrl,
      photoProofNote: note,
    });
    if (res.ok) {
      setPhotoProofChore(null);
    }
  };

  const handleTogglePhotoProof = (chore: Chore) => {
    updateChore(chore.id, { requiresPhotoProof: !chore.requiresPhotoProof });
  };

  return (
    <div className="space-y-5">
      {/* Cloud User With No Household Yet */}
      {syncMode === "cloud" && cloudUser && !activeHousehold && (
        <section className="rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-6 text-center shadow-xs">
          <Sparkles className="mx-auto h-10 w-10 text-emerald-500" />
          <h1 className="mt-2 font-display text-2xl font-black text-slate-900">
            Welcome to ChoreQuest Cloud!
          </h1>
          <p className="mx-auto mt-1 max-w-md text-sm font-medium text-slate-600">
            Create your first household to start syncing quests across phones,
            or join an existing household using an invite code.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openCloudAuthModal}
              className="btn-tactile rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 font-display text-sm font-black text-white hover:bg-emerald-600"
            >
              Create or Join Household
            </button>
          </div>
        </section>
      )}

      {/* Top Hero Greeting + Streak & Level Progress Strip */}
      {activeMember && (
        <section className="grid gap-4 md:grid-cols-12">
          {/* Hero XP & Gold Card */}
          <div className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs md:col-span-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <AvatarBadge
                  avatarId={activeMember.avatarId}
                  size="lg"
                  level={levelInfo.level}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-2xl font-black text-slate-900">
                      Hey, {activeMember.name}!
                    </h1>
                    <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-indigo-700">
                      {activeMember.role}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {myTodayChores.filter((c) => c.status === "open").length}{" "}
                    assigned quest
                    {myTodayChores.filter((c) => c.status === "open").length ===
                    1
                      ? ""
                      : "s"}{" "}
                    waiting today
                  </p>
                </div>
              </div>

              <div className="hidden items-center gap-1.5 rounded-2xl border-2 border-amber-200 bg-amber-50 px-3 py-2 sm:flex">
                <Coins className="h-5 w-5 text-amber-500" />
                <div>
                  <p className="font-display text-base font-black leading-none text-amber-900">
                    {activeMember.gold}
                  </p>
                  <p className="text-[10px] font-bold uppercase text-amber-700">
                    Gold
                  </p>
                </div>
              </div>
            </div>

            {/* Level XP Progress Bar */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
                <span className="flex items-center gap-1 text-sky-700">
                  <Zap className="h-4 w-4 fill-sky-500 text-sky-500" />
                  Level {levelInfo.level}
                </span>
                <span className="text-slate-500">
                  {levelInfo.xpIntoLevel} / {levelInfo.xpNeededForNext} XP to Lv.{" "}
                  {levelInfo.level + 1}
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 ring-1 ring-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Streak Flame & Multiplier Card */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-white p-5 shadow-xs md:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm">
                  <Flame className="animate-flame h-7 w-7 fill-amber-200 text-white" />
                </div>
                <div>
                  <p className="font-display text-2xl font-black leading-none text-slate-900">
                    {activeMember.streakCount}-Day Streak
                  </p>
                  <p className="mt-1 text-xs font-bold text-orange-700">
                    Active Multiplier:{" "}
                    <span className="rounded-md bg-orange-200/70 px-1.5 py-0.5 text-orange-950">
                      {streakMultiplier}x Points
                    </span>
                  </p>
                </div>
              </div>

              <div
                className="flex items-center gap-1 rounded-xl border border-sky-200 bg-white px-2.5 py-1 text-xs font-extrabold text-sky-700"
                title="Streak Freezes protect your streak if you miss a day"
              >
                <Snowflake className="h-3.5 w-3.5 text-sky-500" />
                <span>{activeMember.streakFreezes}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-white/85 px-3 py-2 text-xs font-bold text-slate-600 ring-1 ring-orange-200/70">
              {nextMilestone ? (
                <>
                  <span>
                    {nextMilestone.targetDays - activeMember.streakCount} more
                    day
                    {nextMilestone.targetDays - activeMember.streakCount === 1
                      ? ""
                      : "s"}{" "}
                    to{" "}
                    <strong className="text-orange-700">
                      {nextMilestone.multiplier}x
                    </strong>{" "}
                    multiplier!
                  </span>
                  <Sparkles className="h-4 w-4 text-amber-500" />
                </>
              ) : (
                <>
                  <span className="text-emerald-700">
                    Max 2.0x Legendary Streak active!
                  </span>
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Active Boss Battle Health Bar */}
      <BossBattleCard />

      {/* Admin Photo Proof Approval Queue */}
      <ApprovalQueueSection />

      {/* Action Strip: New Quest + Chore Roulette + Open Bounty CTA */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingChore(null);
              setChoreModalOpen(true);
            }}
            className="btn-tactile inline-flex items-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            New Quest
          </button>

          <button
            type="button"
            onClick={() => setRouletteOpen(true)}
            className="btn-tactile inline-flex items-center gap-2 rounded-2xl border-b-4 border-cyan-700 bg-cyan-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-cyan-600"
          >
            <Dices className="h-4 w-4" />
            Chore Roulette (+20%)
          </button>
        </div>

        <Link
          href="/bounties"
          className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
        >
          <Swords className="h-4 w-4 text-amber-600" />
          <span>{openBountyChores.length} Open Bounties</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* Quest List Tabs */}
      <section aria-label="Quest List">
        <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
          {[
            {
              id: "today" as const,
              label: `Today's Assigned (${myTodayChores.length})`,
            },
            {
              id: "household" as const,
              label: `All Active (${allActiveChores.length})`,
            },
            {
              id: "completed" as const,
              label: `Completed (${completedChores.length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold transition ${
                activeTab === tab.id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {visibleChores.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-2 font-display text-lg font-black text-slate-900">
              {activeTab === "today"
                ? "All Today's Quests Cleared!"
                : activeTab === "household"
                ? "No Active Household Quests"
                : "No Completed Quests Yet"}
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-500">
              {activeTab === "today"
                ? "Grab a bonus quest from the Open Bounty Board or spin Chore Roulette!"
                : "Create a quest to start earning XP, Gold, and Boss Damage."}
            </p>
            {activeTab === "today" && openBountyChores.length > 0 && (
              <Link
                href="/bounties"
                className="btn-tactile mt-4 inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-4 py-2 font-display text-sm font-black text-slate-900"
              >
                <Swords className="h-4 w-4" />
                Visit Bounty Board
              </Link>
            )}
          </div>
        ) : (
          <div className="grid gap-3">
            {visibleChores.map((chore) => {
              const assignee = householdMembers.find(
                (m) => m.id === chore.assigneeId
              );
              return (
                <ChoreCard
                  key={chore.id}
                  chore={chore}
                  assignee={assignee}
                  activeMember={activeMember}
                  onCompleteClick={handleCompleteClick}
                  onEditClick={(c) => {
                    setEditingChore(c);
                    setChoreModalOpen(true);
                  }}
                  onDeleteClick={deleteChore}
                  onTogglePhotoProof={handleTogglePhotoProof}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* Create / Edit Chore Modal */}
      {choreModalOpen && (
        <ChoreFormModal
          open={choreModalOpen}
          editingChore={editingChore}
          onClose={() => {
            setChoreModalOpen(false);
            setEditingChore(null);
          }}
        />
      )}

      {/* Photo Proof Upload Modal */}
      <PhotoProofModal
        chore={photoProofChore}
        onClose={() => setPhotoProofChore(null)}
        onSubmit={handleSubmitPhotoProof}
      />

      {/* Chore Roulette Wheel Modal */}
      <RouletteModal
        open={rouletteOpen}
        onClose={() => setRouletteOpen(false)}
      />
    </div>
  );
}
