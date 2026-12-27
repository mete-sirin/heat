import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProfilePicture, uploadProfilePicture } from "../../services/authService";
import { resizePicture } from "../../utils/resizePicture";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";

/** Buttons to add, change or remove the profile picture. */
export default function ProfilePictureActions({ hasPicture }) {
  const inputRef = useRef(null);
  const queryClient = useQueryClient();
  const refreshUser = () => queryClient.invalidateQueries({ queryKey: ["auth", "me"] });

  const uploadMutation = useMutation({
    mutationFn: async (file) => uploadProfilePicture(await resizePicture(file)),
    onSuccess: refreshUser,
  });
  const deleteMutation = useMutation({
    mutationFn: deleteProfilePicture,
    onSuccess: refreshUser,
  });

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    // Without this, picking the same file again would not fire a change event
    event.target.value = "";
    if (!file) return;
    deleteMutation.reset();
    uploadMutation.mutate(file);
  };

  const error = uploadMutation.error || deleteMutation.error;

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
          isLoading={uploadMutation.isPending}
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
            disabled={uploadMutation.isPending}
            onClick={() => {
              uploadMutation.reset();
              deleteMutation.mutate();
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && <Alert>{error.message}</Alert>}
    </div>
  );
}
