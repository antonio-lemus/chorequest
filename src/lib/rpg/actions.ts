import {
  BADGE_DEFINITIONS,
  ROULETTE_BONUS_PERCENT,
  STREAK_FREEZE_COST_GOLD,
} from "@/lib/rpg/constants";
import {
  applyDailyCompletionToStreak,
  calculateChorePayout,
  createId,
  evaluateNewBadges,
  generateInviteCode,
  getLevelProgress,
  getLocalDateString,
  getNextDueDate,
  getWeekBounds,
} from "@/lib/rpg/engine";
import type {
  ActivityEvent,
  AppDatabase,
  AvatarId,
  BadgeId,
  BossAvatar,
  BossBattle,
  Chore,
  ChoreDifficulty,
  ChoreRecurrence,
  Member,
  RewardItem,
  UserRole,
} from "@/types/chorequest";

export interface ActionFeedback {
  ok: boolean;
  error?: string;
  toastTitle?: string;
  toastDetail?: string;
  xpEarned?: number;
  goldEarned?: number;
  leveledUpTo?: number;
  bossDamageDealt?: number;
  bossDefeatedName?: string;
  bossDefeatedReward?: string;
  newBadges?: BadgeId[];
  usedStreakFreeze?: boolean;
  soundType?:
    | "chore"
    | "levelUp"
    | "bossHit"
    | "bossDefeat"
    | "purchase"
    | "badge"
    | "wheelWin";
}

export interface ActionResult {
  nextDb: AppDatabase;
  feedback: ActionFeedback;
}

function appendActivity(
  activities: ActivityEvent[],
  event: Omit<ActivityEvent, "id" | "createdAt">,
  now: Date
): ActivityEvent[] {
  const created: ActivityEvent = {
    ...event,
    id: createId("act"),
    createdAt: now.toISOString(),
  };
  return [created, ...activities].slice(0, 80);
}

export function switchActiveMemberAction(
  db: AppDatabase,
  memberId: string
): ActionResult {
  const member = db.members.find((m) => m.id === memberId);
  if (!member) {
    return { nextDb: db, feedback: { ok: false, error: "Member not found." } };
  }
  return {
    nextDb: {
      ...db,
      session: {
        ...db.session,
        activeHouseholdId: member.householdId,
        activeMemberId: member.id,
      },
    },
    feedback: {
      ok: true,
      toastTitle: `Playing as ${member.name}`,
      toastDetail:
        member.role === "admin" ? "Admin Lead Mode" : "Adventurer Mode",
    },
  };
}

export function toggleSoundAction(db: AppDatabase): ActionResult {
  const nextEnabled = !db.session.soundEnabled;
  return {
    nextDb: {
      ...db,
      session: {
        ...db.session,
        soundEnabled: nextEnabled,
      },
    },
    feedback: {
      ok: true,
      toastTitle: nextEnabled ? "Sound effects on" : "Sound effects muted",
    },
  };
}

export function createHouseholdAction(
  db: AppDatabase,
  input: {
    householdName: string;
    themeEmoji: string;
    playerName: string;
    avatarId: AvatarId;
  },
  now: Date = new Date()
): ActionResult {
  const hhName = input.householdName.trim();
  const playerName = input.playerName.trim();
  if (!hhName || !playerName) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: "Please enter both a household name and your display name.",
      },
    };
  }

  const householdId = createId("hh");
  const memberId = createId("mem");
  const inviteCode = generateInviteCode(hhName);
  const { start, end } = getWeekBounds(now);
  const today = getLocalDateString(now);

  const newHousehold = {
    id: householdId,
    name: hhName,
    inviteCode,
    themeEmoji: input.themeEmoji || "🏰",
    createdAt: now.toISOString(),
    createdById: memberId,
  };

  const newMember: Member = {
    id: memberId,
    householdId,
    name: playerName,
    role: "admin",
    avatarId: input.avatarId,
    accentColor: "#6366f1",
    xp: 0,
    weeklyXp: 0,
    gold: 100,
    streakCount: 0,
    lastCompletedDate: null,
    streakFreezes: 1,
    earnedBadges: [],
    bountiesCompleted: 0,
    rouletteCompleted: 0,
    bossesDefeated: 0,
    earlyBirdCount: 0,
    epicCompleted: 0,
    createdAt: now.toISOString(),
  };

  const starterFreeze: RewardItem = {
    id: createId("rew"),
    householdId,
    title: "Streak Freeze Charm",
    description:
      "Automatically protects your daily streak if you miss one day of chores.",
    costGold: STREAK_FREEZE_COST_GOLD,
    icon: "🧊",
    category: "streak_freeze",
    isActive: true,
    createdById: memberId,
    createdAt: now.toISOString(),
  };

  const starterChore: Chore = {
    id: createId("ch"),
    householdId,
    title: "Quick Kitchen Counter Reset",
    description: "First quest for the new household! Wipe down counters.",
    difficulty: "easy",
    goldReward: 25,
    xpReward: 30,
    dueDate: today,
    recurrence: { frequency: "daily" },
    assigneeId: memberId,
    isOpenBounty: false,
    bountyBonusPercent: 0,
    rouletteBonusPercent: 0,
    requiresPhotoProof: false,
    status: "open",
    createdById: memberId,
    createdAt: now.toISOString(),
  };

  const starterBoss: BossBattle = {
    id: createId("boss"),
    householdId,
    name: "Dust Bunny Dragon",
    subtitle: "Weekly Co-op Raid • Deal damage with every completed chore!",
    bossAvatar: "dragon",
    maxHp: 1000,
    currentHp: 1000,
    groupReward: "Household Pizza Night 🍕",
    weekStartDate: start,
    weekEndDate: end,
    status: "active",
    contributions: {},
  };

  const activities = appendActivity(
    db.activities,
    {
      householdId,
      type: "member_joined",
      actorId: memberId,
      message: `${playerName} founded ${hhName}!`,
      detail: `Invite code: ${inviteCode}`,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      households: [...db.households, newHousehold],
      members: [...db.members, newMember],
      chores: [...db.chores, starterChore],
      rewards: [...db.rewards, starterFreeze],
      bossBattles: [...db.bossBattles, starterBoss],
      activities,
      session: {
        ...db.session,
        activeHouseholdId: householdId,
        activeMemberId: memberId,
      },
    },
    feedback: {
      ok: true,
      toastTitle: `Welcome to ${hhName}!`,
      toastDetail: `Share invite code ${inviteCode} with your crew.`,
      soundType: "levelUp",
    },
  };
}

