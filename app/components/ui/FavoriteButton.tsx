"use client";

import { Star } from "lucide-react";
import { useFavorites } from "../../lib/useFavorites";
import type { Tool } from "../../lib/tools";

export default function FavoriteButton({ tool, className = "" }: { tool: Tool; className?: string }) {
  const { has, toggle } = useFavorites();
  const chosen = has(tool.href);
  return (
    <button
      type="button" aria-pressed={chosen} aria-label={`${tool.name}, favorite`} title={chosen ? "Remove from favorites" : "Add to favorites"} onClick={() => toggle(tool.href)}
      className={`grid size-11 flex-none place-items-center rounded-[10px] text-muted hover:bg-tint aria-pressed:text-accent ${className}`}
    >
      <Star aria-hidden className={`size-5 ${chosen ? "fill-current" : ""}`} />
    </button>
  );
}
