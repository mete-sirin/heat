import { Link, NavLink } from "react-router";
import Avatar from "./Avatar";
import Button from "./Button";
import Icon from "./Icon";
import Logo from "./Logo";
import { NAV_ITEMS } from "./navItems";

/** Desktop navigation. */
export default function Sidebar({ user, addLabel, onAdd }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col border-r border-border px-4 py-6 lg:flex">
      <Link to="/home" aria-label="HEAT home" className="self-start rounded-xl px-2">
        <Logo />
      </Link>

      <Button onClick={onAdd} className="mt-8 w-full">
        <Icon name="plus" className="h-5 w-5" strokeWidth={2} />
        {addLabel}
      </Button>

      <nav aria-label="Primary" className="mt-6 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex h-12 items-center gap-3.5 rounded-full px-4 text-base font-medium transition-colors ${
                isActive
                  ? "bg-accent-soft text-fg"
                  : "text-fg-secondary hover:bg-surface-alt hover:text-fg"
              }`
            }
          >
            <Icon name={item.icon} className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <NavLink
        to="/settings"
        className={({ isActive }) =>
          `mt-auto flex items-center gap-3 rounded-3xl p-2.5 transition-colors ${
            isActive ? "bg-surface-alt" : "hover:bg-surface-alt"
          }`
        }
      >
        <Avatar user={user} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg">
            {user?.fullName || user?.email}
          </span>
          <span className="block text-sm text-fg-muted">Settings</span>
        </span>
      </NavLink>
    </aside>
  );
}