export function joinHouseholdAction(
  db: AppDatabase,
  input: {
    inviteCode: string;
    playerName: string;
    avatarId: AvatarId;
    role: UserRole;
  },
  now: Date = new Date()
): ActionResult {
  const code = input.inviteCode.trim().toUpperCase();
  const playerName = input.playerName.trim();
  if (!code || !playerName) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: "Enter both an invite code and your display name.",
      },
    };
  }

  const household = db.households.find(
    (h) => h.inviteCode.toUpperCase() === code
  );
  if (!household) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: `No household matched code "${code}". Try MAPLE-2026 or check spelling.`,
      },
    };
  }

  const memberId = createId("mem");
  const newMember: Member = {
    id: memberId,
    householdId: household.id,
    name: playerName,
    role: input.role,
    avatarId: input.avatarId,
    accentColor: "#0ea5e9",
    xp: 0,
    weeklyXp: 0,
    gold: 50,
    streakCount: 0,
    lastCompletedDate: null,
    streakFreezes: 0,
    earnedBadges: [],
    bountiesCompleted: 0,
    rouletteCompleted: 0,
    bossesDefeated: 0,
    earlyBirdCount: 0,
    epicCompleted: 0,
    createdAt: now.toISOString(),
  };

  const activities = appendActivity(
    db.activities,
    {
      householdId: household.id,
      type: "member_joined",
      actorId: memberId,
      message: `${playerName} joined ${household.name}!`,
      detail: input.role === "admin" ? "Joined as Admin" : "Joined as Player",
    },
    now
  );

  return {
    nextDb: {
      ...db,
      members: [...db.members, newMember],
      activities,
      session: {
        ...db.session,
        activeHouseholdId: household.id,
        activeMemberId: memberId,
      },
    },
    feedback: {
      ok: true,
      toastTitle: `Joined ${household.name}!`,
      toastDetail: "Bonus 50 starter Gold added to your pouch.",
      soundType: "levelUp",
    },
  };
}

export function updateProfileAction(
  db: AppDatabase,
  input: {
    memberId: string;
    name: string;
    avatarId: AvatarId;
    role?: UserRole;
  }
): ActionResult {
  const cleanName = input.name.trim();
  if (!cleanName) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Display name cannot be empty." },
    };
  }

  return {
    nextDb: {
      ...db,
      members: db.members.map((m) =>
        m.id === input.memberId
          ? {
              ...m,
              name: cleanName,
              avatarId: input.avatarId,
              role: input.role ?? m.role,
            }
          : m
      ),
    },
    feedback: {
      ok: true,
      toastTitle: "Hero profile updated!",
    },
  };
}

export function createChoreAction(
  db: AppDatabase,
  input: {
    householdId: string;
    createdById: string;
    title: string;
    description: string;
    difficulty: ChoreDifficulty;
    goldReward: number;
    xpReward: number;
    dueDate: string;
    recurrence: ChoreRecurrence;
    assigneeId: string | null;
    requiresPhotoProof: boolean;
  },
  now: Date = new Date()
): ActionResult {
  const title = input.title.trim();
  if (!title) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Quest title is required." },
    };
  }

  const isOpenBounty = input.assigneeId === null;
  const newChore: Chore = {
    id: createId("ch"),
    householdId: input.householdId,
    title,
    description: input.description.trim(),
    difficulty: input.difficulty,
    goldReward: Math.max(5, Math.round(input.goldReward)),
    xpReward: Math.max(5, Math.round(input.xpReward)),
    dueDate: input.dueDate || getLocalDateString(now),
    recurrence: input.recurrence,
    assigneeId: input.assigneeId,
    isOpenBounty,
    bountyBonusPercent: isOpenBounty ? 25 : 0,
    rouletteBonusPercent: 0,
    requiresPhotoProof: input.requiresPhotoProof,
    status: "open",
    createdById: input.createdById,
    createdAt: now.toISOString(),
  };

  return {
    nextDb: {
      ...db,
      chores: [newChore, ...db.chores],
    },
    feedback: {
      ok: true,
      toastTitle: isOpenBounty ? "Posted to Bounty Board!" : "Quest created!",
      toastDetail: newChore.title,
    },
  };
}

