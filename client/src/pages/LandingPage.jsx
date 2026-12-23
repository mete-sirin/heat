import { Link } from "react-router";
import { useAuth } from "../hooks/useAuth";
import Button from "../ui/Button";
import EntryList from "../ui/EntryList";
import { CategoryBadge } from "../ui/CategoryIcon";
import Footer from "../ui/Footer";
import Logo from "../ui/Logo";
import Money from "../ui/Money";
import ThemeToggleButton from "../ui/ThemeToggleButton";

const FEATURES = [
  {
    title: "One monthly budget",
    text: "Every spending updates what you have left, right away.",
  },
  {
    title: "Find any spending",
    text: "Filter by category, payment method, amount or date.",
  },
  {
    title: "No surprise renewals",
    text: "See when each subscription bills next.",
  },
];

const EXAMPLE_ROWS = [
  { category: "Groceries", title: "Weekly shop", meta: "Today", amount: "₺1,284.50" },
  { category: "Streaming", title: "Netflix", meta: "Renews in 6 days", amount: "₺229.99" },
  { category: "Transport", title: "Metro card", meta: "Yesterday", amount: "₺400.00" },
];

function ExamplePreview() {
  return (
    <figure aria-label="Example of a month in HEAT" className="flex flex-col gap-6">
      <div className="rounded-4xl bg-surface-alt p-6 sm:p-8">
        <p className="text-base text-fg-secondary">Spent this month</p>
        <p className="mt-1 text-5xl font-medium tracking-tight text-fg">
          <Money value={12480.5} />
        </p>
        <div className="mt-6 h-3 overflow-hidden rounded-full bg-surface">
          <div className="h-full w-[62%] rounded-full bg-accent" />
        </div>
        <p className="mt-3 text-base font-medium text-fg">₺7,519.50 left</p>
        <EntryList className="mt-6">
          {EXAMPLE_ROWS.map((row) => (
            <li key={row.title} className="flex items-center gap-3.5 px-4 py-3">
              <CategoryBadge category={row.category} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-medium text-fg">{row.title}</span>
                <span className="num-meta block">{row.meta}</span>
              </span>
              <span className="num-supporting">{row.amount}</span>
            </li>
          ))}
        </EntryList>
      </div>
    </figure>
  );
}

function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="flex min-h-dvh w-full flex-col bg-app text-fg">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-[calc(1rem+env(safe-area-inset-top))] lg:px-10 lg:pt-6">
        <Logo />
        <ThemeToggleButton />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-12 px-5 pb-6 pt-12 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-20 lg:px-10 lg:py-12">
        <div>
          <h1 className="text-5xl font-medium leading-[1.05] tracking-[-0.035em] text-fg lg:text-7xl">
            Know what you have left this month.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-fg-secondary">
            HEAT keeps your spendings and subscriptions next to one monthly budget, in Turkish Lira.
          </p>

          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            {isAuthenticated ? (
              <Link to="/home" className="rounded-full">
                <Button size="lg" tabIndex={-1} className="w-full sm:w-auto">
                  Continue as {user?.fullName || user?.email}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/signup" className="rounded-full">
                  <Button size="lg" tabIndex={-1} className="w-full sm:w-auto sm:px-8">
                    Create account
                  </Button>
                </Link>
                <Link to="/login" className="rounded-full">
                  <Button
                    size="lg"
                    variant="secondary"
                    tabIndex={-1}
                    className="w-full sm:w-auto sm:px-8"
                  >
                    Log in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        <ExamplePreview />

        <ul className="grid gap-6 border-t border-border pt-8 sm:grid-cols-3 lg:col-span-2">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <h2 className="text-base font-medium text-fg">{feature.title}</h2>
              <p className="mt-1 text-base leading-relaxed text-fg-secondary">{feature.text}</p>
            </li>
          ))}
        </ul>
      </main>

      <Footer />
    </div>
  );
}

export default LandingPage;
