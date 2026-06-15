export const CATEGORIES = [
  { value: "side-project", label: "Side Project", emoji: "💻" },
  { value: "art", label: "Art / Creative", emoji: "🎨" },
  { value: "music", label: "Music", emoji: "🎧" },
  { value: "writing", label: "Writing", emoji: "✍️" },
  { value: "study", label: "Study / Homework", emoji: "📚" },
  { value: "hustle", label: "Side Hustle", emoji: "💸" },
  { value: "fitness", label: "Fitness", emoji: "🏋️" },
  { value: "other", label: "Other", emoji: "✦" },
] as const;

export const categoryLabel = (v: string) => CATEGORIES.find(c => c.value === v)?.label ?? v;
export const categoryEmoji = (v: string) => CATEGORIES.find(c => c.value === v)?.emoji ?? "✦";

export const formatDuration = (m: number) => {
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};