export function updateChoreAction(
  db: AppDatabase,
  choreId: string,
  updates: Partial<
    Pick<
      Chore,
      | "title"
      | "description"
      | "difficulty"
      | "goldReward"
      | "xpReward"
      | "dueDate"
      | "recurrence"
      | "assigneeId"
      | "requiresPhotoProof"
    >
  >
): ActionResult {
  return {
    nextDb: {
      ...db,
      chores: db.chores.map((ch) => {
        if (ch.id !== choreId) return ch;
        const nextAssignee =
          updates.assigneeId !== undefined ? updates.assigneeId : ch.assigneeId;
        const isOpenBounty = nextAssignee === null;
        return {
          ...ch,
          ...updates,
          assigneeId: nextAssignee,
          isOpenBounty,
          bountyBonusPercent: isOpenBounty ? ch.bountyBonusPercent || 25 : 0,
        };
      }),
    },
    feedback: { ok: true, toastTitle: "Quest updated!" },
  };
}

export function deleteChoreAction(
  db: AppDatabase,
  choreId: string
): ActionResult {
  return {
    nextDb: {
      ...db,
      chores: db.chores.filter((c) => c.id !== choreId),
    },
    feedback: { ok: true, toastTitle: "Quest removed." },
  };
}

export function claimBountyAction(
  db: AppDatabase,
  choreId: string,
  memberId: string,
  now: Date = new Date()
): ActionResult {
  const chore = db.chores.find((c) => c.id === choreId);
  const member = db.members.find((m) => m.id === memberId);
  if (!chore || !member) {
    return { nextDb: db, feedback: { ok: false, error: "Chore not found." } };
  }
  if (chore.assigneeId !== null || chore.status !== "open") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "This bounty is already claimed." },
    };
  }

  const nextChores = db.chores.map((c) =>
    c.id === choreId
      ? {
          ...c,
          assigneeId: memberId,
          isOpenBounty: true,
          bountyBonusPercent: c.bountyBonusPercent || 25,
        }
      : c
  );

  const activities = appendActivity(
    db.activities,
    {
      householdId: chore.householdId,
      type: "bounty_claimed",
      actorId: memberId,
      message: `${member.name} claimed bounty: ${chore.title}`,
      detail: `+${chore.bountyBonusPercent || 25}% bonus payout active!`,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      chores: nextChores,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: "Bounty Claimed! 🎯",
      toastDetail: `${chore.title} (+${chore.bountyBonusPercent || 25}% bonus)`,
      soundType: "chore",
    },
  };
}

export function spinRouletteAction(
  db: AppDatabase,
  choreId: string,
  memberId: string,
  now: Date = new Date()
): ActionResult {
  const chore = db.chores.find((c) => c.id === choreId);
  const member = db.members.find((m) => m.id === memberId);
  if (!chore || !member) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "No eligible chore selected." },
    };
  }

  const nextChores = db.chores.map((c) =>
    c.id === choreId
      ? {
          ...c,
          assigneeId: memberId,
          rouletteBonusPercent: ROULETTE_BONUS_PERCENT,
        }
      : c
  );

  const activities = appendActivity(
    db.activities,
    {
      householdId: chore.householdId,
      type: "roulette_spin",
      actorId: memberId,
      message: `${member.name} spun Chore Roulette and landed on ${chore.title}!`,
      detail: `+${ROULETTE_BONUS_PERCENT}% Roulette Bonus unlocked`,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      chores: nextChores,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: `Roulette Winner! +${ROULETTE_BONUS_PERCENT}% Bonus 🎡`,
      toastDetail: `Assigned "${chore.title}" to ${member.name}`,
      soundType: "wheelWin",
    },
  };
}

