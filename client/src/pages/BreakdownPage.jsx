import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getBreakdown } from "../services/summaryService";
import {
  capitalize,
  formatMoney,
  formatPaymentMethod,
  getTodayIsoDate,
} from "../utils/formatters";
import { DateRangePicker } from "../components/ui/date-range-picker";
import ChargeList from "../features/Subscriptions/ChargeList";
import Alert from "../ui/Alert";
import CategoryIcon from "../ui/CategoryIcon";
import EmptyState from "../ui/EmptyState";
import Money from "../ui/Money";
import PageHeader from "../ui/PageHeader";
import PageLoader from "../ui/PageLoader";

// Colour follows the method, never its rank. The order is part of the design: neighbouring
// segments stay distinguishable with colour-blind vision only in this sequence.
const PAYMENT_COLORS = {
  creditCard: "var(--series-1)",
  cash: "var(--series-2)",
  debitCard: "var(--series-3)",
  qr: "var(--series-4)",
};
const PAYMENT_ORDER = Object.keys(PAYMENT_COLORS);

function getDefaultStartDateIso() {
  const now = new Date();
  const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  const year = oneMonthAgo.getFullYear();
  const month = String(oneMonthAgo.getMonth() + 1).padStart(2, "0");
  const day = String(oneMonthAgo.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BreakdownPage() {
  const [dateRange, setDateRange] = useState(() => ({
    startDate: getDefaultStartDateIso(),
    endDate: getTodayIsoDate(),
  }));

  const { startDate, endDate } = dateRange;

  const { data, isLoading, isError, error, isPlaceholderData } = useQuery({
    queryKey: ["breakdown", startDate, endDate],
    queryFn: () =>
      getBreakdown({
        startDate,
        endDate,
      }),
    enabled: Boolean(startDate && endDate && startDate <= endDate),
    placeholderData: keepPreviousData,
  });

  const categoryBreakdown = useMemo(() => {
    const categories = data?.data?.categories || [];
    const subscriptionCategories = data?.data?.subscriptionCategories || [];

    const map = new Map();

    const ensureCategory = (catName) => {
      if (!map.has(catName)) {
        map.set(catName, {
          category: catName,
          total: 0,
          spendingsTotal: 0,
          subscriptionsTotal: 0,
          entries: 0,
        });
      }
      return map.get(catName);
    };

    let grandTotal = 0;
    let totalOneOff = 0;
    let totalRecurring = 0;

    for (const c of categories) {
      const amount = Number(c.total ?? 0);
      const count = Number(c.count ?? 0);
      if (amount <= 0 && count <= 0) continue;
      const bucket = ensureCategory(capitalize(c.spending_category));
      bucket.total += amount;
      bucket.spendingsTotal += amount;
      bucket.entries += count;
      grandTotal += amount;
      totalOneOff += amount;
    }

    for (const c of subscriptionCategories) {
      const amount = Number(c.total ?? 0);
      const count = Number(c.count ?? 0);
      const bucket = ensureCategory(capitalize(c.subscription_category));
      bucket.total += amount;
      bucket.subscriptionsTotal += amount;
      bucket.entries += count;
      grandTotal += amount;
      totalRecurring += amount;
    }

    const categoryList = Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .map((item) => ({
        ...item,
        share: grandTotal > 0 ? (item.total / grandTotal) * 100 : 0,
      }));

    return {
      categories: categoryList,
      grandTotal,
      totalOneOff,
      totalRecurring,
      totalCategories: categoryList.length,
    };
  }, [data]);

  const paymentBreakdown = useMemo(() => {
    const paymentMethods = data?.data?.paymentMethods || [];
    const map = new Map();

    let grandTotal = 0;
    let totalEntries = 0;

    for (const p of paymentMethods) {
      const amount = Number(p.total ?? 0);
      const count = Number(p.count ?? 0);
      if (amount <= 0 && count <= 0) continue;
      const method = p.payment_method || "cash";
      if (!map.has(method)) {
        map.set(method, {
          method,
          label: formatPaymentMethod(method),
          total: 0,
          entries: 0,
        });
      }
      const bucket = map.get(method);
      bucket.total += amount;
      bucket.entries += count;
      grandTotal += amount;
      totalEntries += count;
    }

    const methods = Array.from(map.values())
      .sort((a, b) => PAYMENT_ORDER.indexOf(a.method) - PAYMENT_ORDER.indexOf(b.method))
      .map((item) => ({
        ...item,
        color: PAYMENT_COLORS[item.method] || "var(--border-strong)",
        share: grandTotal > 0 ? (item.total / grandTotal) * 100 : 0,
      }));

    return {
      methods,
      grandTotal,
      totalEntries,
      totalMethods: methods.length,
    };
  }, [data]);

  const { categories, grandTotal, totalOneOff, totalRecurring } = categoryBreakdown;
  const { methods, totalEntries } = paymentBreakdown;
  const largestTotal = categories[0]?.total ?? 0;

  let content;
  if (isLoading) {
    content = <PageLoader label="Loading breakdown" />;
  } else if (isError) {
    content = <Alert>{error?.message || "Could not load breakdown data."}</Alert>;
  } else if (categories.length === 0) {
    content = (
      <EmptyState title="Nothing in this period" hint="Pick another date range to see a breakdown." />
    );
  } else {
    content = (
      <div
        className={`flex flex-col gap-9 transition-opacity lg:gap-12 ${isPlaceholderData ? "opacity-50" : ""}`}
      >
        <section>
          <p className="text-base text-fg-secondary">Total outflow</p>
          <p className="num-hero mt-1">
            <Money value={grandTotal} />
          </p>
          <p className="mt-3 text-base text-fg-secondary">
            {formatMoney(totalOneOff)} spendings
            <br className="sm:hidden" />
            <span className="hidden sm:inline"> · </span>
            {formatMoney(totalRecurring)} rent and subscriptions
          </p>
        </section>

        <div className="grid gap-9 lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-8">
          <section className="flex min-w-0 flex-col gap-3">
            <h2 className="text-xl font-medium tracking-tight text-fg">By category</h2>
            <ul className="flex flex-col gap-6 rounded-3xl border border-border bg-surface p-5 sm:p-6">
              {categories.map((item) => (
                <li key={item.category} className="flex items-start gap-3.5">
                  <CategoryIcon category={item.category} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="truncate text-base font-medium text-fg">{item.category}</h3>
                      <span className="num-supporting shrink-0">{formatMoney(item.total)}</span>
                    </div>
                    {/* Bars are scaled to the largest category, so small ones stay comparable */}
                    <div className="mt-1.5 h-2" aria-hidden="true">
                      <div
                        className="h-full min-w-2 rounded-r-full bg-accent"
                        style={{ width: `${(item.total / largestTotal) * 100}%` }}
                      />
                    </div>
                    <div className="num-meta mt-1.5 flex justify-between gap-3">
                      <span className="truncate">
                        {item.entries} {item.entries === 1 ? "entry" : "entries"}
                        {item.subscriptionsTotal > 0 && item.spendingsTotal > 0
                          ? `, ${formatMoney(item.subscriptionsTotal)} recurring`
                          : ""}
                      </span>
                      <span className="shrink-0 tabular-nums">{item.share.toFixed(1)}%</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex min-w-0 flex-col gap-3">
            <h2 className="text-xl font-medium tracking-tight text-fg">By payment method</h2>
            {methods.length === 0 ? (
              <EmptyState
                title="No spendings in this period"
                hint="Rent and subscriptions are not split by payment method."
              />
            ) : (
              <div className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
                <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                  {methods.map((item) => (
                    <div
                      key={item.method}
                      className="min-w-1"
                      style={{ flexGrow: item.share, flexBasis: 0, backgroundColor: item.color }}
                    />
                  ))}
                </div>
                <ul className="mt-5 flex flex-col gap-5">
                  {methods.map((item) => (
                    <li key={item.method} className="flex items-start gap-3">
                      <span
                        className="mt-1.5 h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="truncate text-base font-medium text-fg">{item.label}</h3>
                          <span className="num-supporting shrink-0">{formatMoney(item.total)}</span>
                        </div>
                        <div className="num-meta flex justify-between gap-3">
                          <span className="truncate">
                            {item.entries} {item.entries === 1 ? "payment" : "payments"}, avg{" "}
                            {formatMoney(item.total / item.entries)}
                          </span>
                          <span className="shrink-0 tabular-nums">{item.share.toFixed(1)}%</span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="num-meta mt-5 border-t border-border pt-4">
                  {totalEntries} one-off {totalEntries === 1 ? "payment" : "payments"}. Rent and
                  subscriptions are not included.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Breakdown">
        <DateRangePicker startDate={startDate} endDate={endDate} onChange={setDateRange} />
      </PageHeader>
      {content}
      <ChargeList key={`${startDate}_${endDate}`} startDate={startDate} endDate={endDate} />
    </div>
  );
}
