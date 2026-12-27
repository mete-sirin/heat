import { useRef } from "react";
import { adjustCrop, getCropSide, MAX_ZOOM } from "../../utils/pictureCrop";
import { Slider } from "../../components/ui/slider";

const ARROW_STEP = 10;
const ARROWS = {
  ArrowLeft: { dx: -ARROW_STEP },
  ArrowRight: { dx: ARROW_STEP },
  ArrowUp: { dy: -ARROW_STEP },
  ArrowDown: { dy: ARROW_STEP },
};

function getCentre(points) {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  };
}

function getDistance([a, b]) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Lets the user move and zoom a picture behind a round window. */
export default function PictureCropper({ image, crop, onChange, disabled }) {
  // Where each finger (or the mouse) was last seen
  const pointers = useRef(new Map());

  const handlePointerDown = (event) => {
    if (disabled || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (pointers.current.size === 2) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  const handlePointerMove = (event) => {
    if (disabled || !pointers.current.has(event.pointerId)) return;
    const frame = event.currentTarget.getBoundingClientRect();
    const before = [...pointers.current.values()];
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = [...pointers.current.values()];

    const oldCentre = getCentre(before);
    const newCentre = getCentre(after);
    const pinch = before.length === 2 ? getDistance(after) / Math.max(getDistance(before), 1) : 1;

    onChange((current) =>
      adjustCrop(image, current, {
        frameSize: frame.width,
        zoom: current.zoom * pinch,
        dx: newCentre.x - oldCentre.x,
        dy: newCentre.y - oldCentre.y,
        focusX: oldCentre.x - (frame.left + frame.width / 2),
        focusY: oldCentre.y - (frame.top + frame.height / 2),
      }),
    );
  };

  const handlePointerEnd = (event) => {
    pointers.current.delete(event.pointerId);
  };

  const handleKeyDown = (event) => {
    const move = ARROWS[event.key];
    if (disabled || !move) return;
    event.preventDefault();
    const frameSize = event.currentTarget.clientWidth;
    onChange((current) => adjustCrop(image, current, { frameSize, ...move }));
  };

  const side = getCropSide(image, crop.zoom);
  const left = ((side / 2 - crop.x) / image.naturalWidth) * 100;
  const top = ((side / 2 - crop.y) / image.naturalHeight) * 100;

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        tabIndex={0}
        aria-label="Picture position. Drag it, or use the arrow keys."
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className="relative mx-auto aspect-square w-full max-w-80 cursor-grab touch-none select-none overflow-hidden rounded-3xl bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-soft active:cursor-grabbing"
      >
        <img
          src={image.src}
          alt=""
          draggable={false}
          className="absolute left-0 top-0 max-w-none will-change-transform"
          style={{
            width: `${(image.naturalWidth / side) * 100}%`,
            height: `${(image.naturalHeight / side) * 100}%`,
            transform: `translate(${left}%, ${top}%)`,
          }}
        />
        {/* The shadow darkens everything outside the circle */}
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgb(0_0_0/0.5)]" />
      </div>
      <Slider
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={[crop.zoom]}
        disabled={disabled}
        onValueChange={([zoom]) =>
          onChange((current) => adjustCrop(image, current, { frameSize: 1, zoom }))
        }
        aria-label="Zoom"
        className="mx-auto max-w-80"
      />
    </div>
  );
}
