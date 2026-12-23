import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  PAYMENT_METHODS,
  SPENDING_CATEGORIES,
  spendingFormSchema,
} from "../../schemas/spendingSchemas";
import { createSpending, deleteSpending, updateSpending } from "../../services/spendingsService";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../../components/ui/drawer";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import Alert from "../../ui/Alert";
import AmountField from "../../ui/AmountField";
import Button from "../../ui/Button";
import CategoryIcon from "../../ui/CategoryIcon";
import ChipGroup from "../../ui/ChipGroup";
import DeleteAction from "../../ui/DeleteAction";

const CATEGORY_OPTIONS = SPENDING_CATEGORIES.map((category) => ({
  value: category,
  label: category,
  icon: <CategoryIcon category={category} className="h-4 w-4" />,
}));

export default function SpendingFormModal({ isOpen, onClose, editingSpending = null }) {
  const isEditing = Boolean(editingSpending);
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(spendingFormSchema),
    defaultValues: {
      spendingName: "",
      amount: "",
      spendingCategory: "Food",
      paymentMethod: "creditCard",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editingSpending) {
      form.reset({
        spendingName: editingSpending.spending_name ?? editingSpending.spendingName ?? "",
        amount: Number(editingSpending.amount ?? ""),
        spendingCategory:
          editingSpending.spending_category ?? editingSpending.spendingCategory ?? "Generic",
        paymentMethod: editingSpending.payment_method ?? editingSpending.paymentMethod ?? "cash",
      });
    } else {
      form.reset({
        spendingName: "",
        amount: "",
        spendingCategory: "Food",
        paymentMethod: "creditCard",
      });
    }
  }, [isOpen, editingSpending, form]);

  const refreshSpendings = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["spendings"] }),
      queryClient.invalidateQueries({ queryKey: ["summary"] }),
      queryClient.invalidateQueries({ queryKey: ["breakdown"] }),
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
    ]);

  const mutation = useMutation({
    mutationFn: (values) => {
      if (isEditing) {
        const currentAmount = Number(editingSpending.amount);
        return updateSpending({
          id: editingSpending.id,
          payload: {
            spendingName: values.spendingName,
            spendingCategory: values.spendingCategory,
            paymentMethod: values.paymentMethod,
            amount: Number(values.amount),
            currentAmount,
          },
        });
      }
      return createSpending({
        spendingName: values.spendingName,
        spendingCategory: values.spendingCategory,
        paymentMethod: values.paymentMethod,
        amount: Number(values.amount),
      });
    },
    onSuccess: async () => {
      await refreshSpendings();
      handleClose();
    },
    onError: (err) => {
      if (Array.isArray(err.errors)) {
        err.errors.forEach((item) => {
          if (item.field) {
            form.setError(item.field, { message: item.message });
          }
        });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSpending,
    onSuccess: async () => {
      await refreshSpendings();
      handleClose();
    },
  });

  function handleClose() {
    mutation.reset();
    deleteMutation.reset();
    onClose();
  }

  const error = mutation.error || deleteMutation.error;

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{isEditing ? "Edit spending" : "Add spending"}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Amount, description, category and payment method.
          </DrawerDescription>
        </DrawerHeader>

        {error && <Alert className="mb-4">{error.message}</Alert>}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            noValidate
            className="flex flex-col gap-5"
          >
            <AmountField control={form.control} label="Amount" />

            <FormField
              control={form.control}
              name="spendingName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input placeholder="Groceries, coffee, taxi" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="spendingCategory"
              render={({ field }) => (
                <FormItem>
                  <span className="text-sm font-medium text-fg">Category</span>
                  <ChipGroup
                    label="Category"
                    options={CATEGORY_OPTIONS}
                    value={field.value}
                    onChange={field.onChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field }) => (
                <FormItem>
                  <span className="text-sm font-medium text-fg">Payment method</span>
                  <ChipGroup
                    label="Payment method"
                    options={PAYMENT_METHODS}
                    value={field.value}
                    onChange={field.onChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex flex-col gap-2 pt-1">
              <Button
                type="submit"
                size="lg"
                isLoading={mutation.isPending}
                disabled={deleteMutation.isPending}
                className="w-full"
              >
                {isEditing ? "Save changes" : "Add spending"}
              </Button>
              {isEditing && (
                <DeleteAction
                  key={editingSpending.id}
                  label="Delete spending"
                  question="Delete this spending for good?"
                  isDeleting={deleteMutation.isPending}
                  onDelete={() => deleteMutation.mutate(editingSpending.id)}
                />
              )}
            </div>
          </form>
        </Form>
      </DrawerContent>
    </Drawer>
  );
}
