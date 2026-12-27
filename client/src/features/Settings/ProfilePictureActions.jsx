import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProfilePicture } from "../../services/authService";
import { openPicture } from "../../utils/pictureCrop";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import AdjustPictureSheet from "./AdjustPictureSheet";

/** Buttons to add, change or remove the profile picture. */
export default function ProfilePictureActions({ hasPicture }) {
  const inputRef = useRef(null);
  const [image, setImage] = useState(null);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const queryClient = useQueryClient();

  const openMutation = useMutation({
    mutationFn: openPicture,
    onSuccess: (opened) => {
      setImage(opened);
      setIsAdjusting(true);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteProfilePicture,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
  });

  // The sheet still shows the picture while it closes, so it is only released
  // when another one is picked or the user leaves the page
  useEffect(() => {
    if (!image) return undefined;
    return () => URL.revokeObjectURL(image.src);
  }, [image]);

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    // Without this, picking the same file again would not fire a change event
    event.target.value = "";
    if (!file) return;
    deleteMutation.reset();
    openMutation.mutate(file);
  };

  const error = openMutation.error || deleteMutation.error;

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Profile picture"
        className="hidden"
        onChange={handleFile}
      />
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          isLoading={openMutation.isPending}
          disabled={deleteMutation.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {hasPicture ? "Change picture" : "Add picture"}
        </Button>
        {hasPicture && (
          <Button
            size="sm"
            variant="ghost"
            isLoading={deleteMutation.isPending}
            disabled={openMutation.isPending}
            onClick={() => {
              openMutation.reset();
              deleteMutation.mutate();
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && <Alert>{error.message}</Alert>}
      {image && (
        <AdjustPictureSheet
          key={image.src}
          image={image}
          isOpen={isAdjusting}
          onClose={() => setIsAdjusting(false)}
        />
      )}
    </div>
  );
}
