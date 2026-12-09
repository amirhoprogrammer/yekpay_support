import { useState } from "react";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { getIranDayRange } from "../../../utils/iranTime";
import type { TransactionListParams } from "../types/api";

export const PAGE_SIZE = 20; // a short page is easier to scroll on a phone

export function useTransactionFilters() {
  const [searchInput, setSearchInput] = useState("");
  const [statuses, setStatuses] = useState<string[]>([]);

  // Wait until the user stops typing: fewer requests (and no 429)
  const search = useDebouncedValue(searchInput, 400).trim();

  // The page belongs to a set of filters. When the filters change, the saved
  // page no longer matches the key, so we are back on page 1 automatically.
  const filterKey = `${search}|${statuses.join(",")}`;
  const [pageState, setPageState] = useState({ filterKey, page: 1 });
  const page = pageState.filterKey === filterKey ? pageState.page : 1;

  const setPage = (nextPage: number) => setPageState({ filterKey, page: nextPage });

  const toggleStatus = (status: string) =>
    setStatuses((current) =>
      current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status],
    );

  const { from, to } = getIranDayRange();

  const params: TransactionListParams = {
    from,
    to,
    status: statuses,
    q: search,
    page,
    size: PAGE_SIZE,
  };

  return { searchInput, setSearchInput, statuses, toggleStatus, page, setPage, params };
}
