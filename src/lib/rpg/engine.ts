import {
  BADGE_DEFINITIONS,
  STREAK_MULTIPLIER_TIERS,
} from "@/lib/rpg/constants";
import type {
  BadgeId,
  Chore,
  ChoreRecurrence,
  Member,
  Weekday,
} from "@/types/chorequest";

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
  totalXp: number;
}

export interface ChorePayoutBreakdown {
  baseXp: number;
  baseGold: number;
  bonusPercent: number;
  streakMultiplier: number;
  finalXp: number;
  finalGold: number;
  bossDamage: number;
}

export interface StreakUpdateResult {
  newStreakCount: number;
  usedStreakFreeze: boolean;
  remainingFreezes: number;
  lastCompletedDate: string;
}

/**
 * Formats a Date as YYYY-MM-DD in local time without UTC shift issues.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((to.getTime() - from.getTime()) / msPerDay);
}

export function getWeekBounds(date: Date = new Date()): {
  start: string;
  end: string;
} {
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = current.getDay(); // 0 = Sun .. 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(current);
  start.setDate(current.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    start: getLocalDateString(start),
    end: getLocalDateString(end),
  };
}

/**
 * Computes RPG level and progress within the current level.
 * Level 1 -> 2 takes 100 XP, Level 2 -> 3 takes 160 XP, +60 XP per level.
 */
export function getLevelProgress(totalXp: number): LevelProgress {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeXp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 60;
  }

  return {
    level,
    currentLevelXp: safeXp - remaining,
    xpIntoLevel: remaining,
    xpNeededForNext: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
    totalXp: safeXp,
  };
}

export function getStreakMultiplier(streakCount: number): number {
  const tier = STREAK_MULTIPLIER_TIERS.find((t) => streakCount >= t.minDays);
  return tier ? tier.multiplier : 1.0;
}

export function getStreakTierLabel(streakCount: number): string {
  const tier = STREAK_MULTIPLIER_TIERS.find((t) => streakCount >= t.minDays);
  return tier ? tier.label : "1.0x Base";
}

export function getNextStreakMilestone(
  streakCount: number
): { targetDays: number; multiplier: number } | null {
  const ascending = [...STREAK_MULTIPLIER_TIERS]
    .filter((t) => t.minDays > 0)
    .sort((a, b) => a.minDays - b.minDays);
  const next = ascending.find((t) => streakCount < t.minDays);
  return next ? { targetDays: next.minDays, multiplier: next.multiplier } : null;
}

/**
 * Evaluates a member's daily streak when a chore is completed on `completedDateStr`.
 * If the member missed exactly 1 day (gap of 2 days) and has a Streak Freeze,
 * automatically consumes 1 freeze to preserve and extend the streak.
 */
export function applyDailyCompletionToStreak(
  member: Pick<Member, "streakCount" | "lastCompletedDate" | "streakFreezes">,
  completedDateStr: string
): StreakUpdateResult {
  if (!member.lastCompletedDate) {
    return {
      newStreakCount: 1,
      usedStreakFreeze: false,
      remainingFreezes: member.streakFreezes,
      lastCompletedDate: completedDateStr,
    };
  }

  const gap = diffCalendarDays(member.lastCompletedDate, completedDateStr);

  if (gap <= 0) {
    return {
      newStreakCount: Math.max(1, member.streakCount),
      usedStreakFreeze: false,
      remainingFreezes: member.streakFreezes,
      lastCompletedDate: member.lastCompletedDate,
    };
  }

  if (gap === 1) {
    return {
      newStreakCount: member.streakCount + 1,
      usedStreakFreeze: false,
      remainingFreezes: member.streakFreezes,
      lastCompletedDate: completedDateStr,
    };
  }

  // Missed days (gap >= 2): 1 missed day requires 1 freeze if available
  const missedDays = gap - 1;
  if (member.streakFreezes >= missedDays && member.streakCount > 0) {
    return {
      newStreakCount: member.streakCount + 1,
      usedStreakFreeze: true,
      remainingFreezes: member.streakFreezes - missedDays,
      lastCompletedDate: completedDateStr,
    };
  }

  return {
    newStreakCount: 1,
    usedStreakFreeze: false,
    remainingFreezes: member.streakFreezes,
    lastCompletedDate: completedDateStr,
  };
}

