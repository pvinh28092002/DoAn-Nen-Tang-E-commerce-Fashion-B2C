import Dialog from "../components/Dialog";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useLanguage } from "../context/LanguageContext";
import { getCategories } from "../features/categories/api";
import type { Category } from "../features/categories/types";
import { getActiveProducts } from "../features/products/api";
import ProductCard from "../features/products/components/ProductCard";
import ProductFilterSidebar, {
  type DisplayCategory,
} from "../features/products/components/ProductFilterSidebar";
import StorePagination from "../features/products/components/StorePagination";
import type { Product, ProductSort } from "../features/products/types";

const PAGE_SIZE = 12;

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function parseSort(raw: string | null): ProductSort {
  if (
    raw === "newest" ||
    raw === "price_asc" ||
    raw === "price_desc" ||
    raw === "name" ||
    raw === "name_desc"
  ) {
    return raw;
  }
  return "newest";
}

function parseCsvList(raw: string | null): string[] {
  if (!raw) return [];
  const items = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return Array.from(new Set(items));
}

function parseOptionalPrice(raw: string | null): number | undefined {
  if (raw === null || raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function orderCategoriesHierarchically(
  categories: Category[],
): DisplayCategory[] {
  const byId = new Map(categories.map((cat) => [cat.id, cat]));
  const childrenByParent = new Map<string | null, Category[]>();

  for (const cat of categories) {
    const parentKey =
      cat.parentId && byId.has(cat.parentId) ? cat.parentId : null;
    const group = childrenByParent.get(parentKey) ?? [];
    group.push(cat);
    childrenByParent.set(parentKey, group);
  }

  const ordered: DisplayCategory[] = [];
  const visited = new Set<string>();

  function walk(parentId: string | null, depth: number) {
    const nodes = childrenByParent.get(parentId) ?? [];
    for (const node of nodes) {
      if (visited.has(node.id)) continue;
      visited.add(node.id);
      ordered.push({ category: node, depth });
      walk(node.id, depth + 1);
    }
  }

  walk(null, 0);
  return ordered;
}

export default function ProductsListingPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const sortOptions: { value: ProductSort; label: string }[] = [
    { value: "newest", label: t.plp.sortNewest },
    { value: "price_asc", label: t.plp.sortPriceAsc },
    { value: "price_desc", label: t.plp.sortPriceDesc },
    { value: "name", label: t.plp.sortNameAsc },
    { value: "name_desc", label: t.plp.sortNameDesc },
  ];

  const page = parsePage(searchParams.get("page"));
  const search = searchParams.get("search") ?? "";
  const categoryId = searchParams.get("categoryId") ?? "";
  const sizesParam = searchParams.get("sizes") ?? "";
  const colorsParam = searchParams.get("colors") ?? "";
  const minPriceParam = searchParams.get("minPrice") ?? "";
  const maxPriceParam = searchParams.get("maxPrice") ?? "";
  const sort = parseSort(searchParams.get("sort"));

  const selectedSizes = useMemo(() => parseCsvList(sizesParam), [sizesParam]);
  const selectedColors = useMemo(
    () => parseCsvList(colorsParam),
    [colorsParam],
  );
  const minPrice = parseOptionalPrice(minPriceParam);
  const maxPrice = parseOptionalPrice(maxPriceParam);

  const [products, setProducts] = useState<Product[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [availableColors, setAvailableColors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);

  const orderedCategories = useMemo(
    () => orderCategoriesHierarchically(categories),
    [categories],
  );

  const activeFilterCount =
    (categoryId ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    (minPrice !== undefined || maxPrice !== undefined ? 1 : 0) +
    (search ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  function updateQuery(
    updates: {
      page?: number;
      categoryId?: string;
      sizes?: string[];
      colors?: string[];
      minPrice?: string;
      maxPrice?: string;
      sort?: ProductSort;
    },
    options?: { replace?: boolean },
  ) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        if (updates.categoryId !== undefined) {
          if (updates.categoryId) {
            next.set("categoryId", updates.categoryId);
          } else {
            next.delete("categoryId");
          }
        }

        if (updates.sizes !== undefined) {
          if (updates.sizes.length > 0) {
            next.set("sizes", updates.sizes.join(","));
          } else {
            next.delete("sizes");
          }
        }

        if (updates.colors !== undefined) {
          if (updates.colors.length > 0) {
            next.set("colors", updates.colors.join(","));
          } else {
            next.delete("colors");
          }
        }

        if (updates.minPrice !== undefined) {
          const parsed = parseOptionalPrice(updates.minPrice);
          if (parsed !== undefined) {
            next.set("minPrice", String(parsed));
          } else {
            next.delete("minPrice");
          }
        }

        if (updates.maxPrice !== undefined) {
          const parsed = parseOptionalPrice(updates.maxPrice);
          if (parsed !== undefined) {
            next.set("maxPrice", String(parsed));
          } else {
            next.delete("maxPrice");
          }
        }

        if (updates.sort !== undefined) {
          if (updates.sort !== "newest") {
            next.set("sort", updates.sort);
          } else {
            next.delete("sort");
          }
        }

        if (updates.page !== undefined) {
          if (updates.page > 1) {
            next.set("page", String(updates.page));
          } else {
            next.delete("page");
          }
        }

        return next;
      },
      { replace: options?.replace ?? false },
    );
  }

  function handleToggleSize(size: string) {
    const nextSizes = selectedSizes.includes(size)
      ? selectedSizes.filter((item) => item !== size)
      : [...selectedSizes, size];
    updateQuery({ sizes: nextSizes, page: 1 });
  }

  function handleToggleColor(color: string) {
    const nextColors = selectedColors.includes(color)
      ? selectedColors.filter((item) => item !== color)
      : [...selectedColors, color];
    updateQuery({ colors: nextColors, page: 1 });
  }

  function handleApplyPrice(min: string, max: string) {
    updateQuery({ minPrice: min, maxPrice: max, page: 1 });
  }

  function handleClearFilters() {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams();
        const currentSort = parseSort(prev.get("sort"));
        if (currentSort !== "newest") {
          next.set("sort", currentSort);
        }
        return next;
      },
      { replace: false },
    );
  }

  function handlePageChange(nextPage: number) {
    updateQuery({ page: nextPage });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  // Load categories once for the Shop filter section.
  useEffect(() => {
    let isActive = true;

    getCategories()
      .then((data) => {
        if (isActive) {
          setCategories(data);
        }
      })
      .catch(() => {
        // Keep the product listing usable even if categories fail to load.
      });

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!isMobileFilterOpen) return;
    const desktop = matchMedia("(min-width: 64rem)");
    const close = () => setIsMobileFilterOpen(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [isMobileFilterOpen]);

  // Fetch active products whenever URL query parameters change.
  useEffect(() => {
    let isActive = true;

    async function loadProducts() {
      try {
        setIsLoading(true);
        setError(null);

        const result = await getActiveProducts({
          page,
          pageSize: PAGE_SIZE,
          ...(search && { search }),
          ...(categoryId && { categoryId }),
          ...(selectedSizes.length > 0 && { sizes: selectedSizes }),
          ...(selectedColors.length > 0 && { colors: selectedColors }),
          ...(minPrice !== undefined && { minPrice }),
          ...(maxPrice !== undefined && { maxPrice }),
          sort,
        });

        if (!isActive) return;

        if (result.totalPages > 0 && page > result.totalPages) {
          setSearchParams(
            (prev) => {
              const clamped = new URLSearchParams(prev);
              if (result.totalPages > 1) {
                clamped.set("page", String(result.totalPages));
              } else {
                clamped.delete("page");
              }
              return clamped;
            },
            { replace: true },
          );
          return;
        }

        if (result.totalPages === 0 && page > 1) {
          setSearchParams(
            (prev) => {
              const reset = new URLSearchParams(prev);
              reset.delete("page");
              return reset;
            },
            { replace: true },
          );
          return;
        }

        setProducts(result.items);
        setTotalItems(result.totalItems);
        setTotalPages(result.totalPages);
        setAvailableSizes(result.availableFilters?.sizes ?? []);
        setAvailableColors(result.availableFilters?.colors ?? []);
      } catch (loadError: unknown) {
        if (isActive) {
          setError(
            loadError instanceof Error ? loadError.message : "__FALLBACK__",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      isActive = false;
    };
  }, [
    page,
    search,
    categoryId,
    selectedSizes,
    selectedColors,
    minPrice,
    maxPrice,
    sort,
    refreshKey,
    setSearchParams,
  ]);

  const displayError =
    error === "__FALLBACK__" ? t.plp.loadErrorFallback : error;

  const filterSidebarProps = {
    categories: orderedCategories,
    selectedCategoryId: categoryId,
    availableSizes,
    selectedSizes,
    availableColors,
    selectedColors,
    minPrice: minPrice !== undefined ? String(minPrice) : "",
    maxPrice: maxPrice !== undefined ? String(maxPrice) : "",
    hasActiveFilters,
    onSelectCategory: (nextCategoryId: string) =>
      updateQuery({ categoryId: nextCategoryId, page: 1 }),
    onToggleSize: handleToggleSize,
    onToggleColor: handleToggleColor,
    onApplyPrice: handleApplyPrice,
    onClearAll: handleClearFilters,
  };

  return (
    <section className="catalog-frame py-6">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label={t.nav.shop}
        className="mb-8 border-b border-neutral-100 pb-4 text-xs text-neutral-500"
      >
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="transition hover:text-ink">
              {t.nav.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-ink" aria-current="page">
            {t.plp.title}
          </li>
        </ol>
      </nav>

      {/* Responsive Two-Column Layout */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-6">
        {/* Desktop Left Sidebar */}
        <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-52 shrink-0 overflow-y-auto p-1 lg:block xl:w-60">
          <ProductFilterSidebar {...filterSidebarProps} />
        </aside>

        {/* Right Main Content */}
        <div className="min-w-0 flex-1" aria-busy={isLoading}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-3xl font-semibold tracking-[-0.04em] text-ink md:text-4xl">
              {t.plp.title}
            </h1>

            <div className="flex items-center gap-4">
              {!isLoading && !displayError && (
                <p className="hidden text-xs text-neutral-500 sm:block">
                  {t.common.productsCount(totalItems)}
                </p>
              )}

              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(true)}
                aria-expanded={isMobileFilterOpen}
                className="inline-flex min-h-11 items-center gap-2 border border-line px-4 text-sm font-medium text-ink transition hover:border-ink lg:hidden"
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M2 7h4m5 0h11M2 17h11m5 0h4" /><circle cx="8.5" cy="7" r="2.5" /><circle cx="15.5" cy="17" r="2.5" />
                </svg>
                {activeFilterCount > 0
                  ? t.plp.filterWithCount(activeFilterCount)
                  : t.plp.filter}
              </button>
            </div>
          </div>

          <form role="search" className="mt-5 flex border-b border-line focus-within:border-ink" onSubmit={event => {
            event.preventDefault();
            const term = String(new FormData(event.currentTarget).get("search")).trim();
            const next = new URLSearchParams(searchParams);
            if (term) next.set("search", term);
            else next.delete("search");
            next.delete("page");
            setSearchParams(next);
          }}>
            <input key={search} type="search" name="search" defaultValue={search}
              aria-label={t.plp.search} placeholder={t.plp.search}
              className="min-w-0 flex-1 py-3 text-sm" />
            <button aria-label={t.plp.searchAction} className="grid size-11 place-items-center hover:bg-surface">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
              </svg>
            </button>
          </form>
          <div
            aria-label={t.plp.orderBy}
            className="mb-6 flex items-center gap-5 overflow-x-auto border-b border-neutral-200 py-3 whitespace-nowrap"
          >
            <span className="shrink-0 text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">
              {t.plp.orderBy}
            </span>

            <div className="flex items-center gap-5">
              {sortOptions.map((option) => {
                const isSelected = sort === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => updateQuery({ sort: option.value, page: 1 })}
                    aria-pressed={isSelected}
                    className={
                      isSelected
                        ? "shrink-0 text-sm font-medium text-ink underline decoration-ink underline-offset-8"
                        : "shrink-0 text-sm text-neutral-500 transition hover:text-ink"
                    }
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isLoading && (
            <div
              className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 2xl:grid-cols-4 xl:gap-x-5 lg:gap-y-10"
              aria-label={t.common.loading}
            >
              {Array.from({ length: PAGE_SIZE }, (_, index) => (
                <div key={index}>
                  <div className="aspect-product animate-pulse bg-neutral-100" />
                  <div className="mt-3 h-4 w-2/3 animate-pulse bg-neutral-100" />
                  <div className="mt-2 h-3 w-1/3 animate-pulse bg-neutral-100" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && displayError && (
            <div role="alert" className="border border-red-200 bg-red-50 px-6 py-8">
              <h2 className="font-medium text-red-900">
                {t.plp.unableToLoad}
              </h2>

              <p className="mt-2 text-sm text-red-700">{displayError}</p>

              <button
                type="button"
                onClick={() => setRefreshKey((count) => count + 1)}
                className="mt-5 border border-red-300 px-5 py-2 text-sm font-medium text-red-900 hover:bg-red-100"
              >
                {t.common.tryAgain}
              </button>
            </div>
          )}

          {!isLoading && !displayError && products.length === 0 && (
            <div className="py-20 text-center">
              <h2 className="font-display text-2xl font-semibold">
                {hasActiveFilters
                  ? t.plp.noMatchingTitle
                  : t.plp.noProductsTitle}
              </h2>

              <p className="mt-3 text-sm text-neutral-500">
                {hasActiveFilters
                  ? t.plp.noMatchingDesc
                  : t.plp.noProductsDesc}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-6 border border-ink px-6 py-2.5 text-sm font-medium text-ink transition hover:bg-ink hover:text-white"
                >
                  {t.plp.clearFilters}
                </button>
              )}
            </div>
          )}

          {!isLoading && !displayError && products.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 2xl:grid-cols-4 xl:gap-x-5 lg:gap-y-10">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <StorePagination
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={totalItems}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <Dialog
          onDismiss={() => setIsMobileFilterOpen(false)}
          label={t.plp.filter}
          className="fixed inset-0 z-40 flex bg-transparent"
        >
          <div
            aria-hidden="true"
            onClick={() => setIsMobileFilterOpen(false)}
            className="fixed inset-0 bg-black/40"
          />

          <div className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <h2 className="text-base font-medium tracking-tight text-ink">
                {t.plp.filter}
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                aria-label={t.plp.closeFilters}
                className="size-11 text-xl leading-none text-neutral-500 hover:text-black"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <ProductFilterSidebar
                {...filterSidebarProps}
                showHeading={false}
              />
            </div>

            <div className="border-t border-neutral-200 p-4">
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-full bg-ink px-5 py-3 text-xs font-medium uppercase tracking-[0.12em] text-white transition hover:bg-neutral-800"
              >
                {isLoading ? t.common.loading : displayError ? t.common.close : t.plp.showResults(totalItems)}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
