import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BountyBoardPage from "@/app/bounties/page";
import LeaderboardPage from "@/app/leaderboard/page";
import ProfilePage from "@/app/profile/page";
import RewardStorePage from "@/app/store/page";
import { ToastStack } from "@/components/ui/ToastStack";
import { ChoreQuestProvider } from "@/context/ChoreQuestContext";

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

describe("ChoreQuest App Pages", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders Bounty Board and claims an open bounty", () => {
    render(
      <ChoreQuestProvider>
        <BountyBoardPage />
        <ToastStack />
      </ChoreQuestProvider>
    );

    expect(
      screen.getByText(/Claim Bounties for Bonus Gold/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/All Bounties \(5\)/i)).toBeInTheDocument();

    const claimButtons = screen.getAllByRole("button", {
      name: /Claim Quest/i,
    });
    fireEvent.click(claimButtons[0]);

    expect(screen.getByText(/Bounty Claimed!/i)).toBeInTheDocument();
    expect(screen.getByText(/All Bounties \(4\)/i)).toBeInTheDocument();
  });

  it("renders Leaderboard with Weekly/All-Time toggle and Live Feed", () => {
    render(
      <ChoreQuestProvider>
        <LeaderboardPage />
      </ChoreQuestProvider>
    );

    expect(screen.getByText(/Leaderboard & Live Feed/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Live Household Activity Feed/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /All-Time XP/i }));
    expect(screen.getAllByText(/1,120 XP/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders Reward Store, buys a Streak Freeze, and shows Admin queue", () => {
    render(
      <ChoreQuestProvider>
        <RewardStorePage />
        <ToastStack />
      </ChoreQuestProvider>
    );

    expect(screen.getByText(/Streak Freeze Charm/i)).toBeInTheDocument();
    expect(screen.getByText(/Admin Fulfillment Queue/i)).toBeInTheDocument();

    const redeemButtons = screen.getAllByRole("button", { name: /^Redeem$/i });
    fireEvent.click(redeemButtons[0]); // Streak Freeze Charm (100 Gold)
    expect(screen.getByText(/Streak Freeze Equipped!/i)).toBeInTheDocument();
    expect(screen.getByText("320")).toBeInTheDocument();
  });

  it("renders Profile, Achievement Badges, and Household Invite Code", () => {
    render(
      <ChoreQuestProvider>
        <ProfilePage />
      </ChoreQuestProvider>
    );

    expect(screen.getByText(/Achievement Badges/i)).toBeInTheDocument();
    expect(screen.getByText(/Invite Code: MAPLE-2026/i)).toBeInTheDocument();
    expect(screen.getByText(/Early Bird/i)).toBeInTheDocument();
  });
});
