"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  Award,
  Coins,
  Crown,
  Flame,
  Medal,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { getLevelProgress, getStreakMultiplier } from "@/lib/rpg/engine";
import type { ActivityType } from "@/types/chorequest";

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function ActivityIcon({ type }: { type: ActivityType }) {
  switch (type) {
    case "level_up":
      return <Crown className="h-4 w-4 text-amber-500" />;
    case "boss_defeated":
    case "boss_hit":
      return <Swords className="h-4 w-4 text-purple-600" />;
    case "badge_unlocked":
      return <Award className="h-4 w-4 text-emerald-600" />;
    case "reward_redeemed":
    case "reward_fulfilled":
      return <Coins className="h-4 w-4 text-amber-600" />;
    default:
      return <Zap className="h-4 w-4 text-sky-500" />;
  }
}

export default function LeaderboardPage() {
  const { activeMember, householdMembers, householdActivities } =
    useChoreQuest();
  const [period, setPeriod] = useState<"weekly" | "allTime">("weekly");

  const rankedMembers = useMemo(() => {
    return [...householdMembers].sort((a, b) =>
      period === "weekly" ? b.weeklyXp - a.weeklyXp : b.xp - a.xp
    );
  }, [householdMembers, period]);

  const topXp = Math.max(
    1,
    rankedMembers[0]
      ? period === "weekly"
        ? rankedMembers[0].weeklyXp
        : rankedMembers[0].xp
      : 1
  );

  return (
    <div className="space-y-6">
      {/* Header + Period Switcher */}
      <section className="flex flex-col justify-between gap-3 rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
            <Trophy className="h-3.5 w-3.5" />
            Household Standings
          </span>
          <h1 className="mt-2 font-display text-2xl font-black text-slate-900">
            Leaderboard & Live Feed
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Ranked by XP earned from quests, bounties, and streak multipliers
          </p>
        </div>

        <div className="inline-flex rounded-2xl border-2 border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setPeriod("weekly")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              period === "weekly"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Weekly XP
          </button>
          <button
            type="button"
            onClick={() => setPeriod("allTime")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              period === "allTime"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All-Time XP
          </button>
        </div>
      </section>

      {/* Podium Cards (Top 3) */}
      {rankedMembers.length > 0 && (
        <section
          aria-label="Top Household Leaders"
          className="grid gap-3 sm:grid-cols-3"
        >
          {rankedMembers.slice(0, 3).map((member, index) => {
            const rank = index + 1;
            const xpVal = period === "weekly" ? member.weeklyXp : member.xp;
            const levelInfo = getLevelProgress(member.xp);
            const isMe = member.id === activeMember?.id;

            const podiumStyles =
              rank === 1
                ? "border-amber-300 bg-gradient-to-b from-amber-50 to-white ring-2 ring-amber-200/70"
                : rank === 2
                ? "border-slate-300 bg-gradient-to-b from-slate-50 to-white"
                : "border-orange-200 bg-gradient-to-b from-orange-50/70 to-white";

            return (
              <div
                key={member.id}
                className={`relative flex flex-col items-center rounded-3xl border-2 p-4 text-center ${podiumStyles}`}
              >
                <span
                  className={`mb-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black ${
                    rank === 1
                      ? "bg-amber-400 text-slate-900"
                      : rank === 2
                      ? "bg-slate-200 text-slate-800"
                      : "bg-orange-200 text-orange-900"
                  }`}
                >
                  <Medal className="h-3.5 w-3.5" />#{rank}
                </span>

                <AvatarBadge
                  avatarId={member.avatarId}
                  size="lg"
                  level={levelInfo.level}
                />

                <p className="mt-2 font-display text-lg font-black text-slate-900">
                  {member.name} {isMe && "(You)"}
                </p>

                <p className="mt-0.5 font-display text-xl font-black text-sky-600">
                  {xpVal.toLocaleString()} XP
                </p>

                <div className="mt-2 flex items-center gap-2 text-xs font-bold">
                  <span className="flex items-center gap-1 text-orange-600">
                    <Flame className="h-3.5 w-3.5" />
                    {member.streakCount}d ({getStreakMultiplier(member.streakCount)}x)
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 text-amber-600">
                    <Coins className="h-3.5 w-3.5" />
                    {member.gold}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Rankings Table */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="font-display text-lg font-black text-slate-900">
          All Players ({rankedMembers.length})
        </h2>
        <div className="mt-3 space-y-2.5">
          {rankedMembers.map((member, index) => {
            const xpVal = period === "weekly" ? member.weeklyXp : member.xp;
            const barWidth = Math.max(8, Math.round((xpVal / topXp) * 100));
            const levelInfo = getLevelProgress(member.xp);
            const isMe = member.id === activeMember?.id;

            return (
              <div
                key={member.id}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  isMe
                    ? "border-sky-300 bg-sky-50/50"
                    : "border-slate-100 bg-slate-50/70"
                }`}
              >
                <span className="w-6 text-center font-display text-base font-black text-slate-400">
                  {index + 1}
                </span>
                <AvatarBadge
                  avatarId={member.avatarId}
                  size="sm"
                  level={levelInfo.level}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-display text-sm font-extrabold text-slate-900">
                      {member.name}
                      {isMe && (
                        <span className="ml-1.5 text-xs font-bold text-sky-600">
                          (You)
                        </span>
                      )}
                    </p>
                    <span className="text-xs font-black text-sky-700">
                      {xpVal.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-500"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Household Activity Feed */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-600" />
          <h2 className="font-display text-lg font-black text-slate-900">
            Live Household Activity Feed
          </h2>
        </div>

        {householdActivities.length === 0 ? (
          <p className="mt-3 text-xs font-medium text-slate-500">
            No activity yet. Complete a quest to kick off the log!
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {householdActivities.slice(0, 25).map((event) => {
              const actor = householdMembers.find(
                (m) => m.id === event.actorId
              );
              return (
                <li key={event.id} className="flex items-start gap-3 py-3">
                  {actor ? (
                    <AvatarBadge avatarId={actor.avatarId} size="xs" />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100">
                      <ActivityIcon type={event.type} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-800">
                        {event.message}
                      </p>
                      <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                        {formatRelativeTime(event.createdAt)}
                      </span>
                    </div>
                    {event.detail && (
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        {event.detail}
                      </p>
                    )}
                    {(event.xpDelta || event.goldDelta) && (
                      <div className="mt-1.5 flex items-center gap-2">
                        {event.xpDelta && (
                          <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-extrabold text-sky-700">
                            +{event.xpDelta} XP
                          </span>
                        )}
                        {event.goldDelta && (
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                              event.goldDelta > 0
                                ? "bg-amber-50 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {event.goldDelta > 0
                              ? `+${event.goldDelta}`
                              : event.goldDelta}{" "}
                            Gold
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
