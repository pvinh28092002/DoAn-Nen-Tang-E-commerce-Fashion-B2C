import { useLanguage } from "../../../context/LanguageContext";

interface StorePaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

type PageItem = number | "ellipsis";

function getPageItems(currentPage: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages]);
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let value = start; value <= end; value += 1) {
    pages.add(value);
  }

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const items: PageItem[] = [];

  for (let index = 0; index < sorted.length; index += 1) {
    const value = sorted[index];
    const previous = sorted[index - 1];
    if (previous !== undefined && value - previous > 1) {
      items.push("ellipsis");
    }
    items.push(value);
  }

  return items;
}

export default function StorePagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
}: StorePaginationProps) {
  const { t } = useLanguage();

  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const firstItem = (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalItems);
  const pageItems = getPageItems(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-neutral-200 pt-8 sm:flex-row"
    >
      <p className="text-sm text-neutral-500">
        {t.pagination.showingProducts(firstItem, lastItem, totalItems)}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="min-h-10 border border-neutral-200 px-3.5 text-sm font-medium text-neutral-700 transition hover:border-[#20201e] hover:text-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-200"
        >
          {t.pagination.previous}
        </button>

        {pageItems.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="px-2 text-sm text-neutral-400"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={
                item === page
                  ? "min-h-10 min-w-10 border border-[#20201e] bg-[#20201e] px-3 text-sm font-medium text-white"
                  : "min-h-10 min-w-10 border border-neutral-200 px-3 text-sm font-medium text-neutral-700 transition hover:border-[#20201e] hover:text-black"
              }
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="min-h-10 border border-neutral-200 px-3.5 text-sm font-medium text-neutral-700 transition hover:border-[#20201e] hover:text-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-200"
        >
          {t.pagination.next}
        </button>
      </div>
    </nav>
  );
}