function finalizeChoreReward(
  db: AppDatabase,
  chore: Chore,
  completerId: string,
  now: Date
): ActionResult {
  const member = db.members.find((m) => m.id === completerId);
  if (!member) {
    return { nextDb: db, feedback: { ok: false, error: "Member not found." } };
  }

  const todayStr = getLocalDateString(now);
  const streakResult = applyDailyCompletionToStreak(member, todayStr);
  const payout = calculateChorePayout(chore, streakResult.newStreakCount);

  const oldLevel = getLevelProgress(member.xp).level;
  const newXp = member.xp + payout.finalXp;
  const newLevel = getLevelProgress(newXp).level;
  const leveledUpTo = newLevel > oldLevel ? newLevel : undefined;

  const isEarlyBird = now.getHours() < 9;

  // Mark chore completed and materialize next recurrence if needed
  let nextChores = db.chores.map((c) =>
    c.id === chore.id
      ? {
          ...c,
          status: "completed" as const,
          completedById: completerId,
          completedAt: now.toISOString(),
          rejectionNote: undefined,
        }
      : c
  );

  const nextDue = getNextDueDate(chore.dueDate, chore.recurrence, todayStr);
  if (nextDue) {
    const regeneratedChore: Chore = {
      ...chore,
      id: createId("ch"),
      dueDate: nextDue,
      status: "open",
      rouletteBonusPercent: 0,
      photoProofDataUrl: undefined,
      photoProofNote: undefined,
      rejectionNote: undefined,
      submittedById: undefined,
      submittedAt: undefined,
      completedById: undefined,
      completedAt: undefined,
      assigneeId: chore.isOpenBounty ? null : chore.assigneeId,
      createdAt: now.toISOString(),
    };
    nextChores = [regeneratedChore, ...nextChores];
  }

  // Boss Battle damage
  let bossDefeatedName: string | undefined;
  let bossDefeatedReward: string | undefined;
  let contributorIds: string[] = [];

  const nextBosses = db.bossBattles.map((boss) => {
    if (boss.householdId !== chore.householdId || boss.status !== "active") {
      return boss;
    }
    const nextHp = Math.max(0, boss.currentHp - payout.bossDamage);
    const updatedContributions = {
      ...boss.contributions,
      [completerId]: (boss.contributions[completerId] || 0) + payout.bossDamage,
    };
    const defeatedNow = nextHp === 0;
    if (defeatedNow) {
      bossDefeatedName = boss.name;
      bossDefeatedReward = boss.groupReward;
      contributorIds = Object.keys(updatedContributions);
    }
    return {
      ...boss,
      currentHp: nextHp,
      contributions: updatedContributions,
      status: defeatedNow ? ("defeated" as const) : ("active" as const),
      defeatedAt: defeatedNow ? now.toISOString() : boss.defeatedAt,
    };
  });

  // Check Clean Sweep: zero remaining open/pending chores assigned to this member in this household
  const remainingAssigned = nextChores.filter(
    (c) =>
      c.householdId === chore.householdId &&
      c.assigneeId === completerId &&
      c.status !== "completed"
  );
  const completedAllAssignedThisWeek = remainingAssigned.length === 0;

  let newlyEarnedForActor: BadgeId[] = [];
  const nextMembers = db.members.map((m) => {
    const contributedBossDefeat =
      Boolean(bossDefeatedName) && contributorIds.includes(m.id);

    if (m.id !== completerId) {
      if (!contributedBossDefeat) return m;
      const updatedOther: Member = {
        ...m,
        bossesDefeated: m.bossesDefeated + 1,
      };
      const otherBadges = evaluateNewBadges(updatedOther, {
        bossDefeatedJustNow: true,
      });
      return {
        ...updatedOther,
        earnedBadges: [...updatedOther.earnedBadges, ...otherBadges],
      };
    }

    const updatedActor: Member = {
      ...m,
      xp: newXp,
      weeklyXp: m.weeklyXp + payout.finalXp,
      gold: m.gold + payout.finalGold,
      streakCount: streakResult.newStreakCount,
      lastCompletedDate: streakResult.lastCompletedDate,
      streakFreezes: streakResult.remainingFreezes,
      bountiesCompleted: m.bountiesCompleted + (chore.isOpenBounty ? 1 : 0),
      rouletteCompleted:
        m.rouletteCompleted + (chore.rouletteBonusPercent > 0 ? 1 : 0),
      bossesDefeated: m.bossesDefeated + (contributedBossDefeat ? 1 : 0),
      earlyBirdCount: m.earlyBirdCount + (isEarlyBird ? 1 : 0),
      epicCompleted: m.epicCompleted + (chore.difficulty === "epic" ? 1 : 0),
    };

    newlyEarnedForActor = evaluateNewBadges(updatedActor, {
      completedBefore9Am: isEarlyBird,
      completedAllAssignedThisWeek,
      bossDefeatedJustNow: contributedBossDefeat,
    });

    return {
      ...updatedActor,
      earnedBadges: [...updatedActor.earnedBadges, ...newlyEarnedForActor],
    };
  });

  // Build activity trail
  let activities = appendActivity(
    db.activities,
    {
      householdId: chore.householdId,
      type: "chore_completed",
      actorId: completerId,
      message: `${member.name} completed ${chore.title}`,
      detail: `${payout.streakMultiplier}x streak • Dealt ${payout.bossDamage} Boss DMG`,
      xpDelta: payout.finalXp,
      goldDelta: payout.finalGold,
    },
    now
  );

  if (streakResult.usedStreakFreeze) {
    activities = appendActivity(
      activities,
      {
        householdId: chore.householdId,
        type: "streak_freeze_used",
        actorId: completerId,
        message: `${member.name}'s Streak Freeze saved a ${streakResult.newStreakCount}-day streak! 🧊`,
      },
      now
    );
  }

  if (leveledUpTo) {
    activities = appendActivity(
      activities,
      {
        householdId: chore.householdId,
        type: "level_up",
        actorId: completerId,
        message: `${member.name} leveled up to Level ${leveledUpTo}! 🎉`,
      },
      now
    );
  }

  if (newlyEarnedForActor.length > 0) {
    const names = newlyEarnedForActor
      .map((id) => BADGE_DEFINITIONS.find((b) => b.id === id)?.name || id)
      .join(", ");
    activities = appendActivity(
      activities,
      {
        householdId: chore.householdId,
        type: "badge_unlocked",
        actorId: completerId,
        message: `${member.name} unlocked badge: ${names}`,
      },
      now
    );
  }

  if (bossDefeatedName) {
    activities = appendActivity(
      activities,
      {
        householdId: chore.householdId,
        type: "boss_defeated",
        actorId: completerId,
        message: `VICTORY! ${bossDefeatedName} was defeated! 🏆`,
        detail: `Unlocked group reward: ${bossDefeatedReward}`,
      },
      now
    );
  }

  let soundType: ActionFeedback["soundType"] = "chore";
  if (bossDefeatedName) soundType = "bossDefeat";
  else if (leveledUpTo) soundType = "levelUp";
  else if (newlyEarnedForActor.length > 0) soundType = "badge";

  return {
    nextDb: {
      ...db,
      members: nextMembers,
      chores: nextChores,
      bossBattles: nextBosses,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: `+${payout.finalXp} XP  •  +${payout.finalGold} Gold`,
      toastDetail: bossDefeatedName
        ? `${bossDefeatedName} defeated! Group reward unlocked!`
        : leveledUpTo
        ? `Level Up! ${member.name} is now Level ${leveledUpTo}!`
        : `${chore.title} complete`,
      xpEarned: payout.finalXp,
      goldEarned: payout.finalGold,
      leveledUpTo,
      bossDamageDealt: payout.bossDamage,
      bossDefeatedName,
      bossDefeatedReward,
      newBadges: newlyEarnedForActor,
      usedStreakFreeze: streakResult.usedStreakFreeze,
      soundType,
    },
  };
}

