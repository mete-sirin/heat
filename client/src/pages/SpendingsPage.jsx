import { useState } from "react";
import { useOutletContext } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getSpendings } from "../services/spendingsService";
import { PAYMENT_METHODS, SPENDING_CATEGORIES } from "../schemas/spendingSchemas";
import {
  formatDayLabel,
  formatPaymentMethod,
  formatShortDate,
  formatTime,
} from "../utils/formatters";
import { Input } from "../components/ui/input";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import EntryList from "../ui/EntryList";
import EntryRow from "../ui/EntryRow";
import FilterSheet, { FilterAmount, FilterButton, FilterSelect } from "../ui/FilterSheet";
import FormField from "../ui/FormField";
import PageHeader from "../ui/PageHeader";
import PageLoader from "../ui/PageLoader";
import Pagination from "../ui/Pagination";

const INITIAL_FILTERS = {
  spending_category: "",
  payment_method: "",
  amount_gte: "",
  amount_lte: "",
  start_date: "",
  end_date: "",
  sort: "created_at",
  sort_order: "desc",
  page: 1,
  limit: 15,
};

const NARROWING_FILTERS = [
  "spending_category",
  "payment_method",
  "amount_gte",
  "amount_lte",
  "start_date",
  "end_date",
];

const ALL = "__all__";

/** Splits a date-sorted list into runs of the same day, keeping the order. */
function groupByDay(spendings) {
  const groups = [];
  for (const item of spendings) {
    const day = String(item.created_at).slice(0, 10);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.items.push(item);
    else groups.push({ day, items: [item] });
  }
  return groups;
}

export default function SpendingsPage() {
  const { openSpending } = useOutletContext();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ["spendings", filters],
    queryFn: () => getSpendings(filters),
    placeholderData: keepPreviousData,
  });

  const spendings = data?.data?.spendings || [];
  const pagination = data?.pagination || {
    totalCount: 0,
    currentPage: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  };

  const activeCount = NARROWING_FILTERS.filter((key) => filters[key] !== "").length;
  const countLabel = `${pagination.totalCount} ${pagination.totalCount === 1 ? "entry" : "entries"}`;
  const isByDate = filters.sort === "created_at";

  const updateFilter = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  const renderRow = (item, meta) => (
    <EntryRow
      key={item.id}
      category={item.spending_category}
      title={item.spending_name}
      meta={meta}
      amount={item.amount}
      onClick={() => openSpending(item)}
    />
  );

  let content;
  if (isLoading) {
    content = <PageLoader label="Loading spendings" />;
  } else if (isError) {
    content = <Alert>{error?.message || "Failed to load spendings."}</Alert>;
  } else if (spendings.length === 0) {
    content =
      activeCount > 0 ? (
        <EmptyState title="No matches" hint="No spendings fit these filters.">
          <Button size="sm" variant="secondary" onClick={() => setFilters(INITIAL_FILTERS)}>
            Reset filters
          </Button>
        </EmptyState>
      ) : (
        <EmptyState title="No spendings yet" hint="Add the first one to start tracking.">
          <Button size="sm" variant="secondary" onClick={() => openSpending()}>
            Add spending
          </Button>
        </EmptyState>
      );
  } else {
    content = (
      <div
        className={`flex flex-col gap-6 transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}
      >
        {isByDate ? (
          groupByDay(spendings).map((group) => (
            <section key={group.day} className="flex flex-col gap-2">
              <h2 className="px-1 text-sm font-medium text-fg-secondary">
                {formatDayLabel(group.day)}
              </h2>
              <EntryList>
                {group.items.map((item) =>
                  renderRow(
                    item,
                    `${formatTime(item.created_at)} · ${formatPaymentMethod(item.payment_method)}`,
                  ),
                )}
              </EntryList>
            </section>
          ))
        ) : (
          <EntryList>
            {spendings.map((item) =>
              renderRow(
                item,
                `${formatShortDate(item.created_at)} · ${formatPaymentMethod(item.payment_method)}`,
              ),
            )}
          </EntryList>
        )}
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
      <PageHeader title="Spendings" subtitle={data ? countLabel : " "}>
        <FilterButton count={activeCount} onClick={() => setShowFilters(true)} />
      </PageHeader>

      {content}

      <FilterSheet
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        onReset={() => setFilters(INITIAL_FILTERS)}
        resultLabel={`Show ${countLabel}`}
      >
        <FilterSelect
          id="filter-category"
          label="Category"
          value={filters.spending_category || ALL}
          onChange={(val) => updateFilter("spending_category", val === ALL ? "" : val)}
          options={[
            { value: ALL, label: "All" },
            ...SPENDING_CATEGORIES.map((cat) => ({ value: cat, label: cat })),
          ]}
        />
        <FilterSelect
          id="filter-payment"
          label="Payment method"
          value={filters.payment_method || ALL}
          onChange={(val) => updateFilter("payment_method", val === ALL ? "" : val)}
          options={[{ value: ALL, label: "All" }, ...PAYMENT_METHODS]}
        />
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
        <FormField label="From" htmlFor="filter-from">
          <Input
            id="filter-from"
            type="date"
            value={filters.start_date}
            onChange={(e) => updateFilter("start_date", e.target.value)}
          />
        </FormField>
        <FormField label="To" htmlFor="filter-to">
          <Input
            id="filter-to"
            type="date"
            value={filters.end_date}
            onChange={(e) => updateFilter("end_date", e.target.value)}
          />
        </FormField>
        <FilterSelect
          id="filter-sort"
          label="Sort by"
          value={filters.sort}
          onChange={(val) => updateFilter("sort", val)}
          options={[
            { value: "created_at", label: "Date" },
            { value: "amount", label: "Amount" },
            { value: "spending_category", label: "Category" },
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
