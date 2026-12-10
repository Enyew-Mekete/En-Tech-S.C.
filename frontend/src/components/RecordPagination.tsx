import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type PageSizeOption = 5 | 10 | 50 | 100 | "all";

export const PAGE_SIZE_OPTIONS: Array<{ value: PageSizeOption; label: string }> = [
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 50, label: "50" },
  { value: 100, label: "100" },
  { value: "all", label: "All" },
];

export function useRecordPagination<T>(items: T[], defaultSize: PageSizeOption = 5) {
  const [pageSize, setPageSize] = useState<PageSizeOption>(defaultSize);
  const [page, setPage] = useState(1);

  const totalItems = items.length;
  const totalPages = useMemo(() => {
    if (pageSize === "all" || totalItems === 0) return 1;
    return Math.max(1, Math.ceil(totalItems / pageSize));
  }, [pageSize, totalItems]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handlePageSizeChange = (nextSize: PageSizeOption) => {
    setPageSize(nextSize);
    setPage(1);
  };

  const paginatedItems = useMemo(() => {
    if (pageSize === "all") return items;
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  const startIndex = totalItems === 0 ? 0 : pageSize === "all" ? 1 : (page - 1) * pageSize + 1;
  const endIndex = totalItems === 0 ? 0 : pageSize === "all" ? totalItems : Math.min(page * pageSize, totalItems);

  return {
    page,
    setPage,
    pageSize,
    setPageSize: handlePageSizeChange,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginatedItems,
  };
}

interface RecordPaginationProps {
  page: number;
  setPage: (p: number) => void;
  pageSize: PageSizeOption;
  setPageSize: (size: PageSizeOption) => void;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  darkMode?: boolean;
  label?: string;
}

export default function RecordPagination({
  page,
  setPage,
  pageSize,
  setPageSize,
  totalItems,
  totalPages,
  startIndex,
  endIndex,
  darkMode = false,
  label = "records",
}: RecordPaginationProps) {
  const borderCls = darkMode ? "border-[#FAEA07]/40" : "border-slate-200";
  const textMuted = darkMode ? "text-slate-300" : "text-slate-600";
  const selectCls = darkMode
    ? "bg-slate-900 border-[#FAEA07]/60 text-white"
    : "bg-white border-slate-300 text-slate-800";
  const btnCls = darkMode
    ? "bg-slate-800 border-[#FAEA07]/40 text-white hover:bg-slate-700 disabled:opacity-40"
    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40";

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t ${borderCls} text-xs`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <label className={`font-semibold flex items-center gap-2 ${textMuted}`}>
          <span>Show records:</span>
          <select
            value={String(pageSize)}
            onChange={(e) => {
              const raw = e.target.value;
              setPageSize(raw === "all" ? "all" : (Number(raw) as PageSizeOption));
            }}
            className={`px-2.5 py-1 rounded-lg border font-bold focus:outline-none cursor-pointer ${selectCls}`}
            aria-label="Show records per page"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <span className={textMuted}>
          Showing <strong className={darkMode ? "text-white" : "text-slate-900"}>{startIndex}</strong>–
          <strong className={darkMode ? "text-white" : "text-slate-900"}>{endIndex}</strong> of{" "}
          <strong className={darkMode ? "text-white" : "text-slate-900"}>{totalItems}</strong> {label}
        </span>
      </div>

      {totalPages > 1 && pageSize !== "all" && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(Math.max(1, page - 1))}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer transition-all disabled:cursor-not-allowed ${btnCls}`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <span className={`px-2 font-bold ${textMuted}`}>
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-semibold cursor-pointer transition-all disabled:cursor-not-allowed ${btnCls}`}
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
