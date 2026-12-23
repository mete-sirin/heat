import { forwardRef } from "react";
import { Drawer as DrawerPrimitive } from "vaul";
import { cn } from "../../lib/utils";
import Icon from "../../ui/Icon";

function Drawer({ shouldScaleBackground = false, ...props }) {
  // handleOnly: dragging inside the form would fight with inputs, chips and scrolling
  return (
    <DrawerPrimitive.Root shouldScaleBackground={shouldScaleBackground} handleOnly {...props} />
  );
}
Drawer.displayName = "Drawer";

function DrawerTrigger(props) {
  return <DrawerPrimitive.Trigger {...props} />;
}

function DrawerPortal(props) {
  return <DrawerPrimitive.Portal {...props} />;
}

function DrawerClose(props) {
  return <DrawerPrimitive.Close {...props} />;
}

const DrawerOverlay = forwardRef(({ className, ...props }, ref) => (
  <DrawerPrimitive.Overlay
    ref={ref}
    className={cn("fixed inset-0 z-50 bg-black/40", className)}
    {...props}
  />
));
DrawerOverlay.displayName = DrawerPrimitive.Overlay.displayName;

const DrawerContent = forwardRef(({ className, children, ...props }, ref) => (
  <DrawerPortal>
    <DrawerOverlay />
    <DrawerPrimitive.Content
      ref={ref}
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col rounded-t-4xl bg-app text-fg focus:outline-none md:inset-0 md:m-auto md:h-fit md:max-w-lg md:rounded-4xl",
        className,
      )}
      {...props}
    >
      {/* Drag Handle for swipe-down-to-dismiss */}
      <DrawerPrimitive.Handle className="mt-3! mb-1! h-1.5! w-11! shrink-0 bg-border-strong! opacity-100! md:hidden!" />
      <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 md:p-8">
        {children}
      </div>
    </DrawerPrimitive.Content>
  </DrawerPortal>
));
DrawerContent.displayName = "DrawerContent";

function DrawerHeader({ className, children, ...props }) {
  return (
    <div
      className={cn("mb-5 flex items-start justify-between gap-4 text-left", className)}
      {...props}
    >
      <div className="min-w-0">{children}</div>
      <DrawerPrimitive.Close
        aria-label="Close"
        className="-mr-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-alt text-fg-secondary transition-colors hover:text-fg"
      >
        <Icon name="close" className="h-5 w-5" />
      </DrawerPrimitive.Close>
    </div>
  );
}
DrawerHeader.displayName = "DrawerHeader";

const DrawerTitle = forwardRef(({ className, ...props }, ref) => (
  <DrawerPrimitive.Title
    ref={ref}
    className={cn("text-2xl font-medium tracking-tight text-fg", className)}
    {...props}
  />
));
DrawerTitle.displayName = DrawerPrimitive.Title.displayName;

const DrawerDescription = forwardRef(({ className, ...props }, ref) => (
  <DrawerPrimitive.Description
    ref={ref}
    className={cn("mt-1 text-sm text-fg-muted", className)}
    {...props}
  />
));
DrawerDescription.displayName = DrawerPrimitive.Description.displayName;

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
};
