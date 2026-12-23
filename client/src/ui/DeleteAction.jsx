import { useState } from "react";
import Button from "./Button";

// The question can open below the edge of a long sheet, so bring it into view.
function scrollIntoView(node) {
  node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

/** Delete button that asks once more in place before it runs. */
export default function DeleteAction({ label, question, onDelete, isDeleting }) {
  const [isConfirming, setIsConfirming] = useState(false);

  if (!isConfirming) {
    return (
      <Button
        variant="ghost"
        className="w-full text-error hover:bg-error-bg hover:text-error"
        onClick={() => setIsConfirming(true)}
      >
        {label}
      </Button>
    );
  }

  return (
    <div
      ref={scrollIntoView}
      className="flex scroll-mb-5 flex-col gap-3 rounded-3xl bg-error-bg p-4"
    >
      <p className="text-center text-sm font-medium text-error">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="bg-surface"
          disabled={isDeleting}
          onClick={() => setIsConfirming(false)}
        >
          Keep it
        </Button>
        <Button
          className="bg-error text-surface hover:bg-error hover:opacity-90"
          isLoading={isDeleting}
          onClick={onDelete}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}