export function completeOrSubmitChoreAction(
  db: AppDatabase,
  input: {
    choreId: string;
    actorId: string;
    photoProofDataUrl?: string;
    photoProofNote?: string;
  },
  now: Date = new Date()
): ActionResult {
  const chore = db.chores.find((c) => c.id === input.choreId);
  const actor = db.members.find((m) => m.id === input.actorId);
  if (!chore || !actor) {
    return { nextDb: db, feedback: { ok: false, error: "Chore not found." } };
  }
  if (chore.status === "completed") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "This chore is already completed." },
    };
  }

  // Auto-claim if user completes an unassigned bounty directly
  const workingChore: Chore =
    chore.assigneeId === null
      ? {
          ...chore,
          assigneeId: input.actorId,
          isOpenBounty: true,
          bountyBonusPercent: chore.bountyBonusPercent || 25,
        }
      : chore;

  if (workingChore.requiresPhotoProof) {
    if (!input.photoProofDataUrl) {
      return {
        nextDb: db,
        feedback: {
          ok: false,
          error: "This chore requires Photo Proof before Admin approval.",
        },
      };
    }

    const nextChores = db.chores.map((c) =>
      c.id === workingChore.id
        ? {
            ...workingChore,
            status: "pending_approval" as const,
            photoProofDataUrl: input.photoProofDataUrl,
            photoProofNote: input.photoProofNote?.trim() || undefined,
            rejectionNote: undefined,
            submittedById: input.actorId,
            submittedAt: now.toISOString(),
          }
        : c
    );

    const activities = appendActivity(
      db.activities,
      {
        householdId: workingChore.householdId,
        type: "chore_submitted",
        actorId: input.actorId,
        message: `${actor.name} submitted photo proof for ${workingChore.title}`,
        detail: "Waiting in Admin approval queue",
      },
      now
    );

    return {
      nextDb: {
        ...db,
        chores: nextChores,
        activities,
      },
      feedback: {
        ok: true,
        toastTitle: "Photo proof submitted! 📸",
        toastDetail: "Sent to Admin approval queue.",
        soundType: "chore",
      },
    };
  }

  return finalizeChoreReward(db, workingChore, input.actorId, now);
}

export function approveChoreSubmissionAction(
  db: AppDatabase,
  input: { choreId: string; adminId: string },
  now: Date = new Date()
): ActionResult {
  const admin = db.members.find((m) => m.id === input.adminId);
  const chore = db.chores.find((c) => c.id === input.choreId);
  if (!admin || admin.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can approve chores." },
    };
  }
  if (!chore || chore.status !== "pending_approval") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Submission not found in queue." },
    };
  }

  const completerId = chore.submittedById || chore.assigneeId || admin.id;
  return finalizeChoreReward(db, chore, completerId, now);
}

