import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "@/lib/data/seed";
import {
  approveChoreSubmissionAction,
  claimBountyAction,
  completeOrSubmitChoreAction,
  createHouseholdAction,
  dealBossDamageAction,
  joinHouseholdAction,
  redeemRewardAction,
  rejectChoreSubmissionAction,
  resolveRedemptionAction,
  spinRouletteAction,
  updateBossBattleAction,
} from "@/lib/rpg/actions";
import {
  applyDailyCompletionToStreak,
  calculateChorePayout,
  getLevelProgress,
  getNextDueDate,
  getStreakMultiplier,
} from "@/lib/rpg/engine";

describe("ChoreQuest RPG Engine", () => {
  it("computes progressive RPG levels cleanly", () => {
    expect(getLevelProgress(0)).toMatchObject({
      level: 1,
      xpIntoLevel: 0,
      xpNeededForNext: 100,
    });
    expect(getLevelProgress(100)).toMatchObject({
      level: 2,
      xpIntoLevel: 0,
      xpNeededForNext: 160,
    });
    expect(getLevelProgress(260)).toMatchObject({
      level: 3,
      xpIntoLevel: 0,
      xpNeededForNext: 220,
    });
  });

  it("applies streak multipliers at 3, 7, and 14 days", () => {
    expect(getStreakMultiplier(0)).toBe(1);
    expect(getStreakMultiplier(2)).toBe(1);
    expect(getStreakMultiplier(3)).toBe(1.25);
    expect(getStreakMultiplier(7)).toBe(1.5);
    expect(getStreakMultiplier(14)).toBe(2);
  });

  it("auto-consumes a Streak Freeze when exactly 1 day was missed", () => {
    const result = applyDailyCompletionToStreak(
      {
        streakCount: 5,
        lastCompletedDate: "2026-12-08",
        streakFreezes: 1,
      },
      "2026-12-10"
    );
    expect(result.usedStreakFreeze).toBe(true);
    expect(result.newStreakCount).toBe(6);
    expect(result.remainingFreezes).toBe(0);
  });

  it("resets streak if days missed exceed streak freezes", () => {
    const result = applyDailyCompletionToStreak(
      {
        streakCount: 5,
        lastCompletedDate: "2026-12-07",
        streakFreezes: 0,
      },
      "2026-12-10"
    );
    expect(result.usedStreakFreeze).toBe(false);
    expect(result.newStreakCount).toBe(1);
  });

  it("calculates combined bounty, roulette, and streak payout", () => {
    const payout = calculateChorePayout(
      {
        xpReward: 100,
        goldReward: 80,
        isOpenBounty: true,
        bountyBonusPercent: 25,
        rouletteBonusPercent: 20,
      },
      7 // 1.5x streak
    );
    // 100 * 1.45 * 1.5 = 217.5 -> 218
    expect(payout.finalXp).toBe(218);
    expect(payout.finalGold).toBe(174);
    expect(payout.bossDamage).toBe(218);
  });

  it("advances custom weekday recurring schedules accurately", () => {
    // 2026-12-10 is Thursday (day 4). Next in [1 (Mon), 4 (Thu)] is Monday 2026-12-14
    const next = getNextDueDate(
      "2026-12-10",
      { frequency: "custom", customDays: [1, 4] },
      "2026-12-10"
    );
    expect(next).toBe("2026-12-14");
  });
});

