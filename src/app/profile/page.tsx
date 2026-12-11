"use client";

import React, { useState } from "react";
import {
  Award,
  Check,
  Cloud,
  CloudOff,
  Coins,
  Copy,
  Flame,
  Home,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { AVATAR_CATALOG, BADGE_DEFINITIONS } from "@/lib/rpg/constants";
import { getLevelProgress, getStreakMultiplier } from "@/lib/rpg/engine";
import type { AvatarId, UserRole } from "@/types/chorequest";

const HOUSEHOLD_EMOJIS = ["🏡", "🏰", "🚀", "🌿", "⚡", "🍕"];

export default function ProfilePage() {
  const {
    db,
    syncMode,
    cloudConfigured,
    cloudUser,
    openCloudAuthModal,
    activeHousehold,
    activeMember,
    householdMembers,
    updateProfile,
    switchMember,
    createHousehold,
    joinHousehold,
    addManagedHouseholdMember,
    resetDemoData,
  } = useChoreQuest();

  const [editName, setEditName] = useState(activeMember?.name ?? "");
  const [editAvatar, setEditAvatar] = useState<AvatarId>(
    activeMember?.avatarId ?? "fox"
  );
  const [editRole, setEditRole] = useState<UserRole>(
    activeMember?.role ?? "member"
  );

  // Sync form fields when switching hero
  React.useEffect(() => {
    if (activeMember) {
      setEditName(activeMember.name);
      setEditAvatar(activeMember.avatarId);
      setEditRole(activeMember.role);
    }
  }, [activeMember]);

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [householdMode, setHouseholdMode] = useState<"none" | "create" | "join">(
    "none"
  );

  // Create Household form
  const [newHhName, setNewHhName] = useState("");
  const [newHhEmoji, setNewHhEmoji] = useState("🏰");
  const [founderName, setFounderName] = useState("");
  const [founderAvatar, setFounderAvatar] = useState<AvatarId>("dragon");

  // Join Household form
  const [joinCode, setJoinCode] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinAvatar, setJoinAvatar] = useState<AvatarId>("cat");
  const [joinRole, setJoinRole] = useState<UserRole>("member");

  // Add Managed Member form
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemName, setNewMemName] = useState("");
  const [newMemAvatar, setNewMemAvatar] = useState<AvatarId>("bunny");
  const [newMemRole, setNewMemRole] = useState<UserRole>("member");

  if (!activeMember) {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl border-2 border-sky-200 bg-white p-6 text-center">
          <Cloud className="mx-auto h-10 w-10 text-sky-500" />
          <h1 className="mt-2 font-display text-2xl font-black text-slate-900">
            Cloud Sync Connected
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Create or join a household to build your hero profile.
          </p>
          <button
            type="button"
            onClick={openCloudAuthModal}
            className="btn-tactile mt-4 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 font-display text-sm font-black text-white"
          >
            Setup Household
          </button>
        </section>
      </div>
    );
  }

  const levelInfo = getLevelProgress(activeMember.xp);
  const multiplier = getStreakMultiplier(activeMember.streakCount);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      memberId: activeMember.id,
      name: editName,
      avatarId: editAvatar,
      role: editRole,
    });
  };

  const handleCreateHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createHousehold({
      householdName: newHhName,
      themeEmoji: newHhEmoji,
      playerName: founderName,
      avatarId: founderAvatar,
    });
    if (res.ok) {
      setNewHhName("");
      setFounderName("");
      setHouseholdMode("none");
    }
  };

  const handleJoinHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await joinHousehold({
      inviteCode: joinCode,
      playerName: joinName,
      avatarId: joinAvatar,
      role: joinRole,
    });
    if (res.ok) {
      setJoinCode("");
      setJoinName("");
      setHouseholdMode("none");
    }
  };

  const handleAddManagedMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addManagedHouseholdMember({
      name: newMemName,
      avatarId: newMemAvatar,
      role: newMemRole,
    });
    if (res.ok) {
      setNewMemName("");
      setShowAddMember(false);
    }
  };

  const handleCopyInvite = () => {
    if (!activeHousehold) return;
    navigator.clipboard?.writeText(activeHousehold.inviteCode).catch(() => {});
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Cloud Sync Banner */}
      {cloudConfigured && (
        <section
          className={`flex flex-col justify-between gap-3 rounded-3xl border-2 p-4 sm:flex-row sm:items-center ${
            syncMode === "cloud"
              ? "border-emerald-200 bg-emerald-50/70"
              : "border-sky-200 bg-sky-50/70"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                syncMode === "cloud"
                  ? "bg-emerald-500 text-white"
                  : "bg-sky-500 text-white"
              }`}
            >
              {syncMode === "cloud" ? (
                <Cloud className="h-5 w-5" />
              ) : (
                <CloudOff className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="font-display text-base font-black text-slate-900">
                {syncMode === "cloud"
                  ? "Supabase Multi-Device Sync Active"
                  : "Playing in Local Demo Mode"}
              </p>
              <p className="text-xs font-medium text-slate-600">
                {syncMode === "cloud"
                  ? `Synced to ${cloudUser?.email || "Guest Cloud Account"} in real time`
                  : "Sign in to sync your household chores, Boss HP & rewards across phones"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCloudAuthModal}
            className="btn-tactile shrink-0 rounded-2xl border-b-4 border-slate-950 bg-slate-900 px-4 py-2 font-display text-xs font-black text-white hover:bg-slate-800"
          >
            {syncMode === "cloud" ? "Manage Cloud Account" : "Enable Cloud Sync"}
          </button>
        </section>
      )}

      {/* Hero Summary Card */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <AvatarBadge
              avatarId={activeMember.avatarId}
              size="xl"
              level={levelInfo.level}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-black text-slate-900">
                  {activeMember.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${
                    activeMember.role === "admin"
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {activeMember.role === "admin" && (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {activeMember.role}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-slate-500">
                {AVATAR_CATALOG[activeMember.avatarId].name} •{" "}
                {AVATAR_CATALOG[activeMember.avatarId].title}
              </p>

              <div className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-sky-700">
                  <Zap className="h-3.5 w-3.5 fill-sky-500 text-sky-500" />
                  {activeMember.xp.toLocaleString()} Total XP
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1 text-amber-700">
                  <Coins className="h-3.5 w-3.5 text-amber-500" />
                  {activeMember.gold} Gold
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1 text-orange-700">
                  <Flame className="h-3.5 w-3.5 text-orange-500" />
                  {activeMember.streakCount}d ({multiplier}x)
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-cyan-50 px-2.5 py-1 text-cyan-700">
                  <Snowflake className="h-3.5 w-3.5 text-cyan-500" />
                  {activeMember.streakFreezes} Freeze
                  {activeMember.streakFreezes === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-5">
          <div className="mb-1 flex justify-between text-xs font-extrabold text-slate-600">
            <span>Level {levelInfo.level} Progress</span>
            <span>
              {levelInfo.xpIntoLevel} / {levelInfo.xpNeededForNext} XP
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Customize Profile Form */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5">
        <h2 className="font-display text-lg font-black text-slate-900">
          Customize Hero Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-extrabold text-slate-700">
                Display Name
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-extrabold text-slate-700">
                Household Role
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold focus:border-emerald-400 focus:outline-none"
              >
                <option value="admin">Admin (Approve chores & rewards)</option>
                <option value="member">Member (Player)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-extrabold text-slate-700">
              Choose Avatar
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {(Object.keys(AVATAR_CATALOG) as AvatarId[]).map((avatarKey) => {
                const av = AVATAR_CATALOG[avatarKey];
                const selected = editAvatar === avatarKey;
                return (
                  <button
                    key={avatarKey}
                    type="button"
                    onClick={() => setEditAvatar(avatarKey)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2 text-center transition ${
                      selected
                        ? "border-emerald-500 bg-emerald-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-2xl">{av.emoji}</span>
                    <span className="truncate text-[10px] font-bold text-slate-700">
                      {av.name.split(" ")[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="btn-tactile rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-2.5 font-display text-sm font-black text-white hover:bg-emerald-600"
          >
            Save Profile Changes
          </button>
        </form>
      </section>

      {/* Achievement Badges */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <h2 className="font-display text-lg font-black text-slate-900">
              Achievement Badges ({activeMember.earnedBadges.length}/
              {BADGE_DEFINITIONS.length})
            </h2>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = activeMember.earnedBadges.includes(badge.id);
            const currentCount = Math.min(
              badge.targetCount,
              badge.getProgress(activeMember)
            );
            const pct = Math.round((currentCount / badge.targetCount) * 100);

            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 transition ${
                  unlocked
                    ? badge.colorClass
                    : "border-slate-200 bg-slate-50/70 text-slate-500"
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                    unlocked ? "bg-white/80 shadow-xs" : "bg-slate-200/70 grayscale"
                  }`}
                >
                  {badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-black">
                      {badge.name}
                    </p>
                    {unlocked ? (
                      <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold uppercase text-emerald-700">
                        Unlocked
                      </span>
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium opacity-85">
                    {badge.description}
                  </p>
                  {!unlocked && badge.targetCount > 1 && (
                    <div className="mt-2">
                      <div className="mb-1 flex justify-between text-[10px] font-bold">
                        <span>Progress</span>
                        <span>
                          {currentCount} / {badge.targetCount}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Household & Invite Code Management */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-sky-600" />
              <h2 className="font-display text-lg font-black text-slate-900">
                Household: {activeHousehold?.themeEmoji}{" "}
                {activeHousehold?.name}
              </h2>
            </div>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Share your invite code or create/join another household.
            </p>
          </div>

          {activeHousehold && (
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
            >
              <span>Invite Code: {activeHousehold.inviteCode}</span>
              {copiedInvite ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Household Roster Switcher */}
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Users className="h-3.5 w-3.5" />
            Household Roster ({householdMembers.length})
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {householdMembers.map((member) => {
              const isCurrent = member.id === activeMember.id;
              return (
                <div
                  key={member.id}
                  className={`flex items-center justify-between rounded-2xl border-2 p-2.5 ${
                    isCurrent
                      ? "border-sky-300 bg-sky-50/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <AvatarBadge
                      avatarId={member.avatarId}
                      size="sm"
                      level={getLevelProgress(member.xp).level}
                    />
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {member.name}
                      </p>
                      <p className="text-[11px] font-bold uppercase text-slate-500">
                        {member.role} • {member.gold} Gold
                      </p>
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="rounded-xl bg-sky-100 px-2.5 py-1 text-[11px] font-extrabold text-sky-800">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchMember(member.id)}
                      className="rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700 hover:bg-slate-100"
                    >
                      Play as
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Create / Join / Add Member / Reset Action Buttons */}
        <div className="mt-5 flex flex-wrap gap-2">
          {activeMember.role === "admin" && (
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100"
            >
              <Users className="h-4 w-4" />
              Add Family Profile
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setHouseholdMode((m) => (m === "join" ? "none" : "join"))
            }
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-sky-800 hover:bg-sky-100"
          >
            <UserPlus className="h-4 w-4" />
            Join via Invite Code
          </button>

          <button
            type="button"
            onClick={() =>
              setHouseholdMode((m) => (m === "create" ? "none" : "create"))
            }
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100"
          >
            <Plus className="h-4 w-4" />
            Create New Household
          </button>

          {syncMode === "local" && (
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              Reset Demo Data
            </button>
          )}
        </div>

        {/* Add Managed Member Form */}
        {showAddMember && (
          <form
            onSubmit={handleAddManagedMember}
            className="animate-pop-in mt-4 space-y-3 rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4"
          >
            <h3 className="font-display text-base font-black text-slate-900">
              Add Family / Roommate Profile
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={newMemName}
                  onChange={(e) => setNewMemName(e.target.value)}
                  placeholder="e.g., Riley"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Avatar
                </label>
                <select
                  value={newMemAvatar}
                  onChange={(e) => setNewMemAvatar(e.target.value as AvatarId)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                >
                  {(Object.keys(AVATAR_CATALOG) as AvatarId[]).map((key) => (
                    <option key={key} value={key}>
                      {AVATAR_CATALOG[key].emoji} {AVATAR_CATALOG[key].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Role
                </label>
                <select
                  value={newMemRole}
                  onChange={(e) => setNewMemRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="btn-tactile rounded-2xl border-b-4 border-indigo-700 bg-indigo-500 px-4 py-2 font-display text-xs font-black text-white hover:bg-indigo-600"
            >
              Add to Household
            </button>
          </form>
        )}

        {/* Available Invite Codes Hint for Local Multi-Household Testing */}
        {db.households.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
            <span>Saved households:</span>
            {db.households.map((hh) => (
              <span
                key={hh.id}
                className="rounded-lg bg-slate-100 px-2 py-0.5 text-slate-700"
              >
                {hh.name} ({hh.inviteCode})
              </span>
            ))}
          </div>
        )}

        {/* Join Household Panel */}
        {householdMode === "join" && (
          <form
            onSubmit={handleJoinHousehold}
            className="animate-pop-in mt-4 space-y-3 rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-4"
          >
            <h3 className="font-display text-base font-black text-slate-900">
              Join a Household with Invite Code
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Invite Code
                </label>
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="e.g., MAPLE-2026"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold uppercase focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Your Player Name
                </label>
                <input
                  type="text"
                  required
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  placeholder="e.g., Jordan"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Avatar
                </label>
                <select
                  value={joinAvatar}
                  onChange={(e) => setJoinAvatar(e.target.value as AvatarId)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                >
                  {(Object.keys(AVATAR_CATALOG) as AvatarId[]).map((key) => (
                    <option key={key} value={key}>
                      {AVATAR_CATALOG[key].emoji} {AVATAR_CATALOG[key].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Role
                </label>
                <select
                  value={joinRole}
                  onChange={(e) => setJoinRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                >
                  <option value="member">Member (Player)</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="btn-tactile rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-4 py-2.5 font-display text-xs font-black text-white hover:bg-sky-600"
            >
              Join Household
            </button>
          </form>
        )}

        {/* Create Household Panel */}
        {householdMode === "create" && (
          <form
            onSubmit={handleCreateHousehold}
            className="animate-pop-in mt-4 space-y-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4"
          >
            <h3 className="font-display text-base font-black text-slate-900">
              Found a New Household
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {HOUSEHOLD_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setNewHhEmoji(em)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 text-lg ${
                    newHhEmoji === em
                      ? "border-emerald-500 bg-white"
                      : "border-slate-200 bg-white/70"
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Household Name
                </label>
                <input
                  type="text"
                  required
                  value={newHhName}
                  onChange={(e) => setNewHhName(e.target.value)}
                  placeholder="e.g., Sunset Loft 4B"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-700">
                  Your Admin Name
                </label>
                <input
                  type="text"
                  required
                  value={founderName}
                  onChange={(e) => setFounderName(e.target.value)}
                  placeholder="e.g., Taylor"
                  className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-extrabold text-slate-700">
                Your Avatar
              </label>
              <select
                value={founderAvatar}
                onChange={(e) => setFounderAvatar(e.target.value as AvatarId)}
                className="mt-1 w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-bold"
              >
                {(Object.keys(AVATAR_CATALOG) as AvatarId[]).map((key) => (
                  <option key={key} value={key}>
                    {AVATAR_CATALOG[key].emoji} {AVATAR_CATALOG[key].name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="btn-tactile rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 font-display text-xs font-black text-white hover:bg-emerald-600"
            >
              Create Household & Generate Invite Code
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
