import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteCharge } from "../../services/chargesService";
import { formatLongDate } from "../../utils/formatters";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../../components/ui/drawer";
import Alert from "../../ui/Alert";
import DeleteAction from "../../ui/DeleteAction";
import Money from "../../ui/Money";

/** One saved subscription charge, with the option to delete it. */
export default function ChargeSheet({ isOpen, onClose, charge }) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: deleteCharge,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["charges"] }),
        queryClient.invalidateQueries({ queryKey: ["summary"] }),
        queryClient.invalidateQueries({ queryKey: ["breakdown"] }),
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
      ]);
      handleClose();
    },
  });

  function handleClose() {
    deleteMutation.reset();
    onClose();
  }

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="wrap-anywhere">{charge.subscription_name}</DrawerTitle>
          <DrawerDescription>Billed on {formatLongDate(charge.billing_date)}</DrawerDescription>
        </DrawerHeader>

        {deleteMutation.error && (
          <Alert className="mb-4">{deleteMutation.error.message}</Alert>
        )}

        <div className="flex flex-col gap-6">
          <p className="num-hero text-center">
            <Money value={charge.amount} />
          </p>
          <p className="text-center text-sm text-fg-secondary">
            {charge.subscription_id
              ? "Deleting this charge takes it out of your totals. The subscription stays and is billed again as usual."
              : "This subscription was deleted. Deleting the charge takes it out of your totals too."}
          </p>
          <DeleteAction
            key={charge.id}
            label="Delete charge"
            question="Delete this charge for good?"
            isDeleting={deleteMutation.isPending}
            onDelete={() => deleteMutation.mutate(charge.id)}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
