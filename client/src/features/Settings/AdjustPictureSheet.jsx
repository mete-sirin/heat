import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadProfilePicture } from "../../services/authService";
import { cropPicture, getInitialCrop } from "../../utils/pictureCrop";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../../components/ui/drawer";
import Alert from "../../ui/Alert";
import Button from "../../ui/Button";
import PictureCropper from "./PictureCropper";

/** Lets the user choose which part of a picture to keep, then saves it. */
export default function AdjustPictureSheet({ isOpen, onClose, image }) {
  const [crop, setCrop] = useState(() => getInitialCrop(image));
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async () => uploadProfilePicture(await cropPicture(image, crop)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      onClose();
    },
  });

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !uploadMutation.isPending) onClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Adjust picture</DrawerTitle>
          <DrawerDescription>Drag to move it. Pinch or use the slider to zoom.</DrawerDescription>
        </DrawerHeader>

        {uploadMutation.error && <Alert className="mb-4">{uploadMutation.error.message}</Alert>}

        <div className="flex flex-col gap-5">
          <PictureCropper
            image={image}
            crop={crop}
            onChange={setCrop}
            disabled={uploadMutation.isPending}
          />
          <Button
            size="lg"
            className="w-full"
            isLoading={uploadMutation.isPending}
            onClick={() => uploadMutation.mutate()}
          >
            Save picture
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
