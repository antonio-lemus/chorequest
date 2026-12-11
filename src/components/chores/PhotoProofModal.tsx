"use client";

import React, { useState } from "react";
import { Camera, CheckCircle2, ImagePlus, Upload, X } from "lucide-react";
import { compressImageFileToDataUrl } from "@/lib/image";
import type { Chore } from "@/types/chorequest";

interface PhotoProofModalProps {
  chore: Chore | null;
  onClose: () => void;
  onSubmit: (choreId: string, photoDataUrl: string, note: string) => void;
}

function generateQuickDemoSnapshotDataUrl(choreTitle: string): string {
  const safeTitle = choreTitle.slice(0, 32).replace(/[<>&]/g, "");
  return (
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#dcfce7"/>
            <stop offset="100%" stop-color="#dbeafe"/>
          </linearGradient>
        </defs>
        <rect width="600" height="400" rx="24" fill="url(#g)"/>
        <circle cx="300" cy="170" r="64" fill="#22c55e" opacity="0.2"/>
        <path d="M270 170 l22 22 l42 -46" fill="none" stroke="#16a34a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="300" y="275" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="#0f172a">${safeTitle}</text>
        <text x="300" y="312" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="#475569">Verified Photo Proof Snapshot</text>
      </svg>`
    )
  );
}

export function PhotoProofModal({
  chore,
  onClose,
  onSubmit,
}: PhotoProofModalProps) {
  const [photoDataUrl, setPhotoDataUrl] = useState<string>("");
  const [note, setNote] = useState("");
  const [loadingImage, setLoadingImage] = useState(false);

  if (!chore) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingImage(true);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setPhotoDataUrl(compressed);
    } finally {
      setLoadingImage(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoDataUrl) return;
    onSubmit(chore.id, photoDataUrl, note);
    setPhotoDataUrl("");
    setNote("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload Photo Proof"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800">
              <Camera className="h-3 w-3" />
              Photo Proof Required
            </span>
            <h3 className="mt-1.5 font-display text-lg font-black text-slate-900">
              {chore.title}
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Snap or upload a quick photo so an Admin can approve your XP &
              Gold.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {photoDataUrl ? (
            <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-200 bg-slate-50">
              <img
                src={photoDataUrl}
                alt="Uploaded chore proof"
                className="h-48 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPhotoDataUrl("")}
                className="absolute right-2 top-2 rounded-full bg-slate-900/75 px-2.5 py-1 text-xs font-bold text-white hover:bg-slate-900"
              >
                Retake
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/70 px-4 py-7 text-center transition hover:bg-sky-50">
                <Upload className="h-8 w-8 text-sky-600" />
                <span className="mt-2 text-sm font-extrabold text-sky-900">
                  {loadingImage
                    ? "Processing photo..."
                    : "Tap to Upload or Take Photo"}
                </span>
                <span className="mt-0.5 text-xs font-medium text-sky-700/80">
                  PNG, JPG, or camera capture
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setPhotoDataUrl(generateQuickDemoSnapshotDataUrl(chore.title))
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                <ImagePlus className="h-3.5 w-3.5 text-slate-500" />
                Use Quick Sample Proof (for desktop testing)
              </button>
            </div>
          )}

          <div>
            <label className="text-xs font-extrabold text-slate-700">
              Optional Note for Admin
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Took out both kitchen and bathroom bins!"
              className="mt-1 w-full rounded-xl border-2 border-slate-200 px-3 py-2 text-sm font-medium focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-sm font-extrabold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!photoDataUrl || loadingImage}
              className="btn-tactile flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2.5 font-display text-sm font-black text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-200 disabled:text-slate-400"
            >
              <CheckCircle2 className="h-4 w-4" />
              Submit for Approval
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
