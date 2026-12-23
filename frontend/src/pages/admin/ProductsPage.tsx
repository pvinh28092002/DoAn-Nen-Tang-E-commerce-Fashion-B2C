import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useLanguage } from "../../context/LanguageContext";
import ProductTable from "../../features/products/components/ProductTable";
import { getAllProductsAdmin } from "../../features/products/api";
import { getCategories } from "../../features/categories/api";
import type { Product, ProductStatus } from "../../features/products/types";
import type { Category } from "../../features/categories/types";
import ProductCreationModal from "../../features/products/components/ProductCreationModal";
import Pagination from "../../components/Pagination";

const productStatuses: ProductStatus[] = ["ACTIVE", "INACTIVE", "ARCHIVED"];

export default function ProductsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<ProductStatus | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [productsRefresh, setProductsRefresh] = useState(0);
  const [categoriesRefresh, setCategoriesRefresh] = useState(0);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;
    getCategories()
      .then((categoryData) => {
        if (active) {
          setCategories(categoryData);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setCategoriesError(
            loadError instanceof Error ? loadError.message : "__FALLBACK__",
          );
        }
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoriesRefresh]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      getAllProductsAdmin({
        page,
        pageSize,
        search,
        ...(categoryId && { categoryId }),
        ...(status && { status }),
      })
        .then((result) => {
          if (!active) return;
          setProducts(result.items);
          setTotalItems(result.totalItems);
          if (result.totalPages > 0 && page > result.totalPages) {
            setPage(result.totalPages);
          } else if (result.totalPages === 0 && page !== 1) {
            setPage(1);
          }
        })
        .catch((loadError: unknown) => {
          if (active) {
            setError(
              loadError instanceof Error ? loadError.message : "__FALLBACK__",
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, pageSize, search, categoryId, status, productsRefresh]);

  const displayError =
    error === "__FALLBACK__" ? t.admin.products.loadError : error;
  const displayCategoriesError =
    categoriesError === "__FALLBACK__"
      ? t.admin.products.categoriesLoadError
      : categoriesError;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t.admin.products.title}</h1>
          <p className="text-sm text-gray-500">{t.admin.products.subtitle}</p>
        </div>
        <button
          type="button"
          className="rounded-lg bg-black px-4 py-2 text-white hover:bg-gray-800"
          onClick={() => setShowForm(true)}
          disabled={categoriesLoading || categories.length === 0}
        >
          {t.admin.products.addProduct}
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div>
          <label
            htmlFor="product-search"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.products.searchLabel}
          </label>
          <input
            id="product-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={t.admin.products.searchPlaceholder}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="product-category-filter"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.products.categoryFilter}
          </label>
          <select
            id="product-category-filter"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}
            disabled={categoriesLoading || categories.length === 0}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm disabled:bg-gray-100"
          >
            <option value="">{t.admin.products.allCategories}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="product-status-filter"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            {t.admin.products.statusFilter}
          </label>
          <select
            id="product-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ProductStatus | "");
              setPage(1);
            }}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t.admin.products.allStatuses}</option>
            {productStatuses.map((productStatus) => (
              <option key={productStatus} value={productStatus}>
                {t.status.product[productStatus]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {displayCategoriesError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <p>{displayCategoriesError}</p>
          <button
            type="button"
            onClick={() => {
              setCategoriesLoading(true);
              setCategoriesError(null);
              setCategoriesRefresh((refresh) => refresh + 1);
            }}
            className="mt-2 underline"
          >
            {t.admin.products.retryCategories}
          </button>
        </div>
      )}

      {displayError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <p>{displayError}</p>
          <button
            type="button"
            onClick={() => setProductsRefresh((refresh) => refresh + 1)}
            className="mt-2 underline"
          >
            {t.common.tryAgain}
          </button>
        </div>
      )}
      {showForm && (
        <ProductCreationModal
          categories={categories}
          onClose={(productCreated) => {
            setShowForm(false);
            if (productCreated) {
              setProductsRefresh((refresh) => refresh + 1);
            }
          }}
        />
      )}
      {loading ? (
        <div className="py-10 text-center text-sm text-gray-500" role="status">
          {t.admin.products.loading}
        </div>
      ) : displayError ? null : (
        <>
          <ProductTable
            products={products}
            categories={categories}
            onEdit={(product) => navigate(`/admin/products/${product.id}`)}
          />
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setPage}
            onPageSizeChange={(nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }}
          />
        </>
      )}
    </div>
  );
}
