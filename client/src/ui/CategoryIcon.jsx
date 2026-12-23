import Icon from "./Icon";

// Google's four colours, shared out so that neighbours in the category pickers always differ.
// The icon shape tells categories apart; the colour only helps the eye.
const CATEGORIES = {
  food: { icon: "food", tone: "red" },
  groceries: { icon: "basket", tone: "green" },
  restaurants: { icon: "dining", tone: "yellow" },
  transport: { icon: "bus", tone: "blue" },
  "rent & bills": { icon: "home", tone: "green" },
  shopping: { icon: "bag", tone: "yellow" },
  health: { icon: "heart", tone: "red" },
  entertainment: { icon: "ticket", tone: "blue" },
  streaming: { icon: "play", tone: "red" },
  software: { icon: "code", tone: "green" },
  music: { icon: "music", tone: "yellow" },
  "cloud storage": { icon: "cloud", tone: "blue" },
  fitness: { icon: "dumbbell", tone: "red" },
  utilities: { icon: "bolt", tone: "yellow" },
  generic: { icon: "tag", tone: "green" },
  rent: { icon: "key", tone: "blue" },
};

const TONES = {
  blue: { text: "text-cat-blue", background: "bg-cat-blue-bg" },
  red: { text: "text-cat-red", background: "bg-cat-red-bg" },
  yellow: { text: "text-cat-yellow", background: "bg-cat-yellow-bg" },
  green: { text: "text-cat-green", background: "bg-cat-green-bg" },
};

function getCategory(category) {
  const key = String(category || "")
    .trim()
    .toLowerCase();
  return CATEGORIES[key] ?? CATEGORIES.generic;
}

export default function CategoryIcon({ category, className = "" }) {
  const { icon, tone } = getCategory(category);
  return <Icon name={icon} className={`${TONES[tone].text} ${className}`} />;
}

/** The icon on a tinted circle, for lists. */
export function CategoryBadge({ category }) {
  const { tone } = getCategory(category);
  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${TONES[tone].background}`}
    >
      <CategoryIcon category={category} className="h-5 w-5" />
    </span>
  );
}
