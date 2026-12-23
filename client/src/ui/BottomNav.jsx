import { NavLink } from "react-router";
import Icon from "./Icon";
import { NAV_ITEMS } from "./navItems";

function NavItem({ item }) {
  return (
    <NavLink
      to={item.to}
      className={({ isActive }) =>
        `group flex select-none flex-col items-center gap-1 rounded-2xl py-1.5 text-[0.6875rem] font-medium transition-colors focus-visible:-outline-offset-2 ${
          isActive ? "text-fg" : "text-fg-muted"
        }`
      }
    >
      <span className="flex h-8 w-14 items-center justify-center rounded-full transition-colors group-aria-[current=page]:bg-accent-soft">
        <Icon name={item.icon} />
      </span>
      {item.label}
    </NavLink>
  );
}

/** Phone and tablet navigation, with the add button floating above it under the thumb. */
export default function BottomNav({ addLabel, onAdd }) {
  return (
    <>
      <button
        type="button"
        onClick={onAdd}
        aria-label={addLabel}
        className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-fg shadow-lg shadow-black/15 transition-transform active:scale-95 lg:hidden"
      >
        <Icon name="plus" strokeWidth={2} />
      </button>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-app/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1.5 py-1.5">
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} item={item} />
          ))}
        </div>
      </nav>
    </>
  );
}