describe("ChoreQuest State Actions", () => {
  it("completes a daily chore, updates streak, damages boss, and respawns tomorrow", () => {
    const now = new Date(2026, 11, 10, 8, 30); // before 9 AM!
    const seed = createSeedDatabase(now);
    const initialBossHp = seed.bossBattles[0].currentHp;

    // ch_1 is Alex's daily dishwasher chore (no photo proof required)
    const { nextDb, feedback } = completeOrSubmitChoreAction(
      seed,
      { choreId: "ch_1", actorId: "mem_alex" },
      now
    );

    expect(feedback.ok).toBe(true);
    expect(feedback.xpEarned).toBeGreaterThan(30);
    expect(feedback.bossDamageDealt).toBe(feedback.xpEarned);

    const alex = nextDb.members.find((m) => m.id === "mem_alex")!;
    // Alex was at 6 days streak yesterday -> becomes 7 days -> unlocks streak_7!
    expect(alex.streakCount).toBe(7);
    expect(alex.earnedBadges).toContain("streak_7");

    // Boss took damage
    expect(nextDb.bossBattles[0].currentHp).toBe(
      initialBossHp - (feedback.bossDamageDealt ?? 0)
    );

    // Daily recurring chore spawned a fresh open chore for tomorrow
    const spawned = nextDb.chores.filter(
      (c) => c.title === "Unload & Reload Dishwasher" && c.status === "open"
    );
    expect(spawned).toHaveLength(1);
    expect(spawned[0].dueDate).toBe("2026-12-11");
  });

  it("enforces photo proof submission and supports Admin approval & rejection", () => {
    const now = new Date(2026, 11, 10, 14, 0);
    const seed = createSeedDatabase(now);

    // ch_2 requires photo proof
    const missingProof = completeOrSubmitChoreAction(
      seed,
      { choreId: "ch_2", actorId: "mem_alex" },
      now
    );
    expect(missingProof.feedback.ok).toBe(false);

    const submitted = completeOrSubmitChoreAction(
      seed,
      {
        choreId: "ch_2",
        actorId: "mem_alex",
        photoProofDataUrl: "data:image/png;base64,abc",
        photoProofNote: "Curb bins out!",
      },
      now
    );
    expect(submitted.feedback.ok).toBe(true);
    const pending = submitted.nextDb.chores.find((c) => c.id === "ch_2")!;
    expect(pending.status).toBe("pending_approval");

    // Reject flow
    const rejected = rejectChoreSubmissionAction(
      submitted.nextDb,
      { choreId: "ch_2", adminId: "mem_sam", reason: "Take photo of lid" },
      now
    );
    expect(rejected.feedback.ok).toBe(true);
    const reopened = rejected.nextDb.chores.find((c) => c.id === "ch_2")!;
    expect(reopened.status).toBe("open");
    expect(reopened.rejectionNote).toBe("Take photo of lid");

    // Approve existing pending ch_4 (submitted by Leo)
    const leoBefore = seed.members.find((m) => m.id === "mem_leo")!.xp;
    const approved = approveChoreSubmissionAction(
      seed,
      { choreId: "ch_4", adminId: "mem_alex" },
      now
    );
    expect(approved.feedback.ok).toBe(true);
    const leoAfter = approved.nextDb.members.find((m) => m.id === "mem_leo")!.xp;
    expect(leoAfter).toBeGreaterThan(leoBefore);
  });

  it("handles Bounty claiming, Chore Roulette, Boss Defeat, and Reward Store tickets", () => {
    const now = new Date(2026, 11, 10, 15, 0);
    const seed = createSeedDatabase(now);

    // Claim bounty
    const claimed = claimBountyAction(seed, "ch_bounty_2", "mem_leo", now);
    expect(claimed.feedback.ok).toBe(true);
    expect(
      claimed.nextDb.chores.find((c) => c.id === "ch_bounty_2")?.assigneeId
    ).toBe("mem_leo");

    // Spin roulette on ch_bounty_5
    const spun = spinRouletteAction(
      claimed.nextDb,
      "ch_bounty_5",
      "mem_alex",
      now
    );
    expect(spun.feedback.ok).toBe(true);
    const spunChore = spun.nextDb.chores.find((c) => c.id === "ch_bounty_5")!;
    expect(spunChore.rouletteBonusPercent).toBe(20);

    // Redeem Streak Freeze
    const freezeBuy = redeemRewardAction(
      spun.nextDb,
      { rewardId: "rew_freeze", memberId: "mem_alex" },
      now
    );
    expect(freezeBuy.feedback.ok).toBe(true);
    const alex = freezeBuy.nextDb.members.find((m) => m.id === "mem_alex")!;
    expect(alex.streakFreezes).toBe(2);
    expect(alex.gold).toBe(320);

    // Redeem custom reward & fulfill as Admin
    const movieBuy = redeemRewardAction(
      freezeBuy.nextDb,
      { rewardId: "rew_movie", memberId: "mem_alex" },
      now
    );
    expect(movieBuy.feedback.ok).toBe(true);
    const pendingTicket = movieBuy.nextDb.redemptions[0];
    expect(pendingTicket.status).toBe("pending");

    const fulfilled = resolveRedemptionAction(
      movieBuy.nextDb,
      { redemptionId: pendingTicket.id, adminId: "mem_sam", decision: "fulfilled" },
      now
    );
    expect(fulfilled.feedback.ok).toBe(true);
    expect(fulfilled.nextDb.redemptions[0].status).toBe("fulfilled");
  });

  it("supports creating a household and joining via invite code", () => {
    const now = new Date(2026, 11, 10, 16, 0);
    const seed = createSeedDatabase(now);

    const created = createHouseholdAction(
      seed,
      {
        householdName: "Cedar Loft",
        themeEmoji: "🏰",
        playerName: "Taylor",
        avatarId: "cat",
      },
      now
    );
    expect(created.feedback.ok).toBe(true);
    const newHh = created.nextDb.households.find(
      (h) => h.name === "Cedar Loft"
    )!;
    expect(newHh.inviteCode).toBeTruthy();

    const joined = joinHouseholdAction(
      created.nextDb,
      {
        inviteCode: newHh.inviteCode.toLowerCase(),
        playerName: "Jordan",
        avatarId: "wolf",
        role: "member",
      },
      now
    );
    expect(joined.feedback.ok).toBe(true);
    expect(
      joined.nextDb.members.filter((m) => m.householdId === newHh.id)
    ).toHaveLength(2);
  });

  it("deals direct & Gold Power Strike damage to Boss and updates Boss time frame", () => {
    const now = new Date(2026, 11, 10, 16, 0);
    const seed = createSeedDatabase(now);
    const initialBoss = seed.bossBattles[0];

    // Update time frame while preserving progress
    const edited = updateBossBattleAction(
      seed,
      {
        bossId: initialBoss.id,
        adminId: "mem_alex",
        name: initialBoss.name,
        subtitle: initialBoss.subtitle,
        bossAvatar: initialBoss.bossAvatar,
        maxHp: 1200,
        groupReward: initialBoss.groupReward,
        weekStartDate: "2026-12-10",
        weekEndDate: "2026-12-20",
      },
      now
    );
    expect(edited.feedback.ok).toBe(true);
    expect(edited.nextDb.bossBattles[0].weekEndDate).toBe("2026-12-20");
    expect(edited.nextDb.bossBattles[0].currentHp).toBe(initialBoss.currentHp);

    // Power Strike (25 Gold -> 60 DMG)
    const struck = dealBossDamageAction(
      edited.nextDb,
      {
        householdId: "hh_maple",
        memberId: "mem_alex",
        damage: 60,
        goldCost: 25,
        attackLabel: "Quick Slash",
      },
      now
    );
    expect(struck.feedback.ok).toBe(true);
    expect(struck.nextDb.bossBattles[0].currentHp).toBe(
      initialBoss.currentHp - 60
    );
    expect(
      struck.nextDb.members.find((m) => m.id === "mem_alex")!.gold
    ).toBe(395);

    // Finishing blow defeats the boss and awards boss_slayer badge
    const lethal = dealBossDamageAction(
      struck.nextDb,
      {
        householdId: "hh_maple",
        memberId: "mem_alex",
        damage: 500,
        attackLabel: "Final Blow",
      },
      now
    );
    expect(lethal.feedback.ok).toBe(true);
    expect(lethal.nextDb.bossBattles[0].status).toBe("defeated");
    expect(lethal.nextDb.bossBattles[0].currentHp).toBe(0);
    expect(
      lethal.nextDb.members.find((m) => m.id === "mem_alex")!.earnedBadges
    ).toContain("boss_slayer");
  });
});
