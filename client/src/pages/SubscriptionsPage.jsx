import { useState } from "react";
import { useOutletContext } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getSubscriptions } from "../services/subscriptionsService";
import { RENT_CATEGORY, SUBSCRIPTION_CATEGORIES } from "../schemas/subscriptionSchemas";
import { formatCycle, formatMoney, formatShortDate } from "../utils/formatters";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import EntryList from "../ui/EntryList";
import EntryRow from "../ui/EntryRow";
import FilterSheet, { FilterAmount, FilterButton, FilterSelect } from "../ui/FilterSheet";
import PageHeader from "../ui/PageHeader";
import PageLoader from "../ui/PageLoader";
import Pagination from "../ui/Pagination";

const INITIAL_FILTERS = {
  subscription_category: "",
  exclude_category: RENT_CATEGORY,
  amount_gte: "",
  amount_lte: "",
  sort: "amount",
  sort_order: "desc",
  page: 1,
  limit: 15,
};

const NARROWING_FILTERS = ["subscription_category", "amount_gte", "amount_lte"];
const ALL = "__all__";

export default function SubscriptionsPage() {
  const { openSubscription } = useOutletContext();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ["subscriptions", filters],
    queryFn: () => getSubscriptions(filters),
    placeholderData: keepPreviousData,
  });

  const subscriptions = data?.data?.subscriptions || [];
  const pagination = data?.pagination || {
    totalCount: 0,
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  const pageTotal = subscriptions.reduce((sum, item) => sum + Number(item.amount ?? 0), 0);
  const activeCount = NARROWING_FILTERS.filter((key) => filters[key] !== "").length;

  const updateFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  let subtitle = " ";
  if (data) {
    subtitle = `${pagination.totalCount} active`;
    if (subscriptions.length > 0) subtitle += ` · ${formatMoney(pageTotal)} cycle total`;
  }

  let content;
  if (isLoading) {
    content = <PageLoader label="Loading subscriptions" />;
  } else if (isError) {
    content = <Alert>{error?.message || "Failed to load subscriptions."}</Alert>;
  } else if (subscriptions.length === 0) {
    content =
      activeCount > 0 ? (
        <EmptyState title="No matches" hint="No subscriptions fit these filters.">
          <Button size="sm" variant="secondary" onClick={() => setFilters(INITIAL_FILTERS)}>
            Reset filters
          </Button>
        </EmptyState>
      ) : (
        <EmptyState title="No subscriptions yet" hint="Add one to see what renews and when.">
          <Button size="sm" variant="secondary" onClick={() => openSubscription()}>
            Add subscription
          </Button>
        </EmptyState>
      );
  } else {
    content = (
      <div
        className={`flex flex-col gap-6 transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}
      >
        <EntryList>
          {subscriptions.map((sub) => (
            <EntryRow
              key={sub.id}
              category={sub.subscription_category}
              title={sub.subscription_name}
              meta={`Next ${formatShortDate(sub.next_billing_date)} · ${formatCycle(sub.length)}`}
              amount={sub.amount}
              onClick={() => openSubscription(sub)}
            />
          ))}
        </EntryList>
        <Pagination
          pagination={pagination}
          onPageChange={(page) => {
            setFilters((prev) => ({ ...prev, page }));
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 lg:max-w-3xl">
      <PageHeader title="Subscriptions" subtitle={subtitle}>
        <FilterButton count={activeCount} onClick={() => setShowFilters(true)} />
      </PageHeader>

      {content}

      <FilterSheet
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        onReset={() => setFilters(INITIAL_FILTERS)}
        resultLabel={`Show ${pagination.totalCount}`}
      >
        <div className="col-span-2">
          <FilterSelect
            id="filter-category"
            label="Category"
            value={filters.subscription_category || ALL}
            onChange={(val) => updateFilter("subscription_category", val === ALL ? "" : val)}
            options={[
              { value: ALL, label: "All" },
              ...SUBSCRIPTION_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
            ]}
          />
        </div>
        <FilterAmount
          id="filter-min"
          label="Min amount"
          value={filters.amount_gte}
          placeholder="₺0.00"
          onChange={(val) => updateFilter("amount_gte", val)}
        />
        <FilterAmount
          id="filter-max"
          label="Max amount"
          value={filters.amount_lte}
          placeholder="Any"
          onChange={(val) => updateFilter("amount_lte", val)}
        />
        <FilterSelect
          id="filter-sort"
          label="Sort by"
          value={filters.sort}
          onChange={(val) => updateFilter("sort", val)}
          options={[
            { value: "amount", label: "Amount" },
            { value: "start_date", label: "Start date" },
            { value: "subscription_category", label: "Category" },
          ]}
        />
        <FilterSelect
          id="filter-order"
          label="Order"
          value={filters.sort_order}
          onChange={(val) => updateFilter("sort_order", val)}
          options={[
            { value: "desc", label: "Descending" },
            { value: "asc", label: "Ascending" },
          ]}
        />
      </FilterSheet>
    </div>
  );
}
