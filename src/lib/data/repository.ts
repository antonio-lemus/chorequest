import { createSeedDatabase } from "@/lib/data/seed";
import type { AppDatabase } from "@/types/chorequest";

const STORAGE_KEY = "chorequest.db.v1";

/**
 * Persistence contract designed for effortless migration from LocalStorage
 * to Supabase (Postgres + Auth + Storage) or Firebase (Firestore + Storage).
 *
 * UI and Context layers talk strictly through this interface.
 */
export interface ChoreQuestRepository {
  load(): AppDatabase;
  save(database: AppDatabase): void;
  resetDemo(): AppDatabase;
}

class LocalStorageRepository implements ChoreQuestRepository {
  load(): AppDatabase {
    if (typeof window === "undefined") {
      return createSeedDatabase();
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedDatabase();
        this.save(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<AppDatabase>;
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !Array.isArray(parsed.households) ||
        !Array.isArray(parsed.members) ||
        !Array.isArray(parsed.chores)
      ) {
        const seeded = createSeedDatabase();
        this.save(seeded);
        return seeded;
      }

      return {
        schemaVersion: parsed.schemaVersion ?? 1,
        households: parsed.households,
        members: parsed.members,
        chores: parsed.chores,
        rewards: Array.isArray(parsed.rewards) ? parsed.rewards : [],
        redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
        bossBattles: Array.isArray(parsed.bossBattles) ? parsed.bossBattles : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        session: parsed.session ?? {
          activeHouseholdId: parsed.households[0]?.id ?? null,
          activeMemberId: parsed.members[0]?.id ?? null,
          soundEnabled: true,
        },
      };
    } catch {
      const seeded = createSeedDatabase();
      this.save(seeded);
      return seeded;
    }
  }

  save(database: AppDatabase): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
    } catch {
      // Ignore quota exceeded errors gracefully if user uploads huge photos
    }
  }

  resetDemo(): AppDatabase {
    const seeded = createSeedDatabase();
    this.save(seeded);
    return seeded;
  }
}

let cachedRepo: ChoreQuestRepository | null = null;

/**
 * Swap implementation here to return a SupabaseRepository or FirebaseRepository
 * when migrating persistence to a remote backend.
 */
export function getChoreQuestRepository(): ChoreQuestRepository {
  if (!cachedRepo) {
    cachedRepo = new LocalStorageRepository();
  }
  return cachedRepo;
}