export function rejectChoreSubmissionAction(
  db: AppDatabase,
  input: { choreId: string; adminId: string; reason?: string },
  now: Date = new Date()
): ActionResult {
  const admin = db.members.find((m) => m.id === input.adminId);
  const chore = db.chores.find((c) => c.id === input.choreId);
  if (!admin || admin.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can review submissions." },
    };
  }
  if (!chore || chore.status !== "pending_approval") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Submission not found." },
    };
  }

  const reason = input.reason?.trim() || "Please double-check and upload a clearer photo.";
  const nextChores = db.chores.map((c) =>
    c.id === chore.id
      ? {
          ...c,
          status: "open" as const,
          photoProofDataUrl: undefined,
          photoProofNote: undefined,
          submittedById: undefined,
          submittedAt: undefined,
          rejectionNote: reason,
        }
      : c
  );

  const activities = appendActivity(
    db.activities,
    {
      householdId: chore.householdId,
      type: "chore_rejected",
      actorId: admin.id,
      message: `${admin.name} requested a redo on ${chore.title}`,
      detail: reason,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      chores: nextChores,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: "Sent back for redo",
      toastDetail: chore.title,
    },
  };
}

export function createRewardAction(
  db: AppDatabase,
  input: {
    householdId: string;
    createdById: string;
    title: string;
    description: string;
    costGold: number;
    icon: string;
  },
  now: Date = new Date()
): ActionResult {
  const creator = db.members.find((m) => m.id === input.createdById);
  if (!creator || creator.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can create rewards." },
    };
  }
  const title = input.title.trim();
  if (!title) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Reward title is required." },
    };
  }

  const newReward: RewardItem = {
    id: createId("rew"),
    householdId: input.householdId,
    title,
    description: input.description.trim() || "Custom household reward",
    costGold: Math.max(10, Math.round(input.costGold)),
    icon: input.icon || "🎁",
    category: "custom",
    isActive: true,
    createdById: input.createdById,
    createdAt: now.toISOString(),
  };

  return {
    nextDb: {
      ...db,
      rewards: [newReward, ...db.rewards],
    },
    feedback: {
      ok: true,
      toastTitle: "Reward added to Store!",
      toastDetail: `${newReward.title} — ${newReward.costGold} Gold`,
    },
  };
}

export function deleteRewardAction(
  db: AppDatabase,
  rewardId: string
): ActionResult {
  return {
    nextDb: {
      ...db,
      rewards: db.rewards.filter((r) => r.id !== rewardId),
    },
    feedback: { ok: true, toastTitle: "Reward removed from Store." },
  };
}

export function redeemRewardAction(
  db: AppDatabase,
  input: { rewardId: string; memberId: string },
  now: Date = new Date()
): ActionResult {
  const reward = db.rewards.find((r) => r.id === input.rewardId);
  const member = db.members.find((m) => m.id === input.memberId);
  if (!reward || !member) {
    return { nextDb: db, feedback: { ok: false, error: "Reward not found." } };
  }
  if (member.gold < reward.costGold) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: `Need ${reward.costGold - member.gold} more Gold to unlock this reward.`,
      },
    };
  }

  const isFreeze = reward.category === "streak_freeze";

  const nextMembers = db.members.map((m) =>
    m.id === member.id
      ? {
          ...m,
          gold: m.gold - reward.costGold,
          streakFreezes: m.streakFreezes + (isFreeze ? 1 : 0),
        }
      : m
  );

  const redemption = {
    id: createId("red"),
    householdId: reward.householdId,
    rewardId: reward.id,
    rewardTitle: reward.title,
    rewardIcon: reward.icon,
    costGold: reward.costGold,
    memberId: member.id,
    status: isFreeze ? ("fulfilled" as const) : ("pending" as const),
    createdAt: now.toISOString(),
    resolvedAt: isFreeze ? now.toISOString() : undefined,
  };

  const activities = appendActivity(
    db.activities,
    {
      householdId: reward.householdId,
      type: "reward_redeemed",
      actorId: member.id,
      message: `${member.name} redeemed ${reward.title} (${reward.costGold} Gold)`,
      detail: isFreeze
        ? "Added +1 Streak Freeze to inventory 🧊"
        : "Ticket sent to Admin fulfillment queue",
      goldDelta: -reward.costGold,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      members: nextMembers,
      redemptions: [redemption, ...db.redemptions],
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: isFreeze ? "Streak Freeze Equipped! 🧊" : "Reward Claimed! 🎁",
      toastDetail: isFreeze
        ? "Your next missed day is protected."
        : `Admin ticket created for ${reward.title}`,
      soundType: "purchase",
    },
  };
}

