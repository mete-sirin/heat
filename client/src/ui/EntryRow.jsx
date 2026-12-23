import { CategoryBadge } from "./CategoryIcon";
import { formatMoney } from "../utils/formatters";

/** One spending or subscription. The whole row opens its edit sheet. */
export default function EntryRow({ category, title, meta, amount, onClick }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[4.5rem] w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-surface-alt/60 active:bg-surface-alt focus-visible:-outline-offset-2 sm:px-5"
      >
        <CategoryBadge category={category} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium text-fg">{title}</span>
          <span className="num-meta block truncate">{meta}</span>
        </span>
        <span className="num-supporting shrink-0">{formatMoney(amount)}</span>
      </button>
    </li>
  );
}
