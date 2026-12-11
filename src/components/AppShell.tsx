"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Coins,
  Copy,
  Flame,
  Home,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CloudSyncModal } from "@/components/auth/CloudSyncModal";
import { AvatarBadge } from "@/components/ui/AvatarBadge";
import { CelebrationModal } from "@/components/ui/CelebrationModal";
import { ToastStack } from "@/components/ui/ToastStack";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { getLevelProgress, getStreakMultiplier } from "@/lib/rpg/engine";

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", mobileLabel: "Home", icon: Home },
  {
    href: "/bounties",
    label: "Bounty Board",
    mobileLabel: "Bounties",
    icon: Swords,
  },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    mobileLabel: "Ranks",
    icon: Trophy,
  },
  {
    href: "/store",
    label: "Reward Store",
    mobileLabel: "Store",
    icon: ShoppingBag,
  },
  { href: "/profile", label: "Profile", mobileLabel: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    db,
    syncMode,
    cloudConfigured,
    openCloudAuthModal,
    activeHousehold,
    activeMember,
    householdMembers,
    openBountyChores,
    pendingApprovalChores,
    pendingRedemptions,
    switchMember,
    toggleSound,
  } = useChoreQuest();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const levelInfo = activeMember
    ? getLevelProgress(activeMember.xp)
    : { level: 1, progressPercent: 0, xpIntoLevel: 0, xpNeededForNext: 100 };
  const streakMultiplier = activeMember
    ? getStreakMultiplier(activeMember.streakCount)
    : 1;
  const isAdmin = activeMember?.role === "admin";
  const adminBadgeCount = isAdmin
    ? pendingApprovalChores.length + pendingRedemptions.length
    : 0;

  const handleCopyInvite = () => {
    if (!activeHousehold) return;
    navigator.clipboard?.writeText(activeHousehold.inviteCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f4f7fb] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r-2 border-slate-200/80 bg-white lg:flex">
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-xl font-black tracking-tight text-slate-900">
                ChoreQuest
              </span>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
                Household RPG
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={
              db.session.soundEnabled
                ? "Mute sound effects"
                : "Enable sound effects"
            }
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            {db.session.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>

        {/* Cloud Sync Status Pill */}
        {cloudConfigured && (
          <div className="mx-4 mb-3">
            <button
              type="button"
              onClick={openCloudAuthModal}
              className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-xs font-extrabold transition ${
                syncMode === "cloud"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
              }`}
            >
              <span className="flex items-center gap-1.5">
                {syncMode === "cloud" ? (
                  <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5 text-sky-600" />
                )}
                {syncMode === "cloud" ? "Cloud Sync Live" : "Local Demo Mode"}
              </span>
              <span className="rounded-lg bg-white/80 px-1.5 py-0.5 text-[10px]">
                {syncMode === "cloud" ? "Account" : "Sign In"}
              </span>
            </button>
          </div>
        )}

        {/* Household Pill + Invite Code */}
        {activeHousehold && (
          <div className="mx-4 mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">{activeHousehold.themeEmoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-slate-800">
                  {activeHousehold.name}
                </p>
                <p className="text-[11px] font-medium text-slate-500">
                  {householdMembers.length} active players
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="mt-2 flex w-full items-center justify-between rounded-xl border border-dashed border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-sky-400 hover:text-sky-700"
            >
              <span>Code: {activeHousehold.inviteCode}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Primary Desktop Nav */}
        <nav aria-label="Main Navigation" className="flex-1 space-y-1.5 px-3">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const badgeCount =
              item.href === "/bounties"
                ? openBountyChores.length
                : item.href === "/store" && isAdmin
                ? pendingRedemptions.length
                : item.href === "/" && isAdmin
                ? pendingApprovalChores.length
                : 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 text-sm font-bold transition-all ${
                  active
                    ? "border-sky-200 bg-sky-50 text-sky-700 shadow-xs"
                    : "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-5 w-5 ${
                      active ? "text-sky-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                      item.href === "/bounties"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Active Hero Card & Quick Member Switcher */}
        {activeMember && (
          <div className="relative border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={() => setSwitcherOpen((v) => !v)}
              className="flex w-full items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-2.5 text-left transition hover:border-sky-300"
            >
              <AvatarBadge
                avatarId={activeMember.avatarId}
                size="sm"
                level={levelInfo.level}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-extrabold text-slate-900">
                    {activeMember.name}
                  </p>
                  {isAdmin && (
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-indigo-600"
                      aria-label="Admin"
                    />
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold">
                  <span className="flex items-center gap-0.5 text-amber-600">
                    <Coins className="h-3 w-3" /> {activeMember.gold}
                  </span>
                  <span className="flex items-center gap-0.5 text-orange-600">
                    <Flame className="h-3 w-3" /> {activeMember.streakCount}d
                  </span>
                </div>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            {switcherOpen && (
              <div className="animate-pop-in absolute bottom-20 left-4 right-4 z-40 rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-xl">
                <p className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Switch Active Hero
                </p>
                <div className="mt-1 space-y-1">
                  {householdMembers.map((member) => {
                    const selected = member.id === activeMember.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          switchMember(member.id);
                          setSwitcherOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold ${
                          selected
                            ? "bg-sky-50 text-sky-800"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <AvatarBadge avatarId={member.avatarId} size="xs" />
                        <span className="flex-1 truncate">{member.name}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${
                            member.role === "admin"
                              ? "bg-indigo-100 text-indigo-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {member.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200/90 bg-white/95 px-3 py-2.5 backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-1.5">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-emerald-700 bg-emerald-500 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-black leading-none text-slate-900 sm:text-base">
                ChoreQuest
              </p>
              <p className="mt-0.5 truncate text-[10px] font-bold text-slate-500 sm:text-[11px]">
                {activeHousehold?.name ?? "Household"}
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {cloudConfigured && (
              <button
                type="button"
                onClick={openCloudAuthModal}
                aria-label="Cloud sync status"
                className={`flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-extrabold ${
                  syncMode === "cloud"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-sky-100 text-sky-800"
                }`}
              >
                {syncMode === "cloud" ? (
                  <Cloud className="h-3.5 w-3.5" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">
                  {syncMode === "cloud" ? "Synced" : "Sync"}
                </span>
              </button>
            )}
            {activeMember && (
              <>
                {/* Streak pill */}
                <div
                  className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-extrabold text-orange-600 ring-1 ring-orange-200"
                  title={`Multiplier: ${streakMultiplier}x`}
                >
                  <Flame className="animate-flame h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                  <span>{activeMember.streakCount}</span>
                  {streakMultiplier > 1 && (
                    <span className="text-[10px] text-orange-700">
                      ({streakMultiplier}x)
                    </span>
                  )}
                </div>

                {/* Gold pill */}
                <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-700 ring-1 ring-amber-200">
                  <Coins className="h-3.5 w-3.5 text-amber-500" />
                  <span>{activeMember.gold}</span>
                </div>

                {/* Sound toggle */}
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label="Toggle sound effects"
                  className="rounded-full border border-slate-200 p-1.5 text-slate-500"
                >
                  {db.session.soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>

                {/* Quick Switcher Trigger */}
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((v) => !v)}
                  aria-label="Switch active hero"
                  className="relative"
                >
                  <AvatarBadge
                    avatarId={activeMember.avatarId}
                    size="xs"
                    level={levelInfo.level}
                  />
                  {adminBadgeCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
                      {adminBadgeCount}
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Quick Switcher Dropdown */}
        {switcherOpen && activeMember && (
          <div className="animate-pop-in mx-auto mt-2 max-w-4xl rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-lg">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Switch Household Hero
              </span>
              {activeHousehold && (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="text-[11px] font-bold text-sky-600"
                >
                  {copiedCode
                    ? "Copied!"
                    : `Code: ${activeHousehold.inviteCode}`}
                </button>
              )}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {householdMembers.map((member) => {
                const selected = member.id === activeMember.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      switchMember(member.id);
                      setSwitcherOpen(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold ${
                      selected
                        ? "border-sky-300 bg-sky-50 text-sky-900"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <AvatarBadge avatarId={member.avatarId} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{member.name}</p>
                      <p className="text-[10px] uppercase opacity-70">
                        {member.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="w-full min-w-0 lg:pl-68">
        <div className="mx-auto w-full max-w-5xl px-3 pb-24 pt-4 sm:px-6 lg:pb-10 lg:pt-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Bottom Tabs"
        className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-slate-200 bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around py-1.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            const badgeCount =
              item.href === "/bounties"
                ? openBountyChores.length
                : item.href === "/store" && isAdmin
                ? pendingRedemptions.length
                : item.href === "/" && isAdmin
                ? pendingApprovalChores.length
                : 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition ${
                  active ? "text-emerald-600" : "text-slate-400"
                }`}
              >
                <div
                  className={`relative flex h-7 w-11 items-center justify-center rounded-xl transition ${
                    active ? "bg-emerald-50" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {badgeCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-black text-white">
                      {badgeCount}
                    </span>
                  )}
                </div>
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ToastStack />
      <CelebrationModal />
      <CloudSyncModal />
    </div>
  );
}
