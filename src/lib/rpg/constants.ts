import type {
  AvatarId,
  BadgeDefinition,
  BossAvatar,
  ChoreDifficulty,
  Weekday,
} from "@/types/chorequest";

export const DIFFICULTY_CONFIG: Record<
  ChoreDifficulty,
  {
    label: string;
    defaultXp: number;
    defaultGold: number;
    badgeBg: string;
    badgeText: string;
    borderColor: string;
    accentHex: string;
  }
> = {
  easy: {
    label: "Easy",
    defaultXp: 25,
    defaultGold: 20,
    badgeBg: "bg-emerald-100",
    badgeText: "text-emerald-800",
    borderColor: "border-emerald-200",
    accentHex: "#10b981",
  },
  medium: {
    label: "Medium",
    defaultXp: 50,
    defaultGold: 45,
    badgeBg: "bg-sky-100",
    badgeText: "text-sky-800",
    borderColor: "border-sky-200",
    accentHex: "#0ea5e9",
  },
  hard: {
    label: "Hard",
    defaultXp: 90,
    defaultGold: 85,
    badgeBg: "bg-amber-100",
    badgeText: "text-amber-800",
    borderColor: "border-amber-200",
    accentHex: "#f59e0b",
  },
  epic: {
    label: "Epic",
    defaultXp: 150,
    defaultGold: 150,
    badgeBg: "bg-purple-100",
    badgeText: "text-purple-800",
    borderColor: "border-purple-200",
    accentHex: "#8b5cf6",
  },
};

export const AVATAR_CATALOG: Record<
  AvatarId,
  {
    name: string;
    emoji: string;
    title: string;
    bgClass: string;
    ringClass: string;
    hex: string;
  }
> = {
  fox: {
    name: "Rusty Fox",
    emoji: "🦊",
    title: "Swift Scout",
    bgClass: "bg-orange-100",
    ringClass: "ring-orange-400",
    hex: "#f97316",
  },
  owl: {
    name: "Sage Owl",
    emoji: "🦉",
    title: "Arcane Planner",
    bgClass: "bg-indigo-100",
    ringClass: "ring-indigo-400",
    hex: "#6366f1",
  },
  bear: {
    name: "Oak Bear",
    emoji: "🐻",
    title: "Stalwart Guardian",
    bgClass: "bg-amber-100",
    ringClass: "ring-amber-400",
    hex: "#d97706",
  },
  cat: {
    name: "Shadow Cat",
    emoji: "🐱",
    title: "Nimble Rogue",
    bgClass: "bg-pink-100",
    ringClass: "ring-pink-400",
    hex: "#ec4899",
  },
  dragon: {
    name: "Spark Dragon",
    emoji: "🐲",
    title: "Flame Champion",
    bgClass: "bg-emerald-100",
    ringClass: "ring-emerald-400",
    hex: "#10b981",
  },
  bunny: {
    name: "Clover Bunny",
    emoji: "🐰",
    title: "Potion Brewer",
    bgClass: "bg-sky-100",
    ringClass: "ring-sky-400",
    hex: "#0ea5e9",
  },
  wolf: {
    name: "Frost Wolf",
    emoji: "🐺",
    title: "Pack Tracker",
    bgClass: "bg-slate-200",
    ringClass: "ring-slate-400",
    hex: "#64748b",
  },
  frog: {
    name: "Moss Frog",
    emoji: "🐸",
    title: "Joyful Bard",
    bgClass: "bg-lime-100",
    ringClass: "ring-lime-400",
    hex: "#84cc16",
  },
};

