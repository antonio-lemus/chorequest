"use client";

import React, { useState } from "react";
import { Camera, Sparkles, X } from "lucide-react";
import { useChoreQuest } from "@/context/ChoreQuestContext";
import { DIFFICULTY_CONFIG, WEEKDAY_LABELS } from "@/lib/rpg/constants";
import { getLocalDateString } from "@/lib/rpg/engine";
import type {
  Chore,
  ChoreDifficulty,
  RecurrenceFrequency,
  Weekday,
} from "@/types/chorequest";

interface ChoreFormModalProps {
  open: boolean;
  editingChore?: Chore | null;
  defaultOpenBounty?: boolean;
  onClose: () => void;
}

export function ChoreFormModal({
  open,
  editingChore,
  defaultOpenBounty = false,
  onClose,
}: ChoreFormModalProps) {
  const { householdMembers, activeMember, createChore, updateChore } =
    useChoreQuest();

  const [title, setTitle] = useState(editingChore?.title ?? "");
  const [description, setDescription] = useState(
    editingChore?.description ?? ""
  );
  const [difficulty, setDifficulty] = useState<ChoreDifficulty>(
    editingChore?.difficulty ?? "medium"
  );
  const [xpReward, setXpReward] = useState(
    editingChore?.xpReward ?? DIFFICULTY_CONFIG.medium.defaultXp
  );
  const [goldReward, setGoldReward] = useState(
    editingChore?.goldReward ?? DIFFICULTY_CONFIG.medium.defaultGold
  );
  const [dueDate, setDueDate] = useState(
    editingChore?.dueDate ?? getLocalDateString()
  );
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    editingChore?.recurrence.frequency ?? "none"
  );
  const [customDays, setCustomDays] = useState<Weekday[]>(
    editingChore?.recurrence.customDays ?? [1, 3, 5]
  );
  const [assigneeId, setAssigneeId] = useState<string>(
    editingChore
      ? editingChore.assigneeId ?? "bounty"
      : defaultOpenBounty
      ? "bounty"
      : activeMember?.id ?? "bounty"
  );
  const [requiresPhotoProof, setRequiresPhotoProof] = useState(
    editingChore?.requiresPhotoProof ?? false
  );

  if (!open) return null;

  const handleDifficultyChange = (nextDiff: ChoreDifficulty) => {
    setDifficulty(nextDiff);
    if (!editingChore) {
      setXpReward(DIFFICULTY_CONFIG[nextDiff].defaultXp);
      setGoldReward(DIFFICULTY_CONFIG[nextDiff].defaultGold);
    }
  };

  const toggleCustomDay = (day: Weekday) => {
    setCustomDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedAssignee = assigneeId === "bounty" ? null : assigneeId;
    const recurrence = {
      frequency,
      customDays: frequency === "custom" ? customDays : undefined,
    };

    if (editingChore) {
      const res = updateChore(editingChore.id, {
        title,
        description,
        difficulty,
        xpReward,
        goldReward,
        dueDate,
        recurrence,
        assigneeId: resolvedAssignee,
        requiresPhotoProof,
      });
      if (res.ok) onClose();
      return;
    }

    const res = createChore({
      title,
      description,
      difficulty,
      xpReward,
      goldReward,
      dueDate,
      recurrence,
      assigneeId: resolvedAssignee,
      requiresPhotoProof,
    });
    if (res.ok) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingChore ? "Edit Quest" : "Create New Quest"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-pop-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-black text-slate-900">
            {editingChore ? "Edit Quest" : "Create New Quest"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              Quest Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Vacuum Upstairs Hallway"
              required
              className="mt-1 w-full rounded-2xl border-2 border-slate-200 px-3.5 py-2.5 text-sm font-semibold focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Clear instructions or helpful checklist notes..."
              className="mt-1 w-full rounded-2xl border-2 border-slate-200 px-3.5 py-2 text-sm font-medium focus:border-emerald-400 focus:outline-none"
            />
          </div>

          {/* Difficulty Tier */}
          <div>
            <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              Difficulty Tier
            </label>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(Object.keys(DIFFICULTY_CONFIG) as ChoreDifficulty[]).map(
                (tier) => {
                  const cfg = DIFFICULTY_CONFIG[tier];
                  const selected = difficulty === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleDifficultyChange(tier)}
                      className={`rounded-2xl border-2 px-2 py-2 text-center text-xs font-extrabold transition ${
                        selected
                          ? `${cfg.badgeBg} ${cfg.badgeText} border-slate-900 shadow-xs`
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* XP, Gold, Due Date */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-xs font-extrabold text-slate-600">
                XP Value
              </label>
              <input
                type="number"
                min={5}
                max={1000}
                value={xpReward}
                onChange={(e) => setXpReward(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-extrabold text-slate-600">
                Gold Value
              </label>
              <input
                type="number"
                min={5}
                max={1000}
                value={goldReward}
                onChange={(e) => setGoldReward(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-bold focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-extrabold text-slate-600">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-slate-200 px-2.5 py-2 text-xs font-bold focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Recurrence */}
          <div>
            <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              Schedule
            </label>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(
                [
                  { id: "none", label: "One-off" },
                  { id: "daily", label: "Daily" },
                  { id: "weekly", label: "Weekly" },
                  { id: "custom", label: "Custom" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFrequency(opt.id)}
                  className={`rounded-xl border-2 py-2 text-xs font-extrabold ${
                    frequency === opt.id
                      ? "border-sky-500 bg-sky-50 text-sky-800"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {frequency === "custom" && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {([0, 1, 2, 3, 4, 5, 6] as Weekday[]).map((day) => {
                  const selected = customDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleCustomDay(day)}
                      className={`rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
                        selected
                          ? "border-sky-600 bg-sky-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {WEEKDAY_LABELS[day]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Assignment */}
          <div>
            <label className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
              Assign To
            </label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 w-full rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-emerald-400 focus:outline-none"
            >
              <option value="bounty">
                🎯 Open Bounty Board (+25% Bonus Points!)
              </option>
              {householdMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.role})
                </option>
              ))}
            </select>
          </div>

          {/* Photo Proof Toggle */}
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Camera className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">
                  Require Photo Proof & Admin Approval
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Player uploads a photo before Admin grants XP & Gold
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={requiresPhotoProof}
              onChange={(e) => setRequiresPhotoProof(e.target.checked)}
              className="h-5 w-5 rounded accent-emerald-600"
            />
          </label>

          <button
            type="submit"
            className="btn-tactile flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-5 py-3 font-display text-base font-black text-white hover:bg-emerald-600"
          >
            <Sparkles className="h-4 w-4" />
            {editingChore ? "Save Quest Changes" : "Launch Quest"}
          </button>
        </form>
      </div>
    </div>
  );
}
