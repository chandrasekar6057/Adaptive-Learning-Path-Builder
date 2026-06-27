import type { Component, NodeType } from "@/types/builder";

export type Category = "math" | "reading" | "writing" | "science" | "review" | "general";

const KEYWORDS: Array<[Category, RegExp]> = [
  ["math", /\b(math|algebra|geometry|calc|arithmetic|numer)\b/i],
  ["reading", /\b(read|r&c|reading|comp|literacy|vocab)\b/i],
  ["writing", /\b(writ|essay|grammar|language)\b/i],
  ["science", /\b(scien|physic|chem|bio)\b/i],
  ["review", /\b(review|complet|final|recap|summary)\b/i],
];

export function getCategory(c: Pick<Component, "title" | "shortDescription" | "id">): Category {
  const hay = `${c.title} ${c.shortDescription} ${c.id}`;
  for (const [cat, re] of KEYWORDS) if (re.test(hay)) return cat;
  return "general";
}

/** Tailwind classes per (nodeType + category). Keeps `start`/`end` constant. */
export function nodeStyle(nodeType: NodeType, category: Category) {
  if (nodeType === "start") {
    return { wrap: "bg-gradient-to-br from-emerald-50 to-emerald-100/60 border-emerald-300 text-emerald-900", icon: "bg-emerald-500", chip: "bg-emerald-100 text-emerald-700" };
  }
  if (nodeType === "end") {
    return { wrap: "bg-gradient-to-br from-slate-50 to-slate-100 border-slate-300 text-slate-900", icon: "bg-slate-800", chip: "bg-slate-200 text-slate-700" };
  }
  // assessment = saturated, unit = soft, within the category hue
  const palette: Record<Category, { unit: string; assess: string; iconU: string; iconA: string; chip: string }> = {
    math:    { unit: "from-sky-50 to-blue-100/70 border-sky-300 text-sky-900",        assess: "from-indigo-100 to-blue-200/70 border-indigo-400 text-indigo-900",      iconU: "bg-sky-500",     iconA: "bg-indigo-600",   chip: "bg-sky-100 text-sky-700" },
    reading: { unit: "from-amber-50 to-orange-100/70 border-amber-300 text-amber-900", assess: "from-orange-100 to-amber-200/70 border-orange-400 text-orange-900",   iconU: "bg-amber-500",   iconA: "bg-orange-600",   chip: "bg-amber-100 text-amber-800" },
    writing: { unit: "from-rose-50 to-pink-100/70 border-rose-300 text-rose-900",     assess: "from-pink-100 to-rose-200/70 border-pink-400 text-rose-900",            iconU: "bg-rose-500",    iconA: "bg-pink-600",     chip: "bg-rose-100 text-rose-700" },
    science: { unit: "from-teal-50 to-emerald-100/70 border-teal-300 text-teal-900",  assess: "from-emerald-100 to-teal-200/70 border-emerald-400 text-emerald-900", iconU: "bg-teal-500",    iconA: "bg-emerald-600",  chip: "bg-teal-100 text-teal-700" },
    review:  { unit: "from-violet-50 to-fuchsia-100/70 border-violet-300 text-violet-900", assess: "from-fuchsia-100 to-violet-200/70 border-fuchsia-400 text-fuchsia-900", iconU: "bg-violet-500", iconA: "bg-fuchsia-600", chip: "bg-violet-100 text-violet-700" },
    general: { unit: "from-slate-50 to-zinc-100/70 border-slate-300 text-slate-900",  assess: "from-zinc-100 to-slate-200/70 border-zinc-400 text-slate-900",         iconU: "bg-slate-500",   iconA: "bg-zinc-700",     chip: "bg-slate-100 text-slate-700" },
  };
  const p = palette[category];
  const wrap = `bg-gradient-to-br ${nodeType === "assessment" ? p.assess : p.unit}`;
  const icon = nodeType === "assessment" ? p.iconA : p.iconU;
  return { wrap, icon: `${icon} text-white`, chip: p.chip };
}

export const CATEGORY_LABEL: Record<Category, string> = {
  math: "Math", reading: "Reading", writing: "Writing", science: "Science", review: "Review", general: "General",
};