export const STREAK_MULTIPLIER_TIERS = [
  { minDays: 14, multiplier: 2.0, label: "2.0x Legendary Flame" },
  { minDays: 7, multiplier: 1.5, label: "1.5x Blazing Streak" },
  { minDays: 3, multiplier: 1.25, label: "1.25x Hot Streak" },
  { minDays: 0, multiplier: 1.0, label: "1.0x Base" },
] as const;

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: "early_bird",
    name: "Early Bird",
    description: "Complete a chore before 9:00 AM",
    icon: "🌅",
    colorClass: "bg-amber-50 border-amber-200 text-amber-900",
    targetCount: 1,
    getProgress: (m) => m.earlyBirdCount,
  },
  {
    id: "bounty_hunter",
    name: "Bounty Hunter",
    description: "Claim and finish 5 Open Bounty chores",
    icon: "🎯",
    colorClass: "bg-rose-50 border-rose-200 text-rose-900",
    targetCount: 5,
    getProgress: (m) => m.bountiesCompleted,
  },
  {
    id: "clean_sweep",
    name: "Clean Sweep",
    description: "Finish all of your assigned chores for the week",
    icon: "🧹",
    colorClass: "bg-emerald-50 border-emerald-200 text-emerald-900",
    targetCount: 1,
    getProgress: (m) => (m.earnedBadges.includes("clean_sweep") ? 1 : 0),
  },
  {
    id: "streak_3",
    name: "Spark Keeper",
    description: "Reach a 3-day chore streak (1.25x multiplier)",
    icon: "🔥",
    colorClass: "bg-orange-50 border-orange-200 text-orange-900",
    targetCount: 3,
    getProgress: (m) => m.streakCount,
  },
  {
    id: "streak_7",
    name: "Blazing Champion",
    description: "Reach a 7-day chore streak (1.5x multiplier)",
    icon: "⚡",
    colorClass: "bg-yellow-50 border-yellow-200 text-yellow-900",
    targetCount: 7,
    getProgress: (m) => m.streakCount,
  },
  {
    id: "boss_slayer",
    name: "Boss Slayer",
    description: "Help defeat a Household Boss Battle",
    icon: "⚔️",
    colorClass: "bg-purple-50 border-purple-200 text-purple-900",
    targetCount: 1,
    getProgress: (m) => m.bossesDefeated,
  },
  {
    id: "epic_hero",
    name: "Epic Hero",
    description: "Conquer an Epic-tier chore",
    icon: "👑",
    colorClass: "bg-violet-50 border-violet-200 text-violet-900",
    targetCount: 1,
    getProgress: (m) => m.epicCompleted,
  },
  {
    id: "roulette_winner",
    name: "Wheel Spinner",
    description: "Complete a chore assigned by Chore Roulette",
    icon: "🎡",
    colorClass: "bg-cyan-50 border-cyan-200 text-cyan-900",
    targetCount: 1,
    getProgress: (m) => m.rouletteCompleted,
  },
];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

export const BOSS_PRESETS: Array<{
  name: string;
  subtitle: string;
  bossAvatar: BossAvatar;
  maxHp: number;
  groupReward: string;
}> = [
  {
    name: "The Clutter Leviathan",
    subtitle: "Weekly Co-op Raid • Deal damage with every chore!",
    bossAvatar: "kraken",
    maxHp: 1200,
    groupReward: "Friday Pizza & Game Night 🍕",
  },
  {
    name: "Dust Bunny Dragon",
    subtitle: "Deep Clean Offensive • Sweep, scrub, and conquer!",
    bossAvatar: "dragon",
    maxHp: 1800,
    groupReward: "Ice Cream Sundae Bar 🍨",
  },
  {
    name: "Dish-Mountain Golem",
    subtitle: "Kitchen Siege • Keep counters sparkling all week!",
    bossAvatar: "golem",
    maxHp: 1000,
    groupReward: "Takeout Sushi Night 🍣",
  },
  {
    name: "Laundry Hydra",
    subtitle: "Fold & Conquer • Two shirts folded, one head down!",
    bossAvatar: "hydra",
    maxHp: 1500,
    groupReward: "Movie Marathon + Popcorn Bucket 🍿",
  },
];

export const BOSS_AVATAR_EMOJI: Record<BossAvatar, string> = {
  dragon: "🐉",
  kraken: "🐙",
  golem: "🗿",
  hydra: "👾",
};

export const DEFAULT_BOUNTY_BONUS_PERCENT = 25;
export const ROULETTE_BONUS_PERCENT = 20;
export const STREAK_FREEZE_COST_GOLD = 100;
