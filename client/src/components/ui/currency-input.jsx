import { forwardRef } from "react";
import { NumericFormat } from "react-number-format";
import { cn } from "../../lib/utils";
import { inputBaseClasses } from "../../ui/FormField";

const CurrencyInput = forwardRef(
  ({ value, onValueChange, placeholder = "₺0.00", className, disabled, id, ...props }, ref) => {
    const normalizedValue =
      value === undefined || value === null || value === "" || Number.isNaN(value) ? "" : value;

    return (
      <NumericFormat
        getInputRef={ref}
        id={id}
        type="text"
        inputMode="decimal"
        prefix="₺"
        thousandSeparator=","
        decimalScale={2}
        fixedDecimalScale
        allowNegative={false}
        value={normalizedValue}
        placeholder={placeholder}
        disabled={disabled}
        onValueChange={(values) => {
          if (onValueChange) {
            onValueChange(values.floatValue ?? "");
          }
        }}
        className={cn(inputBaseClasses, className)}
        {...props}
      />
    );
  },
);
CurrencyInput.displayName = "CurrencyInput";

export { CurrencyInput };
