import { forwardRef } from "react";
import { cn } from "../../lib/utils";
import { inputBaseClasses } from "../../ui/FormField";

const Input = forwardRef(({ className, type = "text", ...props }, ref) => {
  return (
    <input
      type={type}
      ref={ref}
      className={cn(inputBaseClasses, className)}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
