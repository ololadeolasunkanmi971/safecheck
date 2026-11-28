import type { Flag, IngredientItem } from "@/lib/types";

const BADGE_STYLE: Record<Flag, string> = {
  ok: "bg-[#DDF3E5] text-[#1B8A4B]",
  warn: "bg-[#FBEBC8] text-[#B7791F]",
  bad: "bg-[#F9DAD7] text-[#C2372F] font-semibold",
};

export default function IngredientRow({ item }: { item: IngredientItem }) {
  return (
    <div className="flex items-center justify-between py-2.5 px-3 bg-white rounded-xl border border-gray-200">
      <span className="text-sm font-medium text-gray-900">{item.name}</span>
      <span className={`text-xs px-2.5 py-1 rounded-full ${BADGE_STYLE[item.flag]}`}>
        {item.note}
      </span>
    </div>
  );
}
