import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useLanguage } from "../../context/LanguageContext";
import { useListParams } from "../../features/admin/useListParams";
import { productStatuses, productView } from "../../features/admin/views";
import InventoryTable from "../../features/products/components/InventoryTable";
import ProductTable from "../../features/products/components/ProductTable";
import { getAllProductsAdmin, getInventory } from "../../features/products/api";
import { getCategories } from "../../features/categories/api";
import type { Product, InventoryItem } from "../../features/products/types";
import type { Category } from "../../features/categories/types";
import ProductCreationModal from "../../features/products/components/ProductCreationModal";
import Pagination from "../../components/Pagination";

export default function ProductsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { params, page, pageSize, search, change } = useListParams();
  const view = productView(params);
  const inventory = view === "inventory";
  const categoryId = params.get("categoryId") ?? "";
  const stock = ["low", "out", "attention"].find(s => s === params.get("stock")) ?? "";
  const [variants, setVariants] = useState<InventoryItem[]>([]);
  const [notice, setNotice] = useState<{ params: URLSearchParams; message: string }>();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loaded, setLoaded] = useState<URLSearchParams>();
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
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
      setLoaded(undefined);
      setError(null);
      const query = { page, pageSize, search, categoryId };
      const request = inventory
        ? getInventory({ ...query, stock }).then(result => {
            if (active) setVariants(result.items);
            return result;
          })
        : getAllProductsAdmin({ ...query, status: view }).then(result => {
            if (active) setProducts(result.items);
            return result;
          });
      request
        .then(result => {
          if (!active) return;
          setTotalItems(result.totalItems);
          const last = Math.max(1, result.totalPages);
          if (page > last) change("page", last, true);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setError(
              loadError instanceof Error ? loadError.message : "__FALLBACK__",
            );
          }
        })
        .finally(() => {
          if (active) setLoaded(params);
        });
    }, search ? 300 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [page, pageSize, search, categoryId, view, inventory, stock, productsRefresh, params, change]);

  const displayError =
    error === "__FALLBACK__" ? (inventory ? t.admin.products.inventoryError : t.admin.products.loadError) : error;
  const displayCategoriesError =
    categoriesError === "__FALLBACK__"
      ? t.admin.products.categoriesLoadError
      : categoriesError;

  const title = inventory ? t.admin.layout.inventory : view ? t.status.product[view] : t.admin.layout.allProducts;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {!inventory && <button
          type="button"
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-ink"
          onClick={() => setShowForm(true)}
          disabled={categoriesLoading || categories.length === 0}
        >
          {t.admin.products.addProduct}
        </button>}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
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
            maxLength={200}
            onChange={event => change("search", event.target.value, true)}
            placeholder={inventory ? t.admin.products.inventorySearch : t.admin.products.searchPlaceholder}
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
            onChange={event => change("categoryId", event.target.value)}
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
            {inventory ? t.admin.products.stockStatus : t.admin.products.statusFilter}
          </label>
          <select
            id="product-status-filter"
            value={inventory ? stock : view ?? ""}
            onChange={event => change(inventory ? "stock" : "status", event.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            {inventory ? <>
              <option value="">{t.admin.products.allInventory}</option>
              <option value="low">{t.admin.products.low} (1–5)</option>
              <option value="out">{t.pdp.outOfStock}</option>
              <option value="attention">{t.admin.products.attention}</option>
            </> : <>
              <option value="">{t.admin.products.allStatuses}</option>
              {productStatuses.map((productStatus) => (
                <option key={productStatus} value={productStatus}>
                  {t.status.product[productStatus]}
                </option>
              ))}
            </>}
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

      {notice?.params === params && <p className="text-sm text-success" role="status">{notice.message}</p>}
      {displayError && loaded === params && (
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
              setNotice({ params, message: t.admin.products.productSaved });
              setProductsRefresh((refresh) => refresh + 1);
            }
          }}
        />
      )}
      {loaded !== params ? (
        <div className="py-10 text-center text-sm text-gray-500" role="status">
          {inventory ? t.common.loading : t.admin.products.loading}
        </div>
      ) : displayError ? null : (
        <>
          {inventory ? <InventoryTable items={variants} refresh={saved => {
            setLoaded(undefined);
            setNotice(saved ? { params, message: t.admin.products.stockSaved } : undefined);
            setProductsRefresh(v => v + 1);
          }} /> : <ProductTable
            products={products}
            categories={categories}
            onEdit={(product) => navigate(`/admin/products/${product.id}${location.search}`)}
          />}
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={value => change("page", value)}
            onPageSizeChange={value => change("pageSize", value)}
          />
        </>
      )}
    </div>
  );
}
