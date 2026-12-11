# ChoreQuest

An RPG-style household chore manager that turns daily tasks into a game for families and roommates. Earn XP and Gold for completing chores, climb leaderboards, team up for weekly Boss Battles, redeem custom rewards, and switch profiles on shared devices with PIN-protected Kid/Kiosk Mode.

**[Launch ChoreQuest Live →](https://chorequest-delta.vercel.app/)**

<!-- Drag and drop your 15-20s .mp4 demo video or screenshot right here in GitHub's editor -->

---

## Try & Install
ChoreQuest runs directly in the browser and can be installed as an app on your phone or tablet:
- **iOS (Safari):** Open the link → tap **Share** → **Add to Home Screen**.
- **Android / Desktop (Chrome/Edge):** Open the link → tap **Install App** (or the browser menu → **Add to Home Screen**).

---

## Features

### Household & Roles
- **Household Invites:** Create a household or join an existing one with an invite code.
- **Role-Based Access:** Supports **Admin** (manage chores, approve completions, fulfill rewards), **Member** (full player accounts), and **Kid Mode** (managed profiles with no email or phone required).
- **Shared Tablet / Kiosk Mode:** One-tap profile switcher with large avatar cards and optional 4-digit PINs. Exiting Kiosk Mode or accessing Admin controls is protected by a parent PIN.

### Task Management & Gamification
- **Chores & Open Bounty Board:** Assign recurring or one-off tasks with difficulty tiers (Easy, Medium, Hard, Epic), or post unclaimed tasks to an open bounty board for bonus points.
- **Photo Proof & Approval Queue:** Optional photo verification before awarding points, routed to an Admin approval queue.
- **Streaks & Multipliers:** Daily completion streaks unlock point multipliers (e.g., 1.25x, 1.5x), with a "Streak Freeze" item available in the store.
- **Co-op Boss Battles:** Weekly household goals with a shared boss health bar—every completed chore deals damage to unlock a group reward.
- **Chore Roulette & Badges:** Spin-the-wheel random task assignment for bonus Gold, plus unlockable achievement badges.
- **Custom Reward Store & Leaderboards:** Redeem earned Gold for household-defined rewards and track weekly and all-time XP rankings.

---

## Tech Stack
- **Frontend:** React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Auth:** Supabase (PostgreSQL, Authentication, Row Level Security)
- **Distribution:** Progressive Web App (PWA)

---

## Roadmap
- [ ] Push notifications for chore reminders and reward redemptions
- [ ] Custom SMTP integration for production email verification
- [ ] Offline sync support for shared family tablets

---

## License
This project is licensed under the [MIT License](LICENSE).
