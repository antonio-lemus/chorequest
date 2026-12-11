import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "@/app/page";
import { ChoreQuestProvider } from "@/context/ChoreQuestContext";

vi.mock("canvas-confetti", () => ({
  default: vi.fn(),
}));

describe("DashboardPage integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders seeded household, boss battle, and completes a quest", () => {
    render(
      <ChoreQuestProvider>
        <DashboardPage />
      </ChoreQuestProvider>
    );

    expect(screen.getByText(/Hey, Alex!/i)).toBeInTheDocument();
    expect(screen.getByText(/The Clutter Leviathan/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Unload & Reload Dishwasher/i)
    ).toBeInTheDocument();

    const completeButton = screen.getByRole("button", {
      name: /Complete Unload & Reload Dishwasher/i,
    });
    fireEvent.click(completeButton);

    // Alex advances from 6-day streak to 7-day streak!
    expect(screen.getByText(/7-Day Streak/i)).toBeInTheDocument();
  });

  it("allows dealing damage to the boss and editing boss time frame", () => {
    render(
      <ChoreQuestProvider>
        <DashboardPage />
      </ChoreQuestProvider>
    );

    // Open Deal Damage modal
    fireEvent.click(screen.getByRole("button", { name: /Deal Damage/i }));
    expect(
      screen.getByText(/Attack The Clutter Leviathan/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Deal 50 Damage Now!/i })
    );
    // Boss HP dropped from 390 to 340
    expect(screen.getByText(/340 \/ 1,200 HP/i)).toBeInTheDocument();

    // Open Edit / Time Frame modal
    fireEvent.click(
      screen.getByRole("button", { name: /Edit \/ Time Frame/i })
    );
    expect(screen.getByText(/Boss Battle Time Frame/i)).toBeInTheDocument();
  });
});
