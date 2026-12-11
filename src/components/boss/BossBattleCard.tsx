"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  Coins,
  Flame,
  Pencil,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { BOSS_AVATAR_EMOJI, BOSS_PRESETS } from "@/lib/rpg/constants";
import {
  addDaysToDateString,
  calculateChorePayout,
  diffCalendarDays,
  getLocalDateString,
  getWeekBounds,
} from "@/lib/rpg/engine";
import type { BossAvatar } from "@/types/chorequest";

const TIMEFRAME_PRESETS = [
  { label: "3 Days", days: 2 },
  { label: "1 Week", days: 6 },
  { label: "2 Weeks", days: 13 },
  { label: "30 Days", days: 29 },
] as const;

export function BossBattleCard() {
  const {
    activeBossBattle,
    lastBossHit,
    activeMember,
    householdMembers,
    householdChores,
    startBossBattle,
    updateBossBattle,
    dealBossDamage,
    completeOrSubmitChore,
  } = useChoreQuest();

  const [bossModalMode, setBossModalMode] = useState<"closed" | "edit" | "new">(
    "closed"
  );
  const [attackModalOpen, setAttackModalOpen] = useState(false);
  const [customDamage, setCustomDamage] = useState(50);
  const [attackNote, setAttackNote] = useState("");

  const todayStr = getLocalDateString();
  const defaultWeek = getWeekBounds();

  const [name, setName] = useState(BOSS_PRESETS[0].name);
  const [subtitle, setSubtitle] = useState(BOSS_PRESETS[0].subtitle);
  const [bossAvatar, setBossAvatar] = useState<BossAvatar>(
    BOSS_PRESETS[0].bossAvatar
  );
  const [maxHp, setMaxHp] = useState(BOSS_PRESETS[0].maxHp);
  const [groupReward, setGroupReward] = useState(BOSS_PRESETS[0].groupReward);
  const [weekStartDate, setWeekStartDate] = useState(defaultWeek.start);
  const [weekEndDate, setWeekEndDate] = useState(defaultWeek.end);

  const isAdmin = activeMember?.role === "admin";

  const quickStrikeChores = useMemo(() => {
    if (!activeMember) return [];
    return householdChores
      .filter(
        (c) =>
          c.status === "open" &&
          !c.requiresPhotoProof &&
          (c.assigneeId === activeMember.id || c.assigneeId === null)
      )
      .slice(0, 4);
  }, [householdChores, activeMember]);

  const openEditBossModal = () => {
    if (!activeBossBattle) return;
    setName(activeBossBattle.name);
    setSubtitle(activeBossBattle.subtitle);
    setBossAvatar(activeBossBattle.bossAvatar);
    setMaxHp(activeBossBattle.maxHp);
    setGroupReward(activeBossBattle.groupReward);
    setWeekStartDate(activeBossBattle.weekStartDate);
    setWeekEndDate(activeBossBattle.weekEndDate);
    setBossModalMode("edit");
  };

  const openNewBossModal = () => {
    const preset = BOSS_PRESETS[1];
    const bounds = getWeekBounds();
    setName(preset.name);
    setSubtitle(preset.subtitle);
    setBossAvatar(preset.bossAvatar);
    setMaxHp(preset.maxHp);
    setGroupReward(preset.groupReward);
    setWeekStartDate(bounds.start);
    setWeekEndDate(bounds.end);
    setBossModalMode("new");
  };

  const handleSelectPreset = (preset: (typeof BOSS_PRESETS)[number]) => {
    setName(preset.name);
    setSubtitle(preset.subtitle);
    setBossAvatar(preset.bossAvatar);
    setMaxHp(preset.maxHp);
    setGroupReward(preset.groupReward);
  };

  const applyTimeframePreset = (daysOffset: number) => {
    const anchor = weekStartDate || todayStr;
    setWeekStartDate(anchor);
    setWeekEndDate(addDaysToDateString(anchor, daysOffset));
  };

  const handleSaveBoss = (e: React.FormEvent) => {
    e.preventDefault();
    if (bossModalMode === "edit" && activeBossBattle) {
      const res = updateBossBattle({
        bossId: activeBossBattle.id,
        name,
        subtitle,
        bossAvatar,
        maxHp,
        groupReward,
        weekStartDate,
        weekEndDate,
      });
      if (res.ok) setBossModalMode("closed");
      return;
    }

    const res = startBossBattle({
      name,
      subtitle,
      bossAvatar,
      maxHp,
      groupReward,
      weekStartDate,
      weekEndDate,
    });
    if (res.ok) setBossModalMode("closed");
  };

  const handleDirectStrike = (e: React.FormEvent) => {
    e.preventDefault();
    const res = dealBossDamage({
      damage: customDamage,
      attackLabel: attackNote || "Bonus Raid Strike",
    });
    if (res.ok) {
      setAttackNote("");
      if (
        activeBossBattle &&
        activeBossBattle.currentHp - customDamage <= 0
      ) {
        setAttackModalOpen(false);
      }
    }
  };

  const handlePowerStrike = (damage: number, goldCost: number, label: string) => {
    const res = dealBossDamage({
      damage,
      goldCost,
      attackLabel: label,
    });
    if (
      res.ok &&
      activeBossBattle &&
      activeBossBattle.currentHp - damage <= 0
    ) {
      setAttackModalOpen(false);
    }
  };

  const handleQuestStrike = (choreId: string) => {
    const res = completeOrSubmitChore({ choreId });
    if (res.ok && res.bossDefeatedName) {
      setAttackModalOpen(false);
    }
  };

  const getDeadlineSummary = (start: string, end: string) => {
    const daysLeft = diffCalendarDays(todayStr, end);
    const totalDays = Math.max(1, diffCalendarDays(start, end) + 1);
    if (daysLeft < 0) {
      return {
        label: `Ended ${Math.abs(daysLeft)}d ago`,
        urgent: true,
        spanLabel: `${totalDays}-day raid`,
      };
    }
    if (daysLeft === 0) {
      return {
        label: "Ends today!",
        urgent: true,
        spanLabel: `${totalDays}-day raid`,
      };
    }
    if (daysLeft === 1) {
      return {
        label: "1 day left",
        urgent: true,
        spanLabel: `${totalDays}-day raid`,
      };
    }
    return {
      label: `${daysLeft} days left`,
      urgent: false,
      spanLabel: `${totalDays}-day raid`,
    };
  };

  const bossModalOpen = bossModalMode !== "closed";

  if (!activeBossBattle) {
    return (
      <>
        <section className="rounded-3xl border-2 border-purple-200 bg-gradient-to-br from-purple-600 to-indigo-700 p-5 text-white shadow-md">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-purple-200">
                Co-op Boss Battle
              </p>
              <h2 className="mt-1 font-display text-xl font-black">
                No Active Boss Raid
              </h2>
              <p className="mt-1 text-sm text-purple-100">
                Summon a household boss and set a target deadline!
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={openNewBossModal}
                className="btn-tactile shrink-0 rounded-2xl border-b-4 border-amber-600 bg-amber-400 px-4 py-2.5 font-display text-sm font-black text-slate-900 hover:bg-amber-300"
              >
                Summon Boss
              </button>
            )}
          </div>
        </section>
      </>
    );
  }

  const isDefeated = activeBossBattle.status === "defeated";
  const hpPercent = Math.max(
    0,
    Math.min(
      100,
      Math.round((activeBossBattle.currentHp / activeBossBattle.maxHp) * 100)
    )
  );
  const damageDone = activeBossBattle.maxHp - activeBossBattle.currentHp;
  const deadlineInfo = getDeadlineSummary(
    activeBossBattle.weekStartDate,
    activeBossBattle.weekEndDate
  );

  const sortedContributors = Object.entries(activeBossBattle.contributions)
    .map(([memberId, dmg]) => ({
      member: householdMembers.find((m) => m.id === memberId),
      dmg,
    }))
    .filter((entry) => entry.member && entry.dmg > 0)
    .sort((a, b) => b.dmg - a.dmg);

  return (
    <>
      <section
        aria-label="Household Boss Battle"
        className={`relative overflow-hidden rounded-3xl border-2 p-5 shadow-sm transition-all ${
          isDefeated
            ? "border-emerald-300 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white"
            : "border-purple-300/70 bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white"
        }`}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="relative">
              <div
                key={lastBossHit?.key ?? "idle"}
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-3xl shadow-inner ring-2 ring-white/20 ${
                  lastBossHit ? "animate-boss-shake" : ""
                }`}
              >
                <span aria-hidden="true">
                  {BOSS_AVATAR_EMOJI[activeBossBattle.bossAvatar]}
                </span>
              </div>
              {lastBossHit && (
                <span className="animate-pop-in absolute -right-4 -top-3 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-black text-white shadow-md ring-2 ring-white">
                  -{lastBossHit.amount} DMG!
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  <Swords className="h-3 w-3" />
                  {isDefeated ? "Boss Defeated!" : "Co-op Boss Raid"}
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    isDefeated
                      ? "bg-white/15 text-emerald-100"
                      : deadlineInfo.urgent
                      ? "bg-rose-500/80 text-white"
                      : "bg-white/15 text-sky-200"
                  }`}
                >
                  <Clock className="h-3 w-3" />
                  {isDefeated ? deadlineInfo.spanLabel : deadlineInfo.label}
                </span>

                <span className="text-[11px] font-semibold text-white/75">
                  {activeBossBattle.weekStartDate} →{" "}
                  {activeBossBattle.weekEndDate}
                </span>
              </div>

              <h2 className="mt-1.5 font-display text-xl font-black tracking-tight sm:text-2xl">
                {activeBossBattle.name}
              </h2>
              <p className="text-xs font-medium text-white/80">
                {activeBossBattle.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-amber-200 ring-1 ring-white/20">
              <Trophy className="h-3.5 w-3.5 text-amber-300" />
              <span>Reward: {activeBossBattle.groupReward}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!isDefeated && (
                <button
                  type="button"
                  onClick={() => setAttackModalOpen(true)}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border-b-4 border-rose-700 bg-rose-500 px-3 py-1.5 font-display text-xs font-black text-white shadow hover:bg-rose-400"
                >
                  <Swords className="h-3.5 w-3.5" />
                  Deal Damage
                </button>
              )}

              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={openEditBossModal}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/12 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/22"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit / Time Frame
                  </button>
                  <button
                    type="button"
                    onClick={openNewBossModal}
                    className="inline-flex items-center gap-1 rounded-xl bg-white/12 px-2.5 py-1.5 text-[11px] font-bold text-white/90 hover:bg-white/22"
                  >
                    <Plus className="h-3 w-3" />
                    New Boss
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Shared Boss Health Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-rose-200">
              <Shield className="h-3.5 w-3.5" />
              {isDefeated
                ? "VICTORY! 0 HP Remaining"
                : `Boss HP: ${activeBossBattle.currentHp.toLocaleString()} / ${activeBossBattle.maxHp.toLocaleString()}`}
            </span>
            <span className="text-emerald-300">
              {damageDone.toLocaleString()} DMG Dealt ({100 - hpPercent}%)
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-black/35 p-0.5 ring-1 ring-white/15">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isDefeated
                  ? "bg-gradient-to-r from-emerald-300 to-lime-300"
                  : hpPercent > 50
                  ? "bg-gradient-to-r from-rose-500 to-orange-400"
                  : "bg-gradient-to-r from-amber-400 to-rose-500"
              }`}
              style={{ width: `${isDefeated ? 100 : hpPercent}%` }}
            />
          </div>
        </div>

        {/* Team Contributions */}
        {sortedContributors.length > 0 && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/65">
              Squad Damage:
            </span>
            {sortedContributors.map(({ member, dmg }) =>
              member ? (
                <div
                  key={member.id}
                  className="flex items-center gap-1.5 rounded-full bg-white/10 py-0.5 pl-1 pr-2.5 text-xs font-bold text-white/95"
                >
                  <AvatarBadge avatarId={member.avatarId} size="xs" />
                  <span>{member.name}</span>
                  <span className="text-amber-300">{dmg}</span>
                </div>
              ) : null
            )}
          </div>
        )}
      </section>

      {/* Deal Damage / Attack Boss Modal */}
      {attackModalOpen && !isDefeated && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Deal Damage to Boss"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setAttackModalOpen(false)}
        >
          <div
            className="animate-pop-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-2xl">
                  {BOSS_AVATAR_EMOJI[activeBossBattle.bossAvatar]}
                </div>
                <div>
                  <h3 className="font-display text-xl font-black text-slate-900">
                    Attack {activeBossBattle.name}
                  </h3>
                  <p className="text-xs font-bold text-rose-600">
                    {activeBossBattle.currentHp.toLocaleString()} /{" "}
                    {activeBossBattle.maxHp.toLocaleString()} HP remaining
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttackModalOpen(false)}
                aria-label="Close attack modal"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 1. Gold Power Strikes */}
            <div className="mt-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Power Strikes (Spend Gold • You have {activeMember?.gold ?? 0}{" "}
                Gold)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={(activeMember?.gold ?? 0) < 25}
                  onClick={() =>
                    handlePowerStrike(60, 25, "Lightning Slash (Gold Strike)")
                  }
                  className="btn-tactile flex flex-col items-start rounded-2xl border-2 border-amber-200 bg-amber-50 p-3 text-left transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-1 font-display text-sm font-black text-slate-900">
                    <Zap className="h-4 w-4 fill-amber-500 text-amber-500" />
                    Quick Slash
                  </span>
                  <span className="mt-0.5 text-xs font-extrabold text-rose-600">
                    60 Boss DMG
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                    <Coins className="h-3 w-3" /> Costs 25 Gold
                  </span>
                </button>

                <button
                  type="button"
                  disabled={(activeMember?.gold ?? 0) < 50}
                  onClick={() =>
                    handlePowerStrike(140, 50, "Mega Cleave (Gold Strike)")
                  }
                  className="btn-tactile flex flex-col items-start rounded-2xl border-2 border-orange-200 bg-orange-50 p-3 text-left transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-1 font-display text-sm font-black text-slate-900">
                    <Flame className="h-4 w-4 fill-orange-500 text-orange-500" />
                    Mega Cleave
                  </span>
                  <span className="mt-0.5 text-xs font-extrabold text-rose-600">
                    140 Boss DMG
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-orange-800">
                    <Coins className="h-3 w-3" /> Costs 50 Gold
                  </span>
                </button>
              </div>
            </div>

            {/* 2. Strike via Quick Quest */}
            {quickStrikeChores.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Complete a Quest to Strike (Earns XP & Gold!)
                </p>
                <div className="mt-2 space-y-2">
                  {quickStrikeChores.map((chore) => {
                    const payout = calculateChorePayout(
                      chore,
                      activeMember?.streakCount ?? 0
                    );
                    return (
                      <div
                        key={chore.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900">
                            {chore.title}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500">
                            Deals {payout.bossDamage} DMG • +{payout.finalGold}{" "}
                            Gold
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuestStrike(chore.id)}
                          className="btn-tactile inline-flex shrink-0 items-center gap-1 rounded-xl border-b-2 border-emerald-700 bg-emerald-500 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-600"
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                          Strike
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Direct / Custom Damage */}
            <form
              onSubmit={handleDirectStrike}
              className="mt-4 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3.5"
            >
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Direct Damage / Bonus Effort Hit
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[25, 50, 100, 250].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCustomDamage(val)}
                    className={`rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                      customDamage === val
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {val} DMG
                  </button>
                ))}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-extrabold text-slate-600">
                    Damage HP
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={customDamage}
                    onChange={(e) => setCustomDamage(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-sm font-black focus:border-rose-400 focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[11px] font-extrabold text-slate-600">
                    Reason (optional)
                  </label>
                  <input
                    type="text"
                    value={attackNote}
                    onChange={(e) => setAttackNote(e.target.value)}
                    placeholder="e.g., Swept the porch together"
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium focus:border-rose-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-tactile mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 border-rose-700 bg-rose-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-rose-600"
              >
                <Swords className="h-4 w-4" />
                Deal {customDamage} Damage Now!
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit / Summon Boss Modal (with Time Frame Controls) */}
      {bossModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            bossModalMode === "edit"
              ? "Edit Active Boss & Time Frame"
              : "Summon Household Boss"
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setBossModalMode("closed")}
        >
          <div
            className="animate-pop-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-black">
                {bossModalMode === "edit"
                  ? "Edit Boss & Time Frame"
                  : "Summon Household Boss"}
              </h3>
              <button
                type="button"
                onClick={() => setBossModalMode("closed")}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {bossModalMode === "new" && (
              <div className="mt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Quick Presets
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {BOSS_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`flex items-center gap-2 rounded-2xl border-2 p-2.5 text-left text-xs font-bold transition ${
                        name === preset.name
                          ? "border-purple-400 bg-purple-50 text-purple-900"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span className="text-xl">
                        {BOSS_AVATAR_EMOJI[preset.bossAvatar]}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-extrabold">{preset.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {preset.maxHp} HP
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveBoss} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Boss Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-purple-400 focus:outline-none"
                />
              </div>

              {/* Time Frame / Deadline Controls */}
              <div className="rounded-2xl border-2 border-sky-100 bg-sky-50/70 p-3">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                  <Calendar className="h-4 w-4 text-sky-600" />
                  <span>Boss Battle Time Frame</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {TIMEFRAME_PRESETS.map((tf) => (
                    <button
                      key={tf.label}
                      type="button"
                      onClick={() => applyTimeframePreset(tf.days)}
                      className="rounded-xl border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-sky-800 hover:bg-sky-100"
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700">
                      Start Date
                    </label>
                    <input
                      type="date"
                      required
                      value={weekStartDate}
                      onChange={(e) => setWeekStartDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-extrabold text-slate-700">
                      Deadline (Beat By)
                    </label>
                    <input
                      type="date"
                      required
                      value={weekEndDate}
                      min={weekStartDate}
                      onChange={(e) => setWeekEndDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Boss Total HP (XP Goal)
                  </label>
                  <input
                    type="number"
                    min={200}
                    max={20000}
                    step={50}
                    value={maxHp}
                    onChange={(e) => setMaxHp(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-purple-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">
                    Monster Avatar
                  </label>
                  <select
                    value={bossAvatar}
                    onChange={(e) => setBossAvatar(e.target.value as BossAvatar)}
                    className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-purple-400 focus:outline-none"
                  >
                    <option value="dragon">🐉 Dragon</option>
                    <option value="kraken">🐙 Leviathan</option>
                    <option value="golem">🗿 Golem</option>
                    <option value="hydra">👾 Hydra</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Group Victory Reward
                </label>
                <input
                  type="text"
                  value={groupReward}
                  onChange={(e) => setGroupReward(e.target.value)}
                  placeholder="e.g., Friday Pizza Night 🍕"
                  required
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Subtitle / Goal Note
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-purple-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="btn-tactile mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-purple-800 bg-purple-600 px-4 py-3 font-display text-sm font-black text-white hover:bg-purple-700"
              >
                <Sparkles className="h-4 w-4" />
                {bossModalMode === "edit"
                  ? "Save Boss & Time Frame"
                  : "Launch Co-op Boss Battle"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