/**
 * Calculates final XP, Gold, and Boss Damage after bounty, roulette, and streak multipliers.
 */
export function calculateChorePayout(
  chore: Pick<
    Chore,
    "xpReward" | "goldReward" | "isOpenBounty" | "bountyBonusPercent" | "rouletteBonusPercent"
  >,
  streakCount: number
): ChorePayoutBreakdown {
  const bountyBonus = chore.isOpenBounty ? chore.bountyBonusPercent : 0;
  const rouletteBonus = chore.rouletteBonusPercent || 0;
  const bonusPercent = bountyBonus + rouletteBonus;
  const streakMultiplier = getStreakMultiplier(streakCount);

  const bonusFactor = 1 + bonusPercent / 100;
  const finalXp = Math.round(chore.xpReward * bonusFactor * streakMultiplier);
  const finalGold = Math.round(chore.goldReward * bonusFactor * streakMultiplier);

  return {
    baseXp: chore.xpReward,
    baseGold: chore.goldReward,
    bonusPercent,
    streakMultiplier,
    finalXp,
    finalGold,
    bossDamage: finalXp,
  };
}

/**
 * Computes the next due date for a recurring chore.
 * Returns null if the chore is one-off.
 */
export function getNextDueDate(
  currentDueDate: string,
  recurrence: ChoreRecurrence,
  referenceDateStr: string = getLocalDateString()
): string | null {
  if (recurrence.frequency === "none") return null;

  const anchor =
    diffCalendarDays(currentDueDate, referenceDateStr) > 0
      ? referenceDateStr
      : currentDueDate;

  if (recurrence.frequency === "daily") {
    return addDaysToDateString(anchor, 1);
  }

  if (recurrence.frequency === "weekly") {
    return addDaysToDateString(anchor, 7);
  }

  if (recurrence.frequency === "custom") {
    const days = recurrence.customDays?.length
      ? [...new Set(recurrence.customDays)].sort((a, b) => a - b)
      : ([1, 3, 5] as Weekday[]);

    for (let offset = 1; offset <= 7; offset += 1) {
      const candidateStr = addDaysToDateString(anchor, offset);
      const weekday = parseLocalDate(candidateStr).getDay() as Weekday;
      if (days.includes(weekday)) {
        return candidateStr;
      }
    }
    return addDaysToDateString(anchor, 7);
  }

  return null;
}

export function formatRecurrenceLabel(recurrence: ChoreRecurrence): string {
  switch (recurrence.frequency) {
    case "none":
      return "One-off";
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    case "custom": {
      if (!recurrence.customDays?.length) return "Custom days";
      const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      return [...recurrence.customDays]
        .sort((a, b) => a - b)
        .map((d) => labels[d])
        .join(", ");
    }
  }
}

export interface BadgeEvalContext {
  completedBefore9Am?: boolean;
  completedAllAssignedThisWeek?: boolean;
  bossDefeatedJustNow?: boolean;
}

/**
 * Returns any newly unlocked badges based on the updated member stats and context.
 */
export function evaluateNewBadges(
  member: Member,
  context: BadgeEvalContext = {}
): BadgeId[] {
  const already = new Set(member.earnedBadges);
  const newlyUnlocked: BadgeId[] = [];

  const check = (id: BadgeId, condition: boolean) => {
    if (!already.has(id) && condition) {
      newlyUnlocked.push(id);
    }
  };

  check("early_bird", member.earlyBirdCount >= 1 || Boolean(context.completedBefore9Am));
  check("bounty_hunter", member.bountiesCompleted >= 5);
  check("clean_sweep", Boolean(context.completedAllAssignedThisWeek));
  check("streak_3", member.streakCount >= 3);
  check("streak_7", member.streakCount >= 7);
  check(
    "boss_slayer",
    member.bossesDefeated >= 1 || Boolean(context.bossDefeatedJustNow)
  );
  check("epic_hero", member.epicCompleted >= 1);
  check("roulette_winner", member.rouletteCompleted >= 1);

  return newlyUnlocked;
}

export function getBadgeDefinition(id: BadgeId) {
  return BADGE_DEFINITIONS.find((b) => b.id === id);
}

export function generateInviteCode(householdName: string): string {
  const cleanPrefix = householdName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5)
    .padEnd(4, "Q");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${cleanPrefix}-${suffix}`;
}

export function createId(_prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
