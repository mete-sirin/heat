import { Link } from "react-router";
import Footer from "./Footer";
import Logo from "./Logo";
import ThemeToggleButton from "./ThemeToggleButton";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-app text-fg">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pb-2 pt-[calc(1rem+env(safe-area-inset-top))] lg:px-10">
        <Link to="/" aria-label="HEAT home" className="rounded-xl">
          <Logo />
        </Link>
        <ThemeToggleButton />
      </header>

      {/* Bare on phones, a card once there is room around it */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-8 sm:max-w-lg sm:justify-center sm:py-10">
        <div className="sm:rounded-4xl sm:border sm:border-border sm:bg-surface sm:p-10">
          {title && <h1 className="text-3xl font-medium tracking-tight text-fg">{title}</h1>}
          {subtitle && (
            <p className="mt-2 text-base leading-relaxed text-fg-secondary">{subtitle}</p>
          )}
          <div className="mt-7">{children}</div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
