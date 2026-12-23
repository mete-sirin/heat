import { Link, useOutletContext } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { isRent } from "../schemas/subscriptionSchemas";
import { getSummary } from "../services/summaryService";
import {
  formatDayLabel,
  formatMoney,
  formatPaymentMethod,
  formatShortDate,
} from "../utils/formatters";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import EntryList from "../ui/EntryList";
import EntryRow from "../ui/EntryRow";
import Money from "../ui/Money";
import PageLoader from "../ui/PageLoader";

function SectionHeader({ title, to, linkLabel }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <h2 className="text-xl font-medium tracking-tight text-fg">{title}</h2>
      {to && (
        <Link
          to={to}
          className="-mr-3 inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-fg-secondary hover:text-fg"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function BudgetMeter({ balance, budget }) {
  const remaining = budget - balance;
  const isOver = remaining < 0;
  const percent = (balance / budget) * 100;
  const width = Math.min(Math.max(percent, 0), 100);
  const fill = isOver ? "bg-error" : percent > 80 ? "bg-warning" : "bg-accent";

  return (
    <div className="flex flex-col gap-3">
      <div
        role="meter"
        aria-label="Budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
        className="h-3 w-full overflow-hidden rounded-full bg-border"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${fill}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <p className={`text-base font-medium ${isOver ? "text-error" : "text-fg"}`}>
          {isOver ? `${formatMoney(-remaining)} over budget` : `${formatMoney(remaining)} left`}
        </p>
        <Link to="/settings" className="num-meta shrink-0 rounded-full hover:text-fg">
          of {formatMoney(budget)}
        </Link>
      </div>
    </div>
  );
}

function HomePage() {
  const { openSpending, openSubscription } = useOutletContext();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["summary"],
    queryFn: getSummary,
  });

  if (isLoading) return <PageLoader label="Loading your summary" />;
  if (isError) return <Alert>{error?.message || "Could not load monthly summary."}</Alert>;

  const summary = data?.data || {};
  const spendings = summary.spendings || [];
  const subscriptions = summary.subscriptions || [];
  const balance = Number(summary.user?.balance ?? 0);
  const budget = Number(summary.user?.budget ?? 0);
  const spendingCount = summary.spendingCount ?? spendings.length;
  const month = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(new Date());

  return (
    <div className="flex flex-col gap-9 lg:gap-12">
      <section className="flex flex-col gap-6 lg:max-w-xl">
        <div>
          <p className="text-base text-fg-secondary">Spent in {month}</p>
          <h1 className="num-hero mt-1">
            <Money value={balance} />
          </h1>
        </div>

        {budget > 0 ? (
          <BudgetMeter balance={balance} budget={budget} />
        ) : (
          <Link
            to="/settings"
            className="inline-flex min-h-12 items-center self-start rounded-full bg-surface-alt px-5 text-base font-medium text-fg hover:bg-border"
          >
            Set a monthly budget
          </Link>
        )}
      </section>

      <div className="grid gap-9 lg:grid-cols-2 lg:items-start lg:gap-8">
        <section className="flex min-w-0 flex-col gap-2">
          <SectionHeader
            title="This month"
            to={spendingCount > 0 ? "/spendings" : null}
            linkLabel={`See all ${spendingCount}`}
          />
          {spendings.length === 0 ? (
            <EmptyState title="Nothing spent yet" hint="Your spendings this month will show up here.">
              <Button size="sm" variant="secondary" onClick={() => openSpending()}>
                Add spending
              </Button>
            </EmptyState>
          ) : (
            <EntryList>
              {spendings.slice(0, 6).map((item) => (
                <EntryRow
                  key={item.id}
                  category={item.spending_category}
                  title={item.spending_name}
                  meta={`${formatDayLabel(item.created_at)} · ${formatPaymentMethod(item.payment_method)}`}
                  amount={item.amount}
                  onClick={() => openSpending(item)}
                />
              ))}
            </EntryList>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-2">
          <SectionHeader
            title={subscriptions.some(isRent) ? "Rent and subscriptions" : "Subscriptions"}
            to={subscriptions.length > 0 ? "/subscriptions" : null}
            linkLabel="See all"
          />
          {subscriptions.length === 0 ? (
            <EmptyState title="No subscriptions yet" hint="Track what renews and when.">
              <Button size="sm" variant="secondary" onClick={() => openSubscription()}>
                Add subscription
              </Button>
            </EmptyState>
          ) : (
            <EntryList>
              {subscriptions.slice(0, 5).map((sub) => (
                <EntryRow
                  key={sub.id}
                  category={sub.subscription_category}
                  title={sub.subscription_name}
                  meta={`${isRent(sub) ? "Due" : "Renews"} ${formatShortDate(sub.next_billing_date)}`}
                  amount={sub.amount}
                  onClick={() => openSubscription(sub)}
                />
              ))}
            </EntryList>
          )}
        </section>
      </div>
    </div>
  );
}

export default HomePage;
