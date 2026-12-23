import { useOutletContext } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getSubscriptions } from "../services/subscriptionsService";
import { RENT_CATEGORY } from "../schemas/subscriptionSchemas";
import { formatCycle, formatDaysUntil, formatShortDate } from "../utils/formatters";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import EntryList from "../ui/EntryList";
import EntryRow from "../ui/EntryRow";
import Money from "../ui/Money";
import PageHeader from "../ui/PageHeader";
import PageLoader from "../ui/PageLoader";

const RENT_FILTERS = { subscription_category: RENT_CATEGORY, limit: 100 };

export default function RentPage() {
  const { openSubscription, openNewRent } = useOutletContext();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["subscriptions", RENT_FILTERS],
    queryFn: () => getSubscriptions(RENT_FILTERS),
  });

  const rents = [...(data?.data?.subscriptions || [])].sort((a, b) =>
    a.next_billing_date.localeCompare(b.next_billing_date),
  );
  const next = rents[0];

  let content;
  if (isLoading) {
    content = <PageLoader label="Loading rent" />;
  } else if (isError) {
    content = <Alert>{error?.message || "Failed to load rent."}</Alert>;
  } else if (!next) {
    content = (
      <EmptyState title="No rent yet" hint="Add it to see when it is due and count it in your budget.">
        <Button size="sm" variant="secondary" onClick={openNewRent}>
          Add rent
        </Button>
      </EmptyState>
    );
  } else {
    content = (
      <div className="flex flex-col gap-8">
        <section>
          <p className="text-base text-fg-secondary">
            {rents.length > 1 ? `Next up: ${next.subscription_name}` : "Next payment"}
          </p>
          <p className="num-hero mt-1">
            <Money value={next.amount} />
          </p>
          <p className="mt-3 text-base text-fg-secondary">
            Due {formatDaysUntil(next.next_billing_date)}, {formatShortDate(next.next_billing_date)}
          </p>
        </section>

        <EntryList>
          {rents.map((rent) => (
            <EntryRow
              key={rent.id}
              category={rent.subscription_category}
              title={rent.subscription_name}
              meta={`Next ${formatShortDate(rent.next_billing_date)} · ${formatCycle(rent.length)}`}
              amount={rent.amount}
              onClick={() => openSubscription(rent)}
            />
          ))}
        </EntryList>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:max-w-3xl">
      <PageHeader title="Rent" />
      {content}
    </div>
  );
}
