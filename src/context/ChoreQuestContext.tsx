"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getChoreQuestRepository } from "@/lib/data/repository";
import { createSeedDatabase } from "@/lib/data/seed";
import {
  approveChoreSubmissionAction,
  claimBountyAction,
  completeOrSubmitChoreAction,
  createChoreAction,
  createHouseholdAction,
  createRewardAction,
  dealBossDamageAction,
  deleteChoreAction,
  deleteRewardAction,
  joinHouseholdAction,
  redeemRewardAction,
  rejectChoreSubmissionAction,
  resolveRedemptionAction,
  spinRouletteAction,
  startBossBattleAction,
  switchActiveMemberAction,
  toggleSoundAction,
  updateBossBattleAction,
  updateChoreAction,
  updateProfileAction,
  type ActionFeedback,
  type ActionResult,
} from "@/lib/rpg/actions";
import { BADGE_DEFINITIONS } from "@/lib/rpg/constants";
import {
  fireBossDefeatConfetti,
  fireLevelUpConfetti,
} from "@/lib/rpg/confetti";
import { createId, generateInviteCode } from "@/lib/rpg/engine";
import { soundFx } from "@/lib/sound";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  addCloudManagedMember,
  createCloudHousehold,
  fetchCloudSnapshot,
  joinCloudHousehold,
  subscribeHouseholdRealtime,
  syncDiffToSupabase,
} from "@/lib/supabase/syncService";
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
  Household,
  Member,
  RewardItem,
  RewardRedemption,
  UserRole,
} from "@/types/chorequest";

const CLOUD_PREFS_KEY = "chorequest.cloud.prefs.v1";

export interface CelebrationModalData {
  kind: "level_up" | "boss_defeat" | "badge";
  title: string;
  subtitle: string;
  badgeIds?: BadgeId[];
  level?: number;
  groupReward?: string;
}

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  variant: "success" | "error" | "gold";
}

export interface CloudUserInfo {
  id: string;
  email?: string | null;
  isAnonymous?: boolean;
}

