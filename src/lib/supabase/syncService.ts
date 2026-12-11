import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityEvent,
  ActivityType,
  AppDatabase,
  AvatarId,
  BadgeId,
  BossAvatar,
  BossBattle,
  Chore,
  ChoreDifficulty,
  ChoreRecurrence,
  ChoreStatus,
  Household,
  Member,
  RedemptionStatus,
  RewardCategory,
  RewardItem,
  RewardRedemption,
  UserRole,
} from "@/types/chorequest";

const STORAGE_BUCKET = "chore-proofs";

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const [header, rawData] = dataUrl.split(",");
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const isBase64 = header.includes(";base64");

  let bytes: Uint8Array;
  if (isBase64) {
    const binary = atob(rawData);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    const decoded = decodeURIComponent(rawData);
    bytes = new TextEncoder().encode(decoded);
  }

  const ext = mime.includes("png")
    ? "png"
    : mime.includes("webp")
    ? "webp"
    : mime.includes("svg")
    ? "svg"
    : "jpg";

  return {
    blob: new Blob([bytes as unknown as BlobPart], { type: mime }),
    ext,
  };
}

export async function uploadChorePhotoProof(
  supabase: SupabaseClient,
  householdId: string,
  choreId: string,
  dataUrl: string
): Promise<string | null> {
  if (!dataUrl.startsWith("data:")) return null;
  const { blob, ext } = dataUrlToBlob(dataUrl);
  const path = `${householdId}/${choreId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, blob, {
      contentType: blob.type,
      upsert: true,
    });
  if (error) {
    throw new Error(`Photo upload failed: ${error.message}`);
  }
  return path;
}

function mapHousehold(row: Record<string, unknown>): Household {
  return {
    id: String(row.id),
    name: String(row.name),
    inviteCode: String(row.invite_code),
    themeEmoji: String(row.theme_emoji ?? "🏡"),
    createdAt: String(row.created_at),
    createdById: String(row.created_by_user_id ?? ""),
  };
}

function mapMember(row: Record<string, unknown>): Member {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    name: String(row.name),
    role: (row.role as UserRole) ?? "member",
    avatarId: (row.avatar_id as AvatarId) ?? "fox",
    accentColor: String(row.accent_color ?? "#f97316"),
    xp: Number(row.xp ?? 0),
    weeklyXp: Number(row.weekly_xp ?? 0),
    gold: Number(row.gold ?? 0),
    streakCount: Number(row.streak_count ?? 0),
    lastCompletedDate: row.last_completed_date
      ? String(row.last_completed_date)
      : null,
    streakFreezes: Number(row.streak_freezes ?? 0),
    earnedBadges: Array.isArray(row.earned_badges)
      ? (row.earned_badges as BadgeId[])
      : [],
    bountiesCompleted: Number(row.bounties_completed ?? 0),
    rouletteCompleted: Number(row.roulette_completed ?? 0),
    bossesDefeated: Number(row.bosses_defeated ?? 0),
    earlyBirdCount: Number(row.early_bird_count ?? 0),
    epicCompleted: Number(row.epic_completed ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapChore(
  row: Record<string, unknown>,
  signedUrl?: string
): Chore {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    title: String(row.title),
    description: String(row.description ?? ""),
    difficulty: (row.difficulty as ChoreDifficulty) ?? "medium",
    goldReward: Number(row.gold_reward ?? 0),
    xpReward: Number(row.xp_reward ?? 0),
    dueDate: String(row.due_date),
    recurrence: (row.recurrence as ChoreRecurrence) ?? { frequency: "none" },
    assigneeId: row.assignee_id ? String(row.assignee_id) : null,
    isOpenBounty: Boolean(row.is_open_bounty),
    bountyBonusPercent: Number(row.bounty_bonus_percent ?? 0),
    rouletteBonusPercent: Number(row.roulette_bonus_percent ?? 0),
    requiresPhotoProof: Boolean(row.requires_photo_proof),
    status: (row.status as ChoreStatus) ?? "open",
    photoProofPath: row.photo_proof_path
      ? String(row.photo_proof_path)
      : undefined,
    photoProofDataUrl: signedUrl,
    photoProofNote: row.photo_proof_note
      ? String(row.photo_proof_note)
      : undefined,
    rejectionNote: row.rejection_note
      ? String(row.rejection_note)
      : undefined,
    submittedById: row.submitted_by_id
      ? String(row.submitted_by_id)
      : undefined,
    submittedAt: row.submitted_at ? String(row.submitted_at) : undefined,
    completedById: row.completed_by_id
      ? String(row.completed_by_id)
      : undefined,
    completedAt: row.completed_at ? String(row.completed_at) : undefined,
    createdById: String(row.created_by_id ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapReward(row: Record<string, unknown>): RewardItem {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    title: String(row.title),
    description: String(row.description ?? ""),
    costGold: Number(row.cost_gold ?? 0),
    icon: String(row.icon ?? "🎁"),
    category: (row.category as RewardCategory) ?? "custom",
    isActive: Boolean(row.is_active ?? true),
    createdById: String(row.created_by_id ?? ""),
    createdAt: String(row.created_at),
  };
}

function mapRedemption(row: Record<string, unknown>): RewardRedemption {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    rewardId: String(row.reward_id ?? ""),
    rewardTitle: String(row.reward_title),
    rewardIcon: String(row.reward_icon ?? "🎁"),
    costGold: Number(row.cost_gold ?? 0),
    memberId: String(row.member_id),
    status: (row.status as RedemptionStatus) ?? "pending",
    createdAt: String(row.created_at),
    resolvedAt: row.resolved_at ? String(row.resolved_at) : undefined,
    resolvedById: row.resolved_by_id
      ? String(row.resolved_by_id)
      : undefined,
  };
}

function mapBossBattle(row: Record<string, unknown>): BossBattle {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    name: String(row.name),
    subtitle: String(row.subtitle ?? ""),
    bossAvatar: (row.boss_avatar as BossAvatar) ?? "dragon",
    maxHp: Number(row.max_hp ?? 1000),
    currentHp: Number(row.current_hp ?? 1000),
    groupReward: String(row.group_reward),
    weekStartDate: String(row.week_start_date),
    weekEndDate: String(row.week_end_date),
    status: (row.status as "active" | "defeated") ?? "active",
    defeatedAt: row.defeated_at ? String(row.defeated_at) : undefined,
    contributions:
      (row.contributions as Record<string, number> | null) ?? {},
  };
}

function mapActivity(row: Record<string, unknown>): ActivityEvent {
  return {
    id: String(row.id),
    householdId: String(row.household_id),
    type: (row.type as ActivityType) ?? "chore_completed",
    actorId: String(row.actor_id ?? ""),
    message: String(row.message),
    detail: row.detail ? String(row.detail) : undefined,
    xpDelta: row.xp_delta !== null && row.xp_delta !== undefined ? Number(row.xp_delta) : undefined,
    goldDelta: row.gold_delta !== null && row.gold_delta !== undefined ? Number(row.gold_delta) : undefined,
    createdAt: String(row.created_at),
  };
}

export interface CloudSnapshotResult {
  db: AppDatabase;
  myMemberIds: Record<string, string>;
}

export async function fetchCloudSnapshot(
  supabase: SupabaseClient,
  userId: string,
  preferredHouseholdId?: string | null,
  preferredMemberId?: string | null,
  soundEnabled = true
): Promise<CloudSnapshotResult> {
  const [
    hhRes,
    memRes,
    choreRes,
    rewRes,
    redRes,
    bossRes,
    actRes,
  ] = await Promise.all([
    supabase.from("households").select("*").order("created_at", { ascending: true }),
    supabase.from("members").select("*").order("created_at", { ascending: true }),
    supabase.from("chores").select("*").order("created_at", { ascending: false }),
    supabase.from("rewards").select("*").order("created_at", { ascending: false }),
    supabase.from("redemptions").select("*").order("created_at", { ascending: false }),
    supabase.from("boss_battles").select("*").order("created_at", { ascending: false }),
    supabase.from("activities").select("*").order("created_at", { ascending: false }).limit(80),
  ]);

  const errors = [
    hhRes.error,
    memRes.error,
    choreRes.error,
    rewRes.error,
    redRes.error,
    bossRes.error,
    actRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message || "Failed to load household data");
  }

  const households = (hhRes.data ?? []).map(mapHousehold);
  const memberRows = memRes.data ?? [];
  const members = memberRows.map(mapMember);

  const myMemberIds: Record<string, string> = {};
  for (const row of memberRows) {
    if (row.user_id === userId) {
      myMemberIds[String(row.household_id)] = String(row.id);
    }
  }

  // Batch-sign any photo proof paths
  const choreRows = choreRes.data ?? [];
  const pathsToSign = Array.from(
    new Set(
      choreRows
        .map((c) => c.photo_proof_path)
        .filter((p): p is string => typeof p === "string" && p.length > 0)
    )
  );
  const signedByPath = new Map<string, string>();
  if (pathsToSign.length > 0) {
    const { data: signedList } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrls(pathsToSign, 3600);
    if (signedList) {
      for (const item of signedList) {
        if (item.path && item.signedUrl) {
          signedByPath.set(item.path, item.signedUrl);
        }
      }
    }
  }

  const chores = choreRows.map((row) =>
    mapChore(
      row,
      row.photo_proof_path
        ? signedByPath.get(String(row.photo_proof_path))
        : undefined
    )
  );

  const activeHouseholdId =
    households.find((h) => h.id === preferredHouseholdId)?.id ??
    households[0]?.id ??
    null;

  const activeMemberId =
    (activeHouseholdId &&
      members.find(
        (m) => m.householdId === activeHouseholdId && m.id === preferredMemberId
      )?.id) ||
    (activeHouseholdId && myMemberIds[activeHouseholdId]) ||
    members.find((m) => m.householdId === activeHouseholdId)?.id ||
    null;

  return {
    db: {
      schemaVersion: 1,
      households,
      members,
      chores,
      rewards: (rewRes.data ?? []).map(mapReward),
      redemptions: (redRes.data ?? []).map(mapRedemption),
      bossBattles: (bossRes.data ?? []).map(mapBossBattle),
      activities: (actRes.data ?? []).map(mapActivity),
      session: {
        activeHouseholdId,
        activeMemberId,
        soundEnabled,
      },
    },
    myMemberIds,
  };
}

function toMemberRow(m: Member) {
  return {
    id: m.id,
    household_id: m.householdId,
    name: m.name,
    role: m.role,
    avatar_id: m.avatarId,
    accent_color: m.accentColor,
    xp: m.xp,
    weekly_xp: m.weeklyXp,
    gold: m.gold,
    streak_count: m.streakCount,
    last_completed_date: m.lastCompletedDate,
    streak_freezes: m.streakFreezes,
    earned_badges: m.earnedBadges,
    bounties_completed: m.bountiesCompleted,
    roulette_completed: m.rouletteCompleted,
    bosses_defeated: m.bossesDefeated,
    early_bird_count: m.earlyBirdCount,
    epic_completed: m.epicCompleted,
    created_at: m.createdAt,
  };
}

function toChoreRow(c: Chore, photoProofPath?: string) {
  return {
    id: c.id,
    household_id: c.householdId,
    title: c.title,
    description: c.description,
    difficulty: c.difficulty,
    gold_reward: c.goldReward,
    xp_reward: c.xpReward,
    due_date: c.dueDate,
    recurrence: c.recurrence,
    assignee_id: c.assigneeId,
    is_open_bounty: c.isOpenBounty,
    bounty_bonus_percent: c.bountyBonusPercent,
    roulette_bonus_percent: c.rouletteBonusPercent,
    requires_photo_proof: c.requiresPhotoProof,
    status: c.status,
    photo_proof_path:
      c.status === "open" ? null : photoProofPath ?? c.photoProofPath ?? null,
    photo_proof_note: c.photoProofNote ?? null,
    rejection_note: c.rejectionNote ?? null,
    submitted_by_id: c.submittedById ?? null,
    submitted_at: c.submittedAt ?? null,
    completed_by_id: c.completedById ?? null,
    completed_at: c.completedAt ?? null,
    created_by_id: c.createdById || null,
    created_at: c.createdAt,
  };
}

function toRewardRow(r: RewardItem) {
  return {
    id: r.id,
    household_id: r.householdId,
    title: r.title,
    description: r.description,
    cost_gold: r.costGold,
    icon: r.icon,
    category: r.category,
    is_active: r.isActive,
    created_by_id: r.createdById || null,
    created_at: r.createdAt,
  };
}

function toRedemptionRow(r: RewardRedemption) {
  return {
    id: r.id,
    household_id: r.householdId,
    reward_id: r.rewardId || null,
    reward_title: r.rewardTitle,
    reward_icon: r.rewardIcon,
    cost_gold: r.costGold,
    member_id: r.memberId,
    status: r.status,
    created_at: r.createdAt,
    resolved_at: r.resolvedAt ?? null,
    resolved_by_id: r.resolvedById ?? null,
  };
}

function toBossRow(b: BossBattle) {
  return {
    id: b.id,
    household_id: b.householdId,
    name: b.name,
    subtitle: b.subtitle,
    boss_avatar: b.bossAvatar,
    max_hp: b.maxHp,
    current_hp: b.currentHp,
    group_reward: b.groupReward,
    week_start_date: b.weekStartDate,
    week_end_date: b.weekEndDate,
    status: b.status,
    defeated_at: b.defeatedAt ?? null,
    contributions: b.contributions,
  };
}

function toActivityRow(a: ActivityEvent) {
  return {
    id: a.id,
    household_id: a.householdId,
    type: a.type,
    actor_id: a.actorId || null,
    message: a.message,
    detail: a.detail ?? null,
    xp_delta: a.xpDelta ?? null,
    gold_delta: a.goldDelta ?? null,
    created_at: a.createdAt,
  };
}

function computeDiff<T extends { id: string }>(
  prev: T[],
  next: T[],
  normalize?: (item: T) => unknown
) {
  const prevById = new Map(prev.map((i) => [i.id, i]));
  const nextById = new Map(next.map((i) => [i.id, i]));

  const upserts: T[] = [];
  for (const item of next) {
    const oldItem = prevById.get(item.id);
    if (!oldItem) {
      upserts.push(item);
    } else {
      const a = JSON.stringify(normalize ? normalize(oldItem) : oldItem);
      const b = JSON.stringify(normalize ? normalize(item) : item);
      if (a !== b) upserts.push(item);
    }
  }

  const deletedIds: string[] = [];
  for (const item of prev) {
    if (!nextById.has(item.id)) deletedIds.push(item.id);
  }

  return { upserts, deletedIds };
}

export async function syncDiffToSupabase(
  supabase: SupabaseClient,
  prevDb: AppDatabase,
  nextDb: AppDatabase
): Promise<void> {
  // 1. Members
  const memberDiff = computeDiff(prevDb.members, nextDb.members);
  if (memberDiff.upserts.length > 0) {
    const { error } = await supabase
      .from("members")
      .upsert(memberDiff.upserts.map(toMemberRow), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  if (memberDiff.deletedIds.length > 0) {
    const { error } = await supabase
      .from("members")
      .delete()
      .in("id", memberDiff.deletedIds);
    if (error) throw new Error(error.message);
  }

  // 2. Chores (upload any newly attached data URL photo proof to Storage first)
  const choreDiff = computeDiff(prevDb.chores, nextDb.chores);
  if (choreDiff.upserts.length > 0) {
    const choreRows = [];
    for (const ch of choreDiff.upserts) {
      let uploadedPath = ch.photoProofPath;
      if (ch.photoProofDataUrl && ch.photoProofDataUrl.startsWith("data:")) {
        const path = await uploadChorePhotoProof(
          supabase,
          ch.householdId,
          ch.id,
          ch.photoProofDataUrl
        );
        if (path) uploadedPath = path;
      }
      choreRows.push(toChoreRow(ch, uploadedPath));
    }
    const { error } = await supabase
      .from("chores")
      .upsert(choreRows, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  if (choreDiff.deletedIds.length > 0) {
    const { error } = await supabase
      .from("chores")
      .delete()
      .in("id", choreDiff.deletedIds);
    if (error) throw new Error(error.message);
  }

  // 3. Rewards
  const rewardDiff = computeDiff(prevDb.rewards, nextDb.rewards);
  if (rewardDiff.upserts.length > 0) {
    const { error } = await supabase
      .from("rewards")
      .upsert(rewardDiff.upserts.map(toRewardRow), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  if (rewardDiff.deletedIds.length > 0) {
    const { error } = await supabase
      .from("rewards")
      .delete()
      .in("id", rewardDiff.deletedIds);
    if (error) throw new Error(error.message);
  }

  // 4. Redemptions
  const redemptionDiff = computeDiff(prevDb.redemptions, nextDb.redemptions);
  if (redemptionDiff.upserts.length > 0) {
    const { error } = await supabase
      .from("redemptions")
      .upsert(redemptionDiff.upserts.map(toRedemptionRow), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }

  // 5. Boss Battles
  const bossDiff = computeDiff(prevDb.bossBattles, nextDb.bossBattles);
  if (bossDiff.upserts.length > 0) {
    const { error } = await supabase
      .from("boss_battles")
      .upsert(bossDiff.upserts.map(toBossRow), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
  if (bossDiff.deletedIds.length > 0) {
    const { error } = await supabase
      .from("boss_battles")
      .delete()
      .in("id", bossDiff.deletedIds);
    if (error) throw new Error(error.message);
  }

  // 6. Activities (append-only inserts)
  const actDiff = computeDiff(prevDb.activities, nextDb.activities);
  if (actDiff.upserts.length > 0) {
    const { error } = await supabase
      .from("activities")
      .upsert(actDiff.upserts.map(toActivityRow), { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
}

export async function createCloudHousehold(
  supabase: SupabaseClient,
  input: {
    householdName: string;
    themeEmoji: string;
    inviteCode: string;
    playerName: string;
    avatarId: AvatarId;
    seedStarter?: boolean;
  }
): Promise<{ householdId: string; memberId: string }> {
  const { data, error } = await supabase.rpc("create_household_with_admin", {
    p_household_name: input.householdName,
    p_theme_emoji: input.themeEmoji,
    p_invite_code: input.inviteCode,
    p_player_name: input.playerName,
    p_avatar_id: input.avatarId,
    p_seed_starter: input.seedStarter ?? true,
  });

  if (error) throw new Error(error.message);
  return {
    householdId: String(data.household_id),
    memberId: String(data.member_id),
  };
}

export async function joinCloudHousehold(
  supabase: SupabaseClient,
  input: {
    inviteCode: string;
    playerName: string;
    avatarId: AvatarId;
    role: UserRole;
  }
): Promise<{ householdId: string; memberId: string; alreadyMember: boolean }> {
  const { data, error } = await supabase.rpc("join_household_by_code", {
    p_invite_code: input.inviteCode,
    p_player_name: input.playerName,
    p_avatar_id: input.avatarId,
    p_role: input.role,
  });

  if (error) throw new Error(error.message);
  return {
    householdId: String(data.household_id),
    memberId: String(data.member_id),
    alreadyMember: Boolean(data.already_member),
  };
}

export async function addCloudManagedMember(
  supabase: SupabaseClient,
  input: {
    householdId: string;
    name: string;
    avatarId: AvatarId;
    role: UserRole;
  }
): Promise<void> {
  const { error } = await supabase.from("members").insert({
    household_id: input.householdId,
    name: input.name.trim(),
    avatar_id: input.avatarId,
    role: input.role,
    gold: 50,
  });
  if (error) throw new Error(error.message);
}

export function subscribeHouseholdRealtime(
  supabase: SupabaseClient,
  householdId: string,
  onRemoteChange: () => void
): () => void {
  const tables = [
    "members",
    "chores",
    "rewards",
    "redemptions",
    "boss_battles",
    "activities",
  ];

  let channel = supabase.channel(`household-sync-${householdId}`);

  channel = channel.on(
    "postgres_changes",
    {
      event: "*",
      schema: "public",
      table: "households",
      filter: `id=eq.${householdId}`,
    },
    onRemoteChange
  );

  for (const table of tables) {
    channel = channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table,
        filter: `household_id=eq.${householdId}`,
      },
      onRemoteChange
    );
  }

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel).catch(() => undefined);
  };
}
