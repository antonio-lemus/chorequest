"use client";

import { AVATAR_CATALOG } from "@/lib/rpg/constants";
import type { AvatarId } from "@/types/chorequest";

interface AvatarBadgeProps {
  avatarId: AvatarId;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  level?: number;
  className?: string;
}

const SIZE_MAP = {
  xs: "h-7 w-7 text-sm ring-2",
  sm: "h-9 w-9 text-lg ring-2",
  md: "h-11 w-11 text-xl ring-2",
  lg: "h-14 w-14 text-2xl ring-[3px]",
  xl: "h-20 w-20 text-4xl ring-4",
};

export function AvatarBadge({
  avatarId,
  size = "md",
  level,
  className = "",
}: AvatarBadgeProps) {
  const meta = AVATAR_CATALOG[avatarId] ?? AVATAR_CATALOG.fox;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`flex items-center justify-center rounded-2xl ${meta.bgClass} ${meta.ringClass} ${SIZE_MAP[size]} shadow-sm select-none`}
        title={`${meta.name} (${meta.title})`}
      >
        <span aria-hidden="true">{meta.emoji}</span>
      </div>
      {level !== undefined && (
        <span className="absolute -bottom-1 -right-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border-2 border-white bg-slate-900 px-1 text-[10px] font-extrabold text-white shadow">
          {level}
        </span>
      )}
    </div>
  );
}