interface ChoreQuestContextValue {
  db: AppDatabase;
  isHydrated: boolean;
  syncMode: "local" | "cloud";
  cloudConfigured: boolean;
  cloudUser: CloudUserInfo | null;
  cloudBusy: boolean;
  cloudAuthModalOpen: boolean;
  openCloudAuthModal: () => void;
  closeCloudAuthModal: () => void;
  signInWithEmail: (
    email: string,
    password: string,
    isSignUp: boolean
  ) => Promise<{ ok: boolean; error?: string; message?: string }>;
  sendEmailOtp: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
  verifyEmailOtp: (
    email: string,
    token: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signInGuestCloud: () => Promise<{ ok: boolean; error?: string }>;
  signOutCloud: () => Promise<void>;
  activeHousehold: Household | null;
  activeMember: Member | null;
  householdMembers: Member[];
  householdChores: Chore[];
  openBountyChores: Chore[];
  pendingApprovalChores: Chore[];
  householdRewards: RewardItem[];
  householdRedemptions: RewardRedemption[];
  pendingRedemptions: RewardRedemption[];
  activeBossBattle: BossBattle | null;
  lastBossHit: { amount: number; key: number } | null;
  householdActivities: ActivityEvent[];
  toasts: ToastItem[];
  celebration: CelebrationModalData | null;
  dismissToast: (id: string) => void;
  dismissCelebration: () => void;
  switchMember: (memberId: string) => void;
  switchHousehold: (householdId: string) => void;
  toggleSound: () => void;
  createHousehold: (input: {
    householdName: string;
    themeEmoji: string;
    playerName: string;
    avatarId: AvatarId;
  }) => Promise<ActionFeedback> | ActionFeedback;
  joinHousehold: (input: {
    inviteCode: string;
    playerName: string;
    avatarId: AvatarId;
    role: UserRole;
  }) => Promise<ActionFeedback> | ActionFeedback;
  addManagedHouseholdMember: (input: {
    name: string;
    avatarId: AvatarId;
    role: UserRole;
  }) => Promise<ActionFeedback>;
  updateProfile: (input: {
    memberId: string;
    name: string;
    avatarId: AvatarId;
    role?: UserRole;
  }) => ActionFeedback;
  createChore: (input: {
    title: string;
    description: string;
    difficulty: ChoreDifficulty;
    goldReward: number;
    xpReward: number;
    dueDate: string;
    recurrence: ChoreRecurrence;
    assigneeId: string | null;
    requiresPhotoProof: boolean;
  }) => ActionFeedback;
  updateChore: (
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
  ) => ActionFeedback;
  deleteChore: (choreId: string) => void;
  claimBounty: (choreId: string) => ActionFeedback;
  spinRoulette: (selectedChoreId: string) => ActionFeedback;
  completeOrSubmitChore: (input: {
    choreId: string;
    photoProofDataUrl?: string;
    photoProofNote?: string;
  }) => ActionFeedback;
  approveSubmission: (choreId: string) => ActionFeedback;
  rejectSubmission: (choreId: string, reason?: string) => ActionFeedback;
  createReward: (input: {
    title: string;
    description: string;
    costGold: number;
    icon: string;
  }) => ActionFeedback;
  deleteReward: (rewardId: string) => void;
  redeemReward: (rewardId: string) => ActionFeedback;
  resolveRedemption: (
    redemptionId: string,
    decision: "fulfilled" | "refunded"
  ) => ActionFeedback;
  startBossBattle: (input: {
    name: string;
    subtitle: string;
    bossAvatar: BossAvatar;
    maxHp: number;
    groupReward: string;
    weekStartDate?: string;
    weekEndDate?: string;
  }) => ActionFeedback;
  updateBossBattle: (input: {
    bossId: string;
    name: string;
    subtitle: string;
    bossAvatar: BossAvatar;
    maxHp: number;
    groupReward: string;
    weekStartDate: string;
    weekEndDate: string;
  }) => ActionFeedback;
  dealBossDamage: (input: {
    damage: number;
    goldCost?: number;
    attackLabel?: string;
  }) => ActionFeedback;
  resetDemoData: () => void;
}

const ChoreQuestContext = createContext<ChoreQuestContextValue | null>(null);

function readCloudPrefs(): {
  householdId?: string;
  memberId?: string;
  soundEnabled?: boolean;
} {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CLOUD_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCloudPrefs(prefs: {
  householdId?: string | null;
  memberId?: string | null;
  soundEnabled?: boolean;
}) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLOUD_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function ChoreQuestProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const dbRef = useRef(db);
  dbRef.current = db;

  const [isHydrated, setIsHydrated] = useState(false);
  const [syncMode, setSyncMode] = useState<"local" | "cloud">("local");
  const syncModeRef = useRef<"local" | "cloud">("local");
  syncModeRef.current = syncMode;

  const [cloudUser, setCloudUser] = useState<CloudUserInfo | null>(null);
  const cloudUserRef = useRef<CloudUserInfo | null>(null);
  cloudUserRef.current = cloudUser;

  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudAuthModalOpen, setCloudAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [celebration, setCelebration] = useState<CelebrationModalData | null>(
    null
  );
  const [lastBossHit, setLastBossHit] = useState<{
    amount: number;
    key: number;
  } | null>(null);

  const cloudConfigured = isSupabaseConfigured();

  const pushToast = useCallback(
    (
      title: string,
      detail?: string,
      variant: ToastItem["variant"] = "success"
    ) => {
      const id = `toast_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      setToasts((prev) => [{ id, title, detail, variant }, ...prev].slice(0, 3));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const refreshCloudSnapshot = useCallback(
    async (
      userId: string,
      preferredHh?: string | null,
      preferredMem?: string | null
    ) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      const prefs = readCloudPrefs();
      const snapshot = await fetchCloudSnapshot(
        supabase,
        userId,
        preferredHh ?? prefs.householdId ?? dbRef.current.session.activeHouseholdId,
        preferredMem ?? prefs.memberId ?? dbRef.current.session.activeMemberId,
        prefs.soundEnabled ?? dbRef.current.session.soundEnabled
      );
      setDb(snapshot.db);
      setSyncMode("cloud");
      writeCloudPrefs({
        householdId: snapshot.db.session.activeHouseholdId,
        memberId: snapshot.db.session.activeMemberId,
        soundEnabled: snapshot.db.session.soundEnabled,
      });
    },
    []
  );

  // Initial load + Supabase Auth listener
  useEffect(() => {
    const repo = getChoreQuestRepository();
    const localLoaded = repo.load();
    setDb(localLoaded);
    setIsHydrated(true);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const user = data.session?.user;
      if (user) {
        setCloudUser({
          id: user.id,
          email: user.email,
          isAnonymous: user.is_anonymous,
        });
        setSyncMode("cloud");
        try {
          await refreshCloudSnapshot(user.id);
        } catch (err) {
          pushToast(
            "Cloud sync warning",
            err instanceof Error ? err.message : "Could not load cloud data.",
            "error"
          );
        }
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        const user = session?.user ?? null;
        if (user) {
          setCloudUser({
            id: user.id,
            email: user.email,
            isAnonymous: user.is_anonymous,
          });
          setSyncMode("cloud");
          if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "USER_UPDATED"
          ) {
            try {
              await refreshCloudSnapshot(user.id);
            } catch {
              // Handled gracefully
            }
          }
        } else {
          setCloudUser(null);
          setSyncMode("local");
          setDb(getChoreQuestRepository().load());
        }
      }
    );

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [pushToast, refreshCloudSnapshot]);

  // Realtime subscription when in Cloud Mode with an active household
  const activeCloudHhId =
    syncMode === "cloud" ? db.session.activeHouseholdId : null;

  useEffect(() => {
    if (syncMode !== "cloud" || !activeCloudHhId || !cloudUser?.id) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeHouseholdRealtime(
      supabase,
      activeCloudHhId,
      () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          if (cloudUserRef.current?.id) {
            refreshCloudSnapshot(cloudUserRef.current.id).catch(() => undefined);
          }
        }, 250);
      }
    );

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [syncMode, activeCloudHhId, cloudUser?.id, refreshCloudSnapshot]);

  const commit = useCallback(
    (result: ActionResult): ActionFeedback => {
      const prevDb = dbRef.current;
      const { nextDb, feedback } = result;
      if (!feedback.ok) {
        if (feedback.error) {
          pushToast(feedback.error, undefined, "error");
        }
        return feedback;
      }

      setDb(nextDb);

      if (syncModeRef.current === "local") {
        getChoreQuestRepository().save(nextDb);
      } else {
        writeCloudPrefs({
          householdId: nextDb.session.activeHouseholdId,
          memberId: nextDb.session.activeMemberId,
          soundEnabled: nextDb.session.soundEnabled,
        });
        const supabase = getSupabaseBrowserClient();
        if (supabase && cloudUserRef.current?.id) {
          syncDiffToSupabase(supabase, prevDb, nextDb).catch((err) => {
            pushToast(
              "Cloud sync failed",
              err instanceof Error
                ? err.message
                : "Permissions or connection prevented saving.",
              "error"
            );
            if (cloudUserRef.current?.id) {
              refreshCloudSnapshot(cloudUserRef.current.id).catch(
                () => undefined
              );
            }
          });
        }
      }

      const soundOn = nextDb.session.soundEnabled;
      switch (feedback.soundType) {
        case "chore":
          soundFx.choreComplete(soundOn);
          if (feedback.bossDamageDealt && feedback.bossDamageDealt > 0) {
            setTimeout(() => soundFx.bossHit(soundOn), 120);
          }
          break;
        case "levelUp":
          soundFx.levelUp(soundOn);
          break;
        case "bossHit":
          soundFx.bossHit(soundOn);
          break;
        case "bossDefeat":
          soundFx.bossDefeat(soundOn);
          break;
        case "purchase":
          soundFx.purchase(soundOn);
          break;
        case "badge":
          soundFx.badgeUnlock(soundOn);
          break;
        case "wheelWin":
          soundFx.wheelWin(soundOn);
          break;
      }

      if (feedback.bossDamageDealt && feedback.bossDamageDealt > 0) {
        const hitKey = Date.now();
        setLastBossHit({ amount: feedback.bossDamageDealt, key: hitKey });
        setTimeout(() => {
          setLastBossHit((prev) => (prev?.key === hitKey ? null : prev));
        }, 1600);
      }

      if (feedback.bossDefeatedName) {
        fireBossDefeatConfetti();
        setCelebration({
          kind: "boss_defeat",
          title: `${feedback.bossDefeatedName} Defeated!`,
          subtitle: "Your household crushed this Boss Battle!",
          groupReward: feedback.bossDefeatedReward,
        });
      } else if (feedback.leveledUpTo) {
        fireLevelUpConfetti();
        setCelebration({
          kind: "level_up",
          title: `Level ${feedback.leveledUpTo} Reached!`,
          subtitle:
            feedback.toastDetail ||
            "Your household rank and hero prowess just leveled up!",
          level: feedback.leveledUpTo,
          badgeIds: feedback.newBadges,
        });
      } else if (feedback.newBadges && feedback.newBadges.length > 0) {
        fireLevelUpConfetti();
        const badgeNames = feedback.newBadges
          .map((id) => BADGE_DEFINITIONS.find((b) => b.id === id)?.name || id)
          .join(", ");
        setCelebration({
          kind: "badge",
          title: "New Achievement Unlocked!",
          subtitle: badgeNames,
          badgeIds: feedback.newBadges,
        });
      }

      if (feedback.toastTitle) {
        pushToast(
          feedback.toastTitle,
          feedback.toastDetail,
          feedback.goldEarned ? "gold" : "success"
        );
      }

      return feedback;
    },
    [pushToast, refreshCloudSnapshot]
  );

  // Auth Actions
  const signInWithEmail = async (
    email: string,
    password: string,
    isSignUp: boolean
  ) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: "Supabase not configured." };
    setCloudBusy(true);
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) return { ok: false, error: error.message };
        if (data.user && !data.session) {
          return {
            ok: true,
            message:
              "Verification email sent! Confirm your email, then sign in to sync.",
          };
        }
        if (data.user) {
          await refreshCloudSnapshot(data.user.id);
          pushToast("Cloud account ready!", "Create or join a household.");
        }
        return { ok: true };
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) return { ok: false, error: error.message };
        if (data.user) {
          await refreshCloudSnapshot(data.user.id);
          pushToast("Signed in to Cloud Sync!");
        }
        return { ok: true };
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const sendEmailOtp = async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: "Supabase not configured." };
    setCloudBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo:
            typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } finally {
      setCloudBusy(false);
    }
  };

  const verifyEmailOtp = async (email: string, token: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: "Supabase not configured." };
    setCloudBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: token.trim(),
        type: "email",
      });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        await refreshCloudSnapshot(data.user.id);
        pushToast("Verified & connected to Cloud Sync!");
      }
      return { ok: true };
    } finally {
      setCloudBusy(false);
    }
  };

  const signInGuestCloud = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: "Supabase not configured." };
    setCloudBusy(true);
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) {
        return {
          ok: false,
          error: error.message.includes("Anonymous")
            ? "Enable Anonymous Sign-Ins in Supabase Auth Providers, or sign in with Email above."
            : error.message,
        };
      }
      if (data.user) {
        await refreshCloudSnapshot(data.user.id);
        pushToast("Guest Cloud Pass active!");
      }
      return { ok: true };
    } finally {
      setCloudBusy(false);
    }
  };

  const signOutCloud = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setCloudUser(null);
    setSyncMode("local");
    setDb(getChoreQuestRepository().load());
    setCloudAuthModalOpen(false);
    pushToast("Signed out", "Switched back to local demo mode.");
  };

  const activeHousehold = useMemo(() => {
    return (
      db.households.find((h) => h.id === db.session.activeHouseholdId) ??
      db.households[0] ??
      null
    );
  }, [db.households, db.session.activeHouseholdId]);

  const householdMembers = useMemo(() => {
    if (!activeHousehold) return [];
    return db.members.filter((m) => m.householdId === activeHousehold.id);
  }, [db.members, activeHousehold]);

  const activeMember = useMemo(() => {
    return (
      householdMembers.find((m) => m.id === db.session.activeMemberId) ??
      householdMembers[0] ??
      null
    );
  }, [householdMembers, db.session.activeMemberId]);

  const householdChores = useMemo(() => {
    if (!activeHousehold) return [];
    return db.chores.filter((c) => c.householdId === activeHousehold.id);
  }, [db.chores, activeHousehold]);

  const openBountyChores = useMemo(
    () =>
      householdChores.filter(
        (c) => c.status === "open" && c.assigneeId === null
      ),
    [householdChores]
  );

  const pendingApprovalChores = useMemo(
    () => householdChores.filter((c) => c.status === "pending_approval"),
    [householdChores]
  );

  const householdRewards = useMemo(() => {
    if (!activeHousehold) return [];
    return db.rewards.filter(
      (r) => r.householdId === activeHousehold.id && r.isActive
    );
  }, [db.rewards, activeHousehold]);

  const householdRedemptions = useMemo(() => {
    if (!activeHousehold) return [];
    return db.redemptions.filter((r) => r.householdId === activeHousehold.id);
  }, [db.redemptions, activeHousehold]);

  const pendingRedemptions = useMemo(
    () => householdRedemptions.filter((r) => r.status === "pending"),
    [householdRedemptions]
  );

  const activeBossBattle = useMemo(() => {
    if (!activeHousehold) return null;
    const battles = db.bossBattles.filter(
      (b) => b.householdId === activeHousehold.id
    );
    return (
      battles.find((b) => b.status === "active") ?? battles[0] ?? null
    );
  }, [db.bossBattles, activeHousehold]);

  const householdActivities = useMemo(() => {
    if (!activeHousehold) return [];
    return db.activities.filter((a) => a.householdId === activeHousehold.id);
  }, [db.activities, activeHousehold]);

  const createHouseholdHandler = async (input: {
    householdName: string;
    themeEmoji: string;
    playerName: string;
    avatarId: AvatarId;
  }): Promise<ActionFeedback> => {
    if (cloudUserRef.current || syncModeRef.current === "cloud") {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !cloudUserRef.current) {
        return { ok: false, error: "Supabase session unavailable." };
      }
      setCloudBusy(true);
      try {
        const code = generateInviteCode(input.householdName);
        const created = await createCloudHousehold(supabase, {
          ...input,
          inviteCode: code,
          seedStarter: true,
        });
        await refreshCloudSnapshot(
          cloudUserRef.current.id,
          created.householdId,
          created.memberId
        );
        soundFx.levelUp(dbRef.current.session.soundEnabled);
        pushToast(
          `Created ${input.householdName}!`,
          `Invite code: ${code}`,
          "success"
        );
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not create household.";
        pushToast(msg, undefined, "error");
        return { ok: false, error: msg };
      } finally {
        setCloudBusy(false);
      }
    }

    return commit(createHouseholdAction(dbRef.current, input));
  };

  const joinHouseholdHandler = async (input: {
    inviteCode: string;
    playerName: string;
    avatarId: AvatarId;
    role: UserRole;
  }): Promise<ActionFeedback> => {
    if (cloudUserRef.current || syncModeRef.current === "cloud") {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !cloudUserRef.current) {
        return { ok: false, error: "Supabase session unavailable." };
      }
      setCloudBusy(true);
      try {
        const joined = await joinCloudHousehold(supabase, input);
        await refreshCloudSnapshot(
          cloudUserRef.current.id,
          joined.householdId,
          joined.memberId
        );
        soundFx.levelUp(dbRef.current.session.soundEnabled);
        pushToast(
          joined.alreadyMember ? "Welcome back!" : "Joined Household!",
          "Live sync enabled."
        );
        return { ok: true };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not join household.";
        pushToast(msg, undefined, "error");
        return { ok: false, error: msg };
      } finally {
        setCloudBusy(false);
      }
    }

    return commit(joinHouseholdAction(dbRef.current, input));
  };

  const addManagedHouseholdMember = async (input: {
    name: string;
    avatarId: AvatarId;
    role: UserRole;
  }): Promise<ActionFeedback> => {
    if (!activeHousehold) {
      return { ok: false, error: "No active household." };
    }
    const cleanName = input.name.trim();
    if (!cleanName) {
      return { ok: false, error: "Player name is required." };
    }

    if (syncModeRef.current === "cloud" && cloudUserRef.current) {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { ok: false, error: "Supabase unavailable." };
      try {
        await addCloudManagedMember(supabase, {
          householdId: activeHousehold.id,
          name: cleanName,
          avatarId: input.avatarId,
          role: input.role,
        });
        await refreshCloudSnapshot(cloudUserRef.current.id);
        pushToast(`Added ${cleanName} to ${activeHousehold.name}!`);
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to add member.";
        pushToast(msg, undefined, "error");
        return { ok: false, error: msg };
      }
    }

    const newMember: Member = {
      id: createId("mem"),
      householdId: activeHousehold.id,
      name: cleanName,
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
      createdAt: new Date().toISOString(),
    };
    return commit({
      nextDb: {
        ...dbRef.current,
        members: [...dbRef.current.members, newMember],
      },
      feedback: {
        ok: true,
        toastTitle: `Added ${cleanName} to ${activeHousehold.name}!`,
      },
    });
  };

  const value: ChoreQuestContextValue = {
    db,
    isHydrated,
    syncMode,
    cloudConfigured,
    cloudUser,
    cloudBusy,
    cloudAuthModalOpen,
    openCloudAuthModal: () => setCloudAuthModalOpen(true),
    closeCloudAuthModal: () => setCloudAuthModalOpen(false),
    signInWithEmail,
    sendEmailOtp,
    verifyEmailOtp,
    signInGuestCloud,
    signOutCloud,
    activeHousehold,
    activeMember,
    householdMembers,
    householdChores,
    openBountyChores,
    pendingApprovalChores,
    householdRewards,
    householdRedemptions,
    pendingRedemptions,
    activeBossBattle,
    lastBossHit,
    householdActivities,
    toasts,
    celebration,
    dismissToast,
    dismissCelebration,
    switchMember: (memberId) => {
      const res = switchActiveMemberAction(dbRef.current, memberId);
      if (res.feedback.ok) {
        setDb(res.nextDb);
        if (syncModeRef.current === "local") {
          getChoreQuestRepository().save(res.nextDb);
        } else {
          writeCloudPrefs({
            householdId: res.nextDb.session.activeHouseholdId,
            memberId: res.nextDb.session.activeMemberId,
            soundEnabled: res.nextDb.session.soundEnabled,
          });
        }
        if (res.feedback.toastTitle) {
          pushToast(res.feedback.toastTitle, res.feedback.toastDetail);
        }
      }
    },
    switchHousehold: (householdId) => {
      const firstMember = dbRef.current.members.find(
        (m) => m.householdId === householdId
      );
      if (!firstMember) return;
      const nextDb: AppDatabase = {
        ...dbRef.current,
        session: {
          ...dbRef.current.session,
          activeHouseholdId: householdId,
          activeMemberId: firstMember.id,
        },
      };
      setDb(nextDb);
      if (syncModeRef.current === "local") {
        getChoreQuestRepository().save(nextDb);
      } else {
        writeCloudPrefs({
          householdId,
          memberId: firstMember.id,
          soundEnabled: nextDb.session.soundEnabled,
        });
      }
    },
    toggleSound: () => {
      const res = toggleSoundAction(dbRef.current);
      setDb(res.nextDb);
      if (syncModeRef.current === "local") {
        getChoreQuestRepository().save(res.nextDb);
      } else {
        writeCloudPrefs({
          householdId: res.nextDb.session.activeHouseholdId,
          memberId: res.nextDb.session.activeMemberId,
          soundEnabled: res.nextDb.session.soundEnabled,
        });
      }
      if (res.feedback.toastTitle) pushToast(res.feedback.toastTitle);
    },
    createHousehold: createHouseholdHandler,
    joinHousehold: joinHouseholdHandler,
    addManagedHouseholdMember,
    updateProfile: (input) => commit(updateProfileAction(dbRef.current, input)),
    createChore: (input) => {
      if (!activeHousehold || !activeMember) {
        return { ok: false, error: "No active household." };
      }
      return commit(
        createChoreAction(dbRef.current, {
          ...input,
          householdId: activeHousehold.id,
          createdById: activeMember.id,
        })
      );
    },
    updateChore: (choreId, updates) =>
      commit(updateChoreAction(dbRef.current, choreId, updates)),
    deleteChore: (choreId) => commit(deleteChoreAction(dbRef.current, choreId)),
    claimBounty: (choreId) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(claimBountyAction(dbRef.current, choreId, activeMember.id));
    },
    spinRoulette: (selectedChoreId) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        spinRouletteAction(dbRef.current, selectedChoreId, activeMember.id)
      );
    },
    completeOrSubmitChore: (input) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        completeOrSubmitChoreAction(dbRef.current, {
          ...input,
          actorId: activeMember.id,
        })
      );
    },
    approveSubmission: (choreId) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        approveChoreSubmissionAction(dbRef.current, {
          choreId,
          adminId: activeMember.id,
        })
      );
    },
    rejectSubmission: (choreId, reason) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        rejectChoreSubmissionAction(dbRef.current, {
          choreId,
          adminId: activeMember.id,
          reason,
        })
      );
    },
    createReward: (input) => {
      if (!activeHousehold || !activeMember) {
        return { ok: false, error: "No active household." };
      }
      return commit(
        createRewardAction(dbRef.current, {
          ...input,
          householdId: activeHousehold.id,
          createdById: activeMember.id,
        })
      );
    },
    deleteReward: (rewardId) =>
      commit(deleteRewardAction(dbRef.current, rewardId)),
    redeemReward: (rewardId) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        redeemRewardAction(dbRef.current, {
          rewardId,
          memberId: activeMember.id,
        })
      );
    },
    resolveRedemption: (redemptionId, decision) => {
      if (!activeMember) return { ok: false, error: "No active profile." };
      return commit(
        resolveRedemptionAction(dbRef.current, {
          redemptionId,
          adminId: activeMember.id,
          decision,
        })
      );
    },
    startBossBattle: (input) => {
      if (!activeHousehold || !activeMember) {
        return { ok: false, error: "No active household." };
      }
      return commit(
        startBossBattleAction(dbRef.current, {
          ...input,
          householdId: activeHousehold.id,
          adminId: activeMember.id,
        })
      );
    },
    updateBossBattle: (input) => {
      if (!activeMember) {
        return { ok: false, error: "No active profile." };
      }
      return commit(
        updateBossBattleAction(dbRef.current, {
          ...input,
          adminId: activeMember.id,
        })
      );
    },
    dealBossDamage: (input) => {
      if (!activeHousehold || !activeMember) {
        return { ok: false, error: "No active household." };
      }
      return commit(
        dealBossDamageAction(dbRef.current, {
          ...input,
          householdId: activeHousehold.id,
          memberId: activeMember.id,
        })
      );
    },
    resetDemoData: () => {
      if (syncModeRef.current === "cloud") {
        pushToast(
          "Currently in Cloud Sync",
          "Sign out in Cloud Sync to reset the local demo."
        );
        return;
      }
      const fresh = getChoreQuestRepository().resetDemo();
      setDb(fresh);
      pushToast("Demo household restored!", "Maple Street Crew reset.");
    },
  };

  return (
    <ChoreQuestContext.Provider value={value}>
      {children}
    </ChoreQuestContext.Provider>
  );
}

export function useChoreQuest() {
  const ctx = useContext(ChoreQuestContext);
  if (!ctx) {
    throw new Error("useChoreQuest must be used within a ChoreQuestProvider");
  }
  return ctx;
}
