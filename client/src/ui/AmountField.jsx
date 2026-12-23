import { CurrencyInput } from "../components/ui/currency-input";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "../components/ui/form";

/** The large centred amount at the top of the add and edit sheets. */
export default function AmountField({ control, label }) {
  return (
    <FormField
      control={control}
      name="amount"
      render={({ field }) => (
        <FormItem className="items-center gap-1">
          <FormLabel className="text-fg-muted">{label}</FormLabel>
          <FormControl>
            <CurrencyInput
              value={field.value}
              onValueChange={field.onChange}
              autoComplete="off"
              className="h-16 border-transparent bg-transparent px-2 text-center text-5xl font-medium tracking-tight aria-invalid:border-transparent"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
