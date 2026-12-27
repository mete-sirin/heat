import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCharges } from "../../services/chargesService";
import { formatShortDate } from "../../utils/formatters";
import Alert from "../../ui/Alert";
import EntryList from "../../ui/EntryList";
import EntryRow from "../../ui/EntryRow";
import Pagination from "../../ui/Pagination";
import ChargeSheet from "./ChargeSheet";

const PAGE_SIZE = 10;

/** Saved rent and subscription charges between two dates. Shows nothing if there are none. */
export default function ChargeList({ startDate, endDate }) {
  const [page, setPage] = useState(1);
  const [sheet, setSheet] = useState({ open: false, charge: null });

  const filters = {
    billing_date_gte: startDate,
    billing_date_lte: endDate,
    page,
    limit: PAGE_SIZE,
  };
  const { data, isError, error, isPlaceholderData } = useQuery({
    queryKey: ["charges", filters],
    queryFn: () => getCharges(filters),
    placeholderData: keepPreviousData,
  });

  const charges = data?.data?.charges || [];
  const pagination = data?.pagination;

  // Deleting the only charge on the last page leaves that page empty
  if (pagination && !isPlaceholderData && page > pagination.totalPages) {
    setPage(pagination.totalPages);
  }

  // The sheet is outside the list, so it can finish closing after the last charge is deleted
  return (
    <>
      {isError && <Alert>{error?.message || "Could not load the charges."}</Alert>}
      {charges.length > 0 && (
        <section
          className={`flex flex-col gap-3 transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}
        >
          <h2 className="text-xl font-medium tracking-tight text-fg">
            Rent and subscription charges
          </h2>
          <EntryList>
            {charges.map((charge) => (
              <EntryRow
                key={charge.id}
                category={charge.subscription_category}
                title={charge.subscription_name}
                meta={`${formatShortDate(charge.billing_date)}${charge.subscription_id ? "" : " · subscription deleted"}`}
                amount={charge.amount}
                onClick={() => setSheet({ open: true, charge })}
              />
            ))}
          </EntryList>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </section>
      )}
      {sheet.charge && (
        <ChargeSheet
          isOpen={sheet.open}
          charge={sheet.charge}
          onClose={() => setSheet((prev) => ({ ...prev, open: false }))}
        />
      )}
    </>
  );
}
