export type UserRole = "admin" | "member";

export type ChoreDifficulty = "easy" | "medium" | "hard" | "epic";

export type RecurrenceFrequency = "none" | "daily" | "weekly" | "custom";

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ChoreStatus = "open" | "pending_approval" | "completed";

export type BadgeId =
  | "early_bird"
  | "bounty_hunter"
  | "clean_sweep"
  | "streak_3"
  | "streak_7"
  | "boss_slayer"
  | "epic_hero"
  | "roulette_winner";

export type AvatarId =
  | "fox"
  | "owl"
  | "bear"
  | "cat"
  | "dragon"
  | "bunny"
  | "wolf"
  | "frog";

export interface Household {
  id: string;
  name: string;
  inviteCode: string;
  themeEmoji: string;
  createdAt: string;
  createdById: string;
}

export interface Member {
  id: string;
  householdId: string;
  name: string;
  role: UserRole;
  avatarId: AvatarId;
  accentColor: string;
  xp: number;
  weeklyXp: number;
  gold: number;
  streakCount: number;
  lastCompletedDate: string | null;
  streakFreezes: number;
  earnedBadges: BadgeId[];
  bountiesCompleted: number;
  rouletteCompleted: number;
  bossesDefeated: number;
  earlyBirdCount: number;
  epicCompleted: number;
  createdAt: string;
}

export interface ChoreRecurrence {
  frequency: RecurrenceFrequency;
  customDays?: Weekday[];
}

export interface Chore {
  id: string;
  householdId: string;
  title: string;
  description: string;
  difficulty: ChoreDifficulty;
  goldReward: number;
  xpReward: number;
  dueDate: string;
  recurrence: ChoreRecurrence;
  assigneeId: string | null;
  isOpenBounty: boolean;
  bountyBonusPercent: number;
  rouletteBonusPercent: number;
  requiresPhotoProof: boolean;
  status: ChoreStatus;
  photoProofDataUrl?: string;
  photoProofPath?: string;
  photoProofNote?: string;
  rejectionNote?: string;
  submittedById?: string;
  submittedAt?: string;
  completedById?: string;
  completedAt?: string;
  createdById: string;
  createdAt: string;
}

export type RewardCategory = "custom" | "streak_freeze";

export interface RewardItem {
  id: string;
  householdId: string;
  title: string;
  description: string;
  costGold: number;
  icon: string;
  category: RewardCategory;
  isActive: boolean;
  createdById: string;
  createdAt: string;
}

export type RedemptionStatus = "pending" | "fulfilled" | "refunded";

export interface RewardRedemption {
  id: string;
  householdId: string;
  rewardId: string;
  rewardTitle: string;
  rewardIcon: string;
  costGold: number;
  memberId: string;
  status: RedemptionStatus;
  createdAt: string;
  resolvedAt?: string;
  resolvedById?: string;
}

export type BossAvatar = "dragon" | "kraken" | "golem" | "hydra";

export interface BossBattle {
  id: string;
  householdId: string;
  name: string;
  subtitle: string;
  bossAvatar: BossAvatar;
  maxHp: number;
  currentHp: number;
  groupReward: string;
  weekStartDate: string;
  weekEndDate: string;
  status: "active" | "defeated";
  defeatedAt?: string;
  contributions: Record<string, number>;
}

export type ActivityType =
  | "chore_completed"
  | "chore_submitted"
  | "chore_rejected"
  | "bounty_claimed"
  | "roulette_spin"
  | "level_up"
  | "boss_hit"
  | "boss_defeated"
  | "reward_redeemed"
  | "reward_fulfilled"
  | "streak_freeze_used"
  | "badge_unlocked"
  | "member_joined";

export interface ActivityEvent {
  id: string;
  householdId: string;
  type: ActivityType;
  actorId: string;
  message: string;
  detail?: string;
  xpDelta?: number;
  goldDelta?: number;
  createdAt: string;
}

export interface SessionState {
  activeHouseholdId: string | null;
  activeMemberId: string | null;
  soundEnabled: boolean;
}

export interface AppDatabase {
  schemaVersion: number;
  households: Household[];
  members: Member[];
  chores: Chore[];
  rewards: RewardItem[];
  redemptions: RewardRedemption[];
  bossBattles: BossBattle[];
  activities: ActivityEvent[];
  session: SessionState;
}

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
  colorClass: string;
  targetCount: number;
  getProgress: (member: Member) => number;
}
