import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "../components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { CurrencyInput } from "../components/ui/currency-input";
import Button from "./Button";
import FormField from "./FormField";
import Icon from "./Icon";

export function FilterButton({ count, onClick }) {
  return (
    <Button size="sm" variant="secondary" onClick={onClick} className="min-h-11">
      <Icon name="filter" className="h-5 w-5" />
      Filter
      {count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-fg">
          {count}
          <span className="sr-only"> active</span>
        </span>
      )}
    </Button>
  );
}

export function FilterSelect({ id, label, value, options, onChange }) {
  return (
    <FormField label={label} htmlFor={id}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

export function FilterAmount({ id, label, value, placeholder, onChange }) {
  return (
    <FormField label={label} htmlFor={id}>
      <CurrencyInput id={id} value={value} placeholder={placeholder} onValueChange={onChange} />
    </FormField>
  );
}

/** Filters apply as they change; the button only closes the sheet. */
export default function FilterSheet({ isOpen, onClose, onReset, resultLabel, children }) {
  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filter and sort</DrawerTitle>
          <DrawerDescription className="sr-only">
            Narrow down and order the list. Changes apply right away.
          </DrawerDescription>
        </DrawerHeader>
        <div className="grid grid-cols-2 gap-x-3 gap-y-5">{children}</div>
        <div className="mt-7 grid grid-cols-[auto_1fr] gap-2">
          <Button size="lg" variant="secondary" onClick={onReset}>
            Reset
          </Button>
          <Button size="lg" onClick={onClose}>
            {resultLabel}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
