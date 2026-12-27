import { GLYPHS } from "./categoryGlyphs";

// Google's four colours, shared out so that neighbours in the category pickers always differ.
// The icon shape tells categories apart; the colour only helps the eye.
const CATEGORIES = {
  food: { glyph: "burger", tone: "red" },
  groceries: { glyph: "basket", tone: "green" },
  restaurants: { glyph: "cloche", tone: "yellow" },
  transport: { glyph: "bus", tone: "blue" },
  "rent & bills": { glyph: "home", tone: "green" },
  shopping: { glyph: "bag", tone: "yellow" },
  health: { glyph: "heart", tone: "red" },
  entertainment: { glyph: "ticket", tone: "blue" },
  streaming: { glyph: "play", tone: "red" },
  software: { glyph: "code", tone: "green" },
  music: { glyph: "music", tone: "yellow" },
  "cloud storage": { glyph: "cloud", tone: "blue" },
  fitness: { glyph: "dumbbell", tone: "red" },
  utilities: { glyph: "bolt", tone: "yellow" },
  generic: { glyph: "tag", tone: "green" },
  rent: { glyph: "key", tone: "blue" },
};

const TONES = {
  blue: "text-cat-blue",
  red: "text-cat-red",
  yellow: "text-cat-yellow",
  green: "text-cat-green",
};

function getCategory(category) {
  const key = String(category || "")
    .trim()
    .toLowerCase();
  return CATEGORIES[key] ?? CATEGORIES.generic;
}

/** A solid glyph on a thinly outlined circle. */
export default function CategoryIcon({ category, className = "h-11 w-11" }) {
  const { glyph, tone } = getCategory(category);
  const { shape, line, detail, tilt, exact } = GLYPHS[glyph];

  return (
    <span
      className={`shrink-0 rounded-full border-[0.5px] border-cat-ring bg-cat-circle ${TONES[tone]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 150 150"
        className="block h-full w-full"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g transform={tilt ? `rotate(${tilt} 75 75)` : undefined}>
          {line && <path d={line} stroke="currentColor" strokeWidth={11} />}
          {shape && (
            <path
              d={shape}
              fill="currentColor"
              fillRule="evenodd"
              stroke="currentColor"
              strokeWidth={exact ? 0 : 7}
            />
          )}
          {detail && <path d={detail} className="stroke-cat-circle" strokeWidth={6.5} />}
        </g>
      </svg>
    </span>
  );
}
