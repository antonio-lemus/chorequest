"use client";

import React, { useState } from "react";
import {
  Check,
  Coins,
  Gift,
  Plus,
  RotateCcw,
  ShoppingBag,
  Snowflake,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";

const REWARD_ICONS = ["🎬", "🍽️", "🧋", "🍕", "🎮", "🛌", "🍦", "🎁", "🚗", "💵"];

export default function RewardStorePage() {
  const {
    activeMember,
    householdMembers,
    householdRewards,
    householdRedemptions,
    pendingRedemptions,
    createReward,
    deleteReward,
    redeemReward,
    resolveRedemption,
  } = useChoreQuest();

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [costGold, setCostGold] = useState(150);
  const [icon, setIcon] = useState("🎁");

  const isAdmin = activeMember?.role === "admin";
  const myGold = activeMember?.gold ?? 0;

  const handleCreateReward = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createReward({ title, description, costGold, icon });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setCostGold(150);
      setIcon("🎁");
      setCreateOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Store Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 p-5 text-slate-950 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/30 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-950">
            <ShoppingBag className="h-3.5 w-3.5" />
            Household Reward Store
          </span>
          <h1 className="mt-2 font-display text-2xl font-black sm:text-3xl">
            Spend Your Earned Gold
          </h1>
          <p className="mt-1 text-sm font-semibold text-amber-950/85">
            Redeem household perks or stock up on Streak Freezes to protect your
            multiplier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow-sm">
            <Coins className="h-5 w-5 text-amber-500" />
            <div>
              <p className="font-display text-lg font-black leading-none text-slate-900">
                {myGold}
              </p>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Your Gold
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-white/90 px-3.5 py-2.5 shadow-sm">
            <Snowflake className="h-5 w-5 text-sky-500" />
            <div>
              <p className="font-display text-lg font-black leading-none text-slate-900">
                {activeMember?.streakFreezes ?? 0}
              </p>
              <p className="text-[10px] font-bold uppercase text-slate-500">
                Freezes
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-slate-950 bg-slate-900 px-4 py-3 font-display text-xs font-black text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              New Reward
            </button>
          )}
        </div>
      </section>

      {/* Admin Fulfillment Queue */}
      {isAdmin && pendingRedemptions.length > 0 && (
        <section
          aria-label="Reward Fulfillment Queue"
          className="rounded-3xl border-2 border-indigo-200 bg-indigo-50/70 p-4 sm:p-5"
        >
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-lg font-black text-slate-900">
              Admin Fulfillment Queue ({pendingRedemptions.length})
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-600">
            Household members redeemed these rewards and are waiting for
            fulfillment.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {pendingRedemptions.map((ticket) => {
              const requester = householdMembers.find(
                (m) => m.id === ticket.memberId
              );
              return (
                <div
                  key={ticket.id}
                  className="flex flex-col justify-between rounded-2xl border-2 border-indigo-100 bg-white p-3.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{ticket.rewardIcon}</span>
                      <div>
                        <p className="font-display text-sm font-black text-slate-900">
                          {ticket.rewardTitle}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                          {requester && (
                            <AvatarBadge avatarId={requester.avatarId} size="xs" />
                          )}
                          <span>Claimed by {requester?.name ?? "Member"}</span>
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                      {ticket.costGold} Gold
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveRedemption(ticket.id, "refunded")}
                      className="flex flex-1 items-center justify-center gap-1 rounded-xl border-2 border-slate-200 px-3 py-2 text-xs font-extrabold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveRedemption(ticket.id, "fulfilled")}
                      className="btn-tactile flex flex-1 items-center justify-center gap-1 rounded-xl border-b-4 border-emerald-700 bg-emerald-500 px-3 py-2 font-display text-xs font-black text-white hover:bg-emerald-600"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                      Fulfill
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Reward Catalog Grid */}
      <section aria-label="Available Rewards">
        <h2 className="mb-3 font-display text-lg font-black text-slate-900">
          Available Perks & Power-Ups
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {householdRewards.map((reward) => {
            const canAfford = myGold >= reward.costGold;
            const isFreeze = reward.category === "streak_freeze";

            return (
              <article
                key={reward.id}
                className={`flex flex-col justify-between rounded-3xl border-2 bg-white p-4 transition ${
                  isFreeze
                    ? "border-sky-200 bg-gradient-to-b from-sky-50/60 to-white"
                    : "border-slate-200"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                      {reward.icon}
                    </div>
                    <div className="flex items-center gap-1">
                      {isFreeze && (
                        <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-800">
                          Power-Up
                        </span>
                      )}
                      {isAdmin && !isFreeze && (
                        <button
                          type="button"
                          onClick={() => deleteReward(reward.id)}
                          aria-label={`Delete ${reward.title}`}
                          className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-black text-slate-900">
                    {reward.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {reward.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1 font-display text-base font-black text-amber-600">
                    <Coins className="h-4 w-4 text-amber-500" />
                    {reward.costGold} Gold
                  </span>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => redeemReward(reward.id)}
                    className={`btn-tactile rounded-2xl px-4 py-2 font-display text-xs font-black transition ${
                      canAfford
                        ? "border-b-4 border-emerald-700 bg-emerald-500 text-white hover:bg-emerald-600"
                        : "cursor-not-allowed border-2 border-slate-200 bg-slate-100 text-slate-400"
                    }`}
                  >
                    {canAfford ? "Redeem" : `Need ${reward.costGold - myGold}`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Redemption Tickets */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-purple-600" />
          <h2 className="font-display text-lg font-black text-slate-900">
            Redemption Ticket History
          </h2>
        </div>

        {householdRedemptions.length === 0 ? (
          <p className="mt-3 text-xs font-medium text-slate-500">
            No rewards redeemed yet. Complete quests to stack Gold!
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {householdRedemptions.slice(0, 12).map((ticket) => {
              const member = householdMembers.find(
                (m) => m.id === ticket.memberId
              );
              return (
                <div
                  key={ticket.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{ticket.rewardIcon}</span>
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {ticket.rewardTitle}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {member?.name ?? "Player"} • {ticket.costGold} Gold
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold capitalize ${
                      ticket.status === "fulfilled"
                        ? "bg-emerald-100 text-emerald-700"
                        : ticket.status === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {ticket.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Admin Create Reward Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Custom Reward"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="animate-pop-in w-full max-w-md rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-black text-slate-900">
                Add Household Reward
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReward} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Icon
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {REWARD_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setIcon(emoji)}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-lg ${
                        icon === emoji
                          ? "border-amber-500 bg-amber-50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Reward Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Pick Friday's Takeout Spot"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-semibold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g., Winner picks restaurant & dessert!"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-medium focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Gold Cost
                </label>
                <input
                  type="number"
                  min={10}
                  max={10000}
                  step={10}
                  value={costGold}
                  onChange={(e) => setCostGold(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="btn-tactile mt-2 w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-3 font-display text-sm font-black text-white hover:bg-emerald-600"
              >
                Publish Reward to Store
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
