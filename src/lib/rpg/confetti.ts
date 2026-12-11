import confetti from "canvas-confetti";

export function fireLevelUpConfetti() {
  if (typeof window === "undefined") return;
  try {
    confetti({
      particleCount: 75,
      spread: 68,
      origin: { y: 0.65 },
      colors: ["#58cc02", "#ffc800", "#1cb0f6", "#ce82ff", "#ff9600"],
    });
  } catch {
    // Ignore in non-canvas environments like jsdom
  }
}

export function fireBossDefeatConfetti() {
  if (typeof window === "undefined") return;
  try {
    confetti({
      particleCount: 110,
      angle: 60,
      spread: 70,
      origin: { x: 0.15, y: 0.65 },
    });
    confetti({
      particleCount: 110,
      angle: 120,
      spread: 70,
      origin: { x: 0.85, y: 0.65 },
    });
  } catch {
    // Ignore in non-canvas environments like jsdom
  }
}