export function resolveRedemptionAction(
  db: AppDatabase,
  input: {
    redemptionId: string;
    adminId: string;
    decision: "fulfilled" | "refunded";
  },
  now: Date = new Date()
): ActionResult {
  const admin = db.members.find((m) => m.id === input.adminId);
  const ticket = db.redemptions.find((r) => r.id === input.redemptionId);
  if (!admin || admin.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can fulfill rewards." },
    };
  }
  if (!ticket || ticket.status !== "pending") {
    return { nextDb: db, feedback: { ok: false, error: "Ticket not pending." } };
  }

  const nextRedemptions = db.redemptions.map((r) =>
    r.id === ticket.id
      ? {
          ...r,
          status: input.decision,
          resolvedAt: now.toISOString(),
          resolvedById: admin.id,
        }
      : r
  );

  const nextMembers =
    input.decision === "refunded"
      ? db.members.map((m) =>
          m.id === ticket.memberId
            ? { ...m, gold: m.gold + ticket.costGold }
            : m
        )
      : db.members;

  const recipient = db.members.find((m) => m.id === ticket.memberId);
  const activities = appendActivity(
    db.activities,
    {
      householdId: ticket.householdId,
      type: "reward_fulfilled",
      actorId: admin.id,
      message:
        input.decision === "fulfilled"
          ? `${admin.name} fulfilled ${recipient?.name || "member"}'s ${ticket.rewardTitle}`
          : `${admin.name} refunded ${ticket.costGold} Gold for ${ticket.rewardTitle}`,
    },
    now
  );

  return {
    nextDb: {
      ...db,
      members: nextMembers,
      redemptions: nextRedemptions,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle:
        input.decision === "fulfilled"
          ? "Reward Ticket Fulfilled! ✅"
          : "Gold Refunded",
      toastDetail: ticket.rewardTitle,
      soundType: "purchase",
    },
  };
}

export function startBossBattleAction(
  db: AppDatabase,
  input: {
    householdId: string;
    adminId: string;
    name: string;
    subtitle: string;
    bossAvatar: BossAvatar;
    maxHp: number;
    groupReward: string;
    weekStartDate?: string;
    weekEndDate?: string;
  },
  now: Date = new Date()
): ActionResult {
  const admin = db.members.find((m) => m.id === input.adminId);
  if (!admin || admin.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can launch a Boss Battle." },
    };
  }
  const { start, end } = getWeekBounds(now);
  const weekStartDate = input.weekStartDate || start;
  const weekEndDate = input.weekEndDate || end;
  if (weekEndDate < weekStartDate) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: "Boss deadline must be on or after the start date.",
      },
    };
  }

  const newBoss: BossBattle = {
    id: createId("boss"),
    householdId: input.householdId,
    name: input.name.trim() || "Mystery Mess Boss",
    subtitle:
      input.subtitle.trim() ||
      "Co-op Raid • Every completed chore deals damage!",
    bossAvatar: input.bossAvatar,
    maxHp: Math.max(200, Math.round(input.maxHp)),
    currentHp: Math.max(200, Math.round(input.maxHp)),
    groupReward: input.groupReward.trim() || "Household Pizza Party 🍕",
    weekStartDate,
    weekEndDate,
    status: "active",
    contributions: {},
  };

  const nextBosses = [
    newBoss,
    ...db.bossBattles.filter(
      (b) => !(b.householdId === input.householdId && b.status === "active")
    ),
  ];

  return {
    nextDb: {
      ...db,
      bossBattles: nextBosses,
    },
    feedback: {
      ok: true,
      toastTitle: `New Boss Appeared: ${newBoss.name}! ⚔️`,
      toastDetail: `Target: ${weekStartDate} → ${weekEndDate}`,
      soundType: "levelUp",
    },
  };
}

export function updateBossBattleAction(
  db: AppDatabase,
  input: {
    bossId: string;
    adminId: string;
    name: string;
    subtitle: string;
    bossAvatar: BossAvatar;
    maxHp: number;
    groupReward: string;
    weekStartDate: string;
    weekEndDate: string;
  },
  now: Date = new Date()
): ActionResult {
  const admin = db.members.find((m) => m.id === input.adminId);
  if (!admin || admin.role !== "admin") {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Only Admins can edit the Boss Battle." },
    };
  }
  const existing = db.bossBattles.find((b) => b.id === input.bossId);
  if (!existing) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "Boss Battle not found." },
    };
  }
  if (input.weekEndDate < input.weekStartDate) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: "End date must be on or after the start date.",
      },
    };
  }

  const nextMaxHp = Math.max(200, Math.round(input.maxHp));
  const damageAlreadyDealt = Math.max(0, existing.maxHp - existing.currentHp);
  const nextCurrentHp =
    existing.status === "defeated"
      ? 0
      : Math.max(0, nextMaxHp - damageAlreadyDealt);
  const defeatedNow = existing.status === "active" && nextCurrentHp === 0;

  const nextBosses = db.bossBattles.map((b) =>
    b.id === existing.id
      ? {
          ...b,
          name: input.name.trim() || b.name,
          subtitle: input.subtitle.trim() || b.subtitle,
          bossAvatar: input.bossAvatar,
          maxHp: nextMaxHp,
          currentHp: nextCurrentHp,
          groupReward: input.groupReward.trim() || b.groupReward,
          weekStartDate: input.weekStartDate,
          weekEndDate: input.weekEndDate,
          status: defeatedNow ? ("defeated" as const) : b.status,
          defeatedAt: defeatedNow ? now.toISOString() : b.defeatedAt,
        }
      : b
  );

  return {
    nextDb: {
      ...db,
      bossBattles: nextBosses,
    },
    feedback: {
      ok: true,
      toastTitle: "Boss Battle updated! 🛡️",
      toastDetail: `Time frame: ${input.weekStartDate} → ${input.weekEndDate}`,
    },
  };
}

