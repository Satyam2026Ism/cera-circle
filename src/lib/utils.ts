import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function newId(prefix?: string): string {
  const raw = crypto.randomUUID();
  return prefix ? `${prefix}_${raw.replace(/-/g, "").slice(0, 16)}` : raw;
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "entity"
  );
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}

export function formatShortDate(input: Date | string | null | undefined): string {
  if (!input) return "Just now";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function computePersonalCompleteness(input: {
  fullName?: string;
  designation?: string;
  location?: string;
  bio?: string;
  avatarUrl?: string;
  skillsCount: number;
  experiencesCount: number;
  portfolioCount: number;
  credentialsCount: number;
}): number {
  let score = 0;
  if (input.fullName?.trim()) score += 15;
  if (input.designation?.trim()) score += 12;
  if (input.location?.trim()) score += 10;
  if (input.bio && input.bio.trim().length >= 20) score += 15;
  if (input.avatarUrl?.trim()) score += 8;
  if (input.skillsCount >= 1) score += 12;
  if (input.experiencesCount >= 1) score += 12;
  if (input.portfolioCount >= 1) score += 8;
  if (input.credentialsCount >= 1) score += 8;
  return Math.min(100, score);
}

export function computeBusinessCompleteness(input: {
  name?: string;
  industry?: string;
  location?: string;
  shortDescription?: string;
  logoUrl?: string;
  serviceCategoriesCount: number;
  credentialsCount: number;
  membersCount: number;
}): number {
  let score = 0;
  if (input.name?.trim()) score += 18;
  if (input.industry?.trim()) score += 12;
  if (input.location?.trim()) score += 12;
  if (input.shortDescription && input.shortDescription.trim().length >= 20) score += 16;
  if (input.logoUrl?.trim()) score += 10;
  if (input.serviceCategoriesCount >= 1) score += 12;
  if (input.credentialsCount >= 1) score += 10;
  if (input.membersCount >= 1) score += 10;
  return Math.min(100, score);
}
