import type { Category } from "../api/types";

const STYLES: Record<Category, string> = {
  concert: "bg-marigold-pale text-marigold-deep",
  conference: "bg-paper-deep text-ink-soft",
  sports: "bg-teal-pale text-teal",
  theatre: "bg-rose-pale text-rose",
  comedy: "bg-marigold-pale text-ink",
  workshop: "bg-teal-pale text-ink",
  other: "bg-paper-deep text-ink-mute",
};

export function CategoryTag({ category }: { category: Category }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STYLES[category]}`}>
      {category}
    </span>
  );
}
