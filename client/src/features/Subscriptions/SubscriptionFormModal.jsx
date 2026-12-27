import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  RENT_CATEGORY,
  SUBSCRIPTION_CATEGORIES,
  createSubscriptionFormSchema,
  editSubscriptionFormSchema,
} from "../../schemas/subscriptionSchemas";
import {
  createSubscription,
  deleteSubscription,
  updateSubscription,
} from "../../services/subscriptionsService";
import { capitalize, getTodayIsoDate } from "../../utils/formatters";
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
  FormDescription,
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

const CATEGORY_OPTIONS = [...SUBSCRIPTION_CATEGORIES, RENT_CATEGORY].map((category) => ({
  value: category,
  label: category,
  icon: <CategoryIcon category={category} className="h-6 w-6" />,
}));

const DEFAULT_CYCLE = 30;
const CYCLE_PRESETS = [7, DEFAULT_CYCLE, 365];

const SUBSCRIPTION_TEXT = {
  noun: "subscription",
  amount: "Amount per cycle",
  name: "Service name",
  namePlaceholder: "Spotify, Netflix, iCloud",
  startDate: "First billing date",
  startDateHint: "Renewals are counted from this date.",
};

const RENT_TEXT = {
  noun: "rent",
  amount: "Monthly rent",
  name: "Name",
  namePlaceholder: "Flat, office, parking",
  startDate: "First payment date",
  startDateHint: "Due on this day every month, or on the last day of shorter months.",
};

export default function SubscriptionFormModal({
  isOpen,
  onClose,
  editingSubscription = null,
  isNewRent = false,
}) {
  const isEditing = Boolean(editingSubscription);
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(isEditing ? editSubscriptionFormSchema : createSubscriptionFormSchema),
    defaultValues: {
      subscriptionName: "",
      amount: "",
      length: 30,
      startDate: getTodayIsoDate(),
      subscriptionCategory: "Streaming",
    },
  });

  const category = useWatch({ control: form.control, name: "subscriptionCategory" });
  const isRentForm = category === RENT_CATEGORY;
  const text = isRentForm ? RENT_TEXT : SUBSCRIPTION_TEXT;

  useEffect(() => {
    if (!isOpen) return;
    if (editingSubscription) {
      const rawStart =
        editingSubscription.start_date ?? editingSubscription.startDate ?? getTodayIsoDate();
      const normalizedStart =
        String(rawStart)
          .trim()
          .match(/^(\d{4}-\d{2}-\d{2})/)?.[1] || getTodayIsoDate();

      const rawCategory =
        editingSubscription.subscription_category ??
        editingSubscription.subscriptionCategory ??
        "Streaming";

      form.reset({
        subscriptionName:
          editingSubscription.subscription_name ?? editingSubscription.subscriptionName ?? "",
        amount: Number(editingSubscription.amount ?? ""),
        length: Number(editingSubscription.length ?? 30),
        startDate: normalizedStart,
        subscriptionCategory: capitalize(rawCategory, "Streaming"),
      });
    } else {
      form.reset({
        subscriptionName: isNewRent ? "Rent" : "",
        amount: "",
        length: 30,
        startDate: getTodayIsoDate(),
        subscriptionCategory: isNewRent ? RENT_CATEGORY : "Streaming",
      });
    }
  }, [isOpen, editingSubscription, isNewRent, form]);

  const refreshSubscriptions = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] }),
      queryClient.invalidateQueries({ queryKey: ["summary"] }),
      queryClient.invalidateQueries({ queryKey: ["breakdown"] }),
      queryClient.invalidateQueries({ queryKey: ["charges"] }),
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
    ]);

  const mutation = useMutation({
    mutationFn: (values) => {
      if (isEditing) {
        return updateSubscription({
          id: editingSubscription.id,
          payload: {
            subscriptionName: values.subscriptionName,
            subscriptionCategory: values.subscriptionCategory,
            length: Number(values.length),
            startDate: values.startDate,
            amount: Number(values.amount),
          },
        });
      }
      return createSubscription({
        subscriptionName: values.subscriptionName,
        subscriptionCategory: values.subscriptionCategory,
        amount: Number(values.amount),
        length: Number(values.length),
        startDate: values.startDate,
      });
    },
    onSuccess: async () => {
      await refreshSubscriptions();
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
    mutationFn: deleteSubscription,
    onSuccess: async () => {
      await refreshSubscriptions();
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
          <DrawerTitle>{`${isEditing ? "Edit" : "Add"} ${text.noun}`}</DrawerTitle>
          <DrawerDescription className="sr-only">
            Amount, name, category, cycle in days and first payment date.
          </DrawerDescription>
        </DrawerHeader>

        {error && <Alert className="mb-4">{error.message}</Alert>}

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            noValidate
            className="flex flex-col gap-5"
          >
            <AmountField control={form.control} label={text.amount} />

            <FormField
              control={form.control}
              name="subscriptionName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{text.name}</FormLabel>
                  <FormControl>
                    <Input placeholder={text.namePlaceholder} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isNewRent && (
              <FormField
                control={form.control}
                name="subscriptionCategory"
                render={({ field }) => (
                  <FormItem>
                    <span className="text-sm font-medium text-fg">Category</span>
                    <ChipGroup
                      label="Category"
                      options={CATEGORY_OPTIONS}
                      value={field.value}
                      onChange={(value) => {
                        field.onChange(value);
                        // Rent hides the cycle field, so an empty one must not block saving
                        if (value === RENT_CATEGORY) form.setValue("length", DEFAULT_CYCLE);
                      }}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {!isRentForm && (
              <FormField
                control={form.control}
                name="length"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Renews every</FormLabel>
                    <div className="flex items-center gap-2">
                      <div className="relative min-w-0 flex-1">
                        <FormControl>
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="30"
                            className="pr-14"
                            value={field.value ?? ""}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/[^0-9]/g, "");
                              field.onChange(digits === "" ? "" : Number(digits));
                            }}
                          />
                        </FormControl>
                        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-fg-muted">
                          days
                        </span>
                      </div>
                      {CYCLE_PRESETS.map((days) => (
                        <button
                          key={days}
                          type="button"
                          aria-label={`${days} days`}
                          aria-pressed={field.value === days}
                          onClick={() => form.setValue("length", days, { shouldValidate: true })}
                          className="h-13 min-w-14 rounded-2xl border border-border-strong bg-surface px-3 text-sm font-medium text-fg-secondary transition-colors hover:text-fg aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-fg"
                        >
                          {days}
                        </button>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{text.startDate}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormDescription>{text.startDateHint}</FormDescription>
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
                {isEditing ? "Save changes" : `Add ${text.noun}`}
              </Button>
              {isEditing && (
                <DeleteAction
                  key={editingSubscription.id}
                  label={`Delete ${text.noun}`}
                  question={`Delete this ${text.noun}? Past charges stay. You can delete them on Breakdown.`}
                  isDeleting={deleteMutation.isPending}
                  onDelete={() => deleteMutation.mutate(editingSubscription.id)}
                />
              )}
            </div>
          </form>
        </Form>
      </DrawerContent>
    </Drawer>
  );
}