export function dealBossDamageAction(
  db: AppDatabase,
  input: {
    householdId: string;
    memberId: string;
    damage: number;
    goldCost?: number;
    attackLabel?: string;
  },
  now: Date = new Date()
): ActionResult {
  const member = db.members.find((m) => m.id === input.memberId);
  if (!member) {
    return { nextDb: db, feedback: { ok: false, error: "Player not found." } };
  }
  const boss = db.bossBattles.find(
    (b) => b.householdId === input.householdId && b.status === "active"
  );
  if (!boss) {
    return {
      nextDb: db,
      feedback: { ok: false, error: "No active Boss Battle to attack." },
    };
  }

  const dmg = Math.max(1, Math.round(input.damage));
  const goldCost = Math.max(0, Math.round(input.goldCost || 0));
  if (goldCost > 0 && member.gold < goldCost) {
    return {
      nextDb: db,
      feedback: {
        ok: false,
        error: `Need ${goldCost - member.gold} more Gold for this Power Strike.`,
      },
    };
  }

  const actualDamage = Math.min(boss.currentHp, dmg);
  const nextHp = Math.max(0, boss.currentHp - dmg);
  const defeatedNow = nextHp === 0;
  const updatedContributions = {
    ...boss.contributions,
    [member.id]: (boss.contributions[member.id] || 0) + actualDamage,
  };
  const contributorIds = Object.keys(updatedContributions);

  const nextBosses = db.bossBattles.map((b) =>
    b.id === boss.id
      ? {
          ...b,
          currentHp: nextHp,
          contributions: updatedContributions,
          status: defeatedNow ? ("defeated" as const) : ("active" as const),
          defeatedAt: defeatedNow ? now.toISOString() : b.defeatedAt,
        }
      : b
  );

  let newlyEarnedForActor: BadgeId[] = [];
  const nextMembers = db.members.map((m) => {
    const isActor = m.id === member.id;
    const contributedDefeat = defeatedNow && contributorIds.includes(m.id);

    if (!isActor && !contributedDefeat) return m;

    const updated: Member = {
      ...m,
      gold: isActor ? m.gold - goldCost : m.gold,
      bossesDefeated: m.bossesDefeated + (contributedDefeat ? 1 : 0),
    };

    const unlocked = evaluateNewBadges(updated, {
      bossDefeatedJustNow: contributedDefeat,
    });
    if (isActor) newlyEarnedForActor = unlocked;

    return {
      ...updated,
      earnedBadges: [...updated.earnedBadges, ...unlocked],
    };
  });

  const attackTitle = input.attackLabel?.trim() || "Direct Boss Strike";
  let activities = appendActivity(
    db.activities,
    {
      householdId: boss.householdId,
      type: "boss_hit",
      actorId: member.id,
      message: `${member.name} hit ${boss.name} for ${actualDamage} DMG! ⚔️`,
      detail:
        goldCost > 0
          ? `${attackTitle} (-${goldCost} Gold)`
          : attackTitle,
      goldDelta: goldCost > 0 ? -goldCost : undefined,
    },
    now
  );

  if (defeatedNow) {
    activities = appendActivity(
      activities,
      {
        householdId: boss.householdId,
        type: "boss_defeated",
        actorId: member.id,
        message: `VICTORY! ${boss.name} was defeated! 🏆`,
        detail: `Unlocked group reward: ${boss.groupReward}`,
      },
      now
    );
  }

  return {
    nextDb: {
      ...db,
      members: nextMembers,
      bossBattles: nextBosses,
      activities,
    },
    feedback: {
      ok: true,
      toastTitle: defeatedNow
        ? `${boss.name} Defeated! 🏆`
        : `Dealt ${actualDamage} Boss DMG! ⚔️`,
      toastDetail: defeatedNow
        ? `Group reward unlocked: ${boss.groupReward}`
        : `${nextHp.toLocaleString()} HP remaining on ${boss.name}`,
      bossDamageDealt: actualDamage,
      bossDefeatedName: defeatedNow ? boss.name : undefined,
      bossDefeatedReward: defeatedNow ? boss.groupReward : undefined,
      newBadges: newlyEarnedForActor,
      soundType: defeatedNow ? "bossDefeat" : "bossHit",
    },
  };
}
