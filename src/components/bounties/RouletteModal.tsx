"use client";

import React, { useMemo, useState } from "react";
import { Dices, Sparkles, X, Zap } from "lucide-react";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { ROULETTE_BONUS_PERCENT } from "@/lib/rpg/constants";
import { soundFx } from "@/lib/sound";
import type { Chore } from "@/types/chorequest";

interface RouletteModalProps {
  open: boolean;
  onClose: () => void;
}

const SLICE_COLORS = [
  "#0ea5e9",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function RouletteModal({ open, onClose }: RouletteModalProps) {
  const { db, openBountyChores, spinRoulette } = useChoreQuest();
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<Chore | null>(null);

  const candidates = useMemo(
    () => openBountyChores.slice(0, 8),
    [openBountyChores]
  );

  if (!open) return null;

  const handleSpin = () => {
    if (spinning || candidates.length === 0) return;
    setWinner(null);
    setSpinning(true);

    const chosenIndex = Math.floor(Math.random() * candidates.length);
    const chosenChore = candidates[chosenIndex];
    const sliceAngle = 360 / candidates.length;
    const centerOfSlice = chosenIndex * sliceAngle + sliceAngle / 2;
    const extraTurns = 360 * 5;
    const targetRotation =
      rotation - (rotation % 360) + extraTurns + (360 - centerOfSlice);

    setRotation(targetRotation);

    // Play ticking pulses during spin
    const tickInterval = setInterval(() => {
      soundFx.wheelTick(db.session.soundEnabled);
    }, 150);

    setTimeout(() => {
      clearInterval(tickInterval);
      setSpinning(false);
      setWinner(chosenChore);
      spinRoulette(chosenChore.id);
    }, 2500);
  };

  const handleClose = () => {
    if (spinning) return;
    setWinner(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chore Roulette Wheel"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-3xl border-2 border-slate-200 bg-white p-5 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-3 py-1 text-xs font-extrabold text-cyan-800">
            <Dices className="h-3.5 w-3.5" />+{ROULETTE_BONUS_PERCENT}% Bonus
            Payout
          </span>
          <button
            type="button"
            onClick={handleClose}
            disabled={spinning}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 className="mt-2 font-display text-2xl font-black text-slate-900">
          Chore Roulette
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Spin the wheel to randomly claim an open bounty with an instant +
          {ROULETTE_BONUS_PERCENT}% XP & Gold boost!
        </p>

        {candidates.length === 0 && !winner ? (
          <div className="my-6 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6">
            <p className="font-display text-base font-extrabold text-slate-700">
              All Open Bounties Claimed!
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Add a new Open Bounty chore first to spin the wheel.
            </p>
          </div>
        ) : (
          <div className="relative mx-auto my-5 flex h-64 w-64 items-center justify-center">
            {/* Pointer Triangle */}
            <div
              className="absolute -top-2 z-20 h-0 w-0 border-x-[12px] border-t-[20px] border-x-transparent border-t-slate-900 drop-shadow"
              aria-hidden="true"
            />

            {/* Spinning Wheel */}
            <div
              className="h-60 w-60 rounded-full border-4 border-slate-900 shadow-lg"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning
                  ? "transform 2.5s cubic-bezier(0.15, 0.85, 0.22, 1)"
                  : "none",
              }}
            >
              <svg viewBox="0 0 240 240" className="h-full w-full rounded-full">
                {candidates.length === 1 ? (
                  <circle cx="120" cy="120" r="118" fill={SLICE_COLORS[0]} />
                ) : (
                  candidates.map((ch, i) => {
                    const slice = 360 / candidates.length;
                    const startAngle = i * slice;
                    const endAngle = startAngle + slice;
                    const midAngle = startAngle + slice / 2;
                    const textPos = polarToCartesian(120, 120, 74, midAngle);
                    const label =
                      ch.title.length > 12
                        ? `${ch.title.slice(0, 11)}…`
                        : ch.title;

                    return (
                      <g key={ch.id}>
                        <path
                          d={describeSlice(120, 120, 120, startAngle, endAngle)}
                          fill={SLICE_COLORS[i % SLICE_COLORS.length]}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                        />
                        <text
                          x={textPos.x}
                          y={textPos.y}
                          fill="#ffffff"
                          fontSize="9.5"
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midAngle - 90}, ${textPos.x}, ${textPos.y})`}
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })
                )}
                <circle
                  cx="120"
                  cy="120"
                  r="20"
                  fill="#0f172a"
                  stroke="#ffffff"
                  strokeWidth="4"
                />
              </svg>
            </div>
          </div>
        )}

        {winner && (
          <div className="animate-pop-in mb-4 rounded-2xl border-2 border-cyan-200 bg-cyan-50 p-3.5 text-left">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wide text-cyan-800">
                <Sparkles className="h-3.5 w-3.5" />
                Quest Assigned!
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700">
                <Zap className="h-3.5 w-3.5 text-sky-600" />+
                {ROULETTE_BONUS_PERCENT}% Bonus
              </span>
            </div>
            <p className="mt-1 font-display text-base font-black text-slate-900">
              {winner.title}
            </p>
            <p className="text-xs font-medium text-slate-600">
              Added to your Today&apos;s Quests on the Dashboard.
            </p>
          </div>
        )}

        {winner ? (
          <button
            type="button"
            onClick={handleClose}
            className="btn-tactile w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 font-display text-base font-black text-white hover:bg-emerald-600"
          >
            Back to Quests!
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || candidates.length === 0}
            className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-cyan-700 bg-cyan-500 px-5 py-3 font-display text-base font-black text-white hover:bg-cyan-600 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Dices className="h-5 w-5" />
            {spinning ? "Spinning the Wheel..." : "Spin the Wheel!"}
          </button>
        )}
      </div>
    </div>
  );
}
