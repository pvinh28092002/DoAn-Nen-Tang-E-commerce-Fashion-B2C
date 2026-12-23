import Dialog from "../../components/Dialog";
// src/pages/admin/CategoriesPage.tsx

import { useEffect, useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../../features/categories/api";
import type { Category, CategoryInput } from "../../features/categories/types";
import CategoryTable from "../../features/categories/components/CategoryTable";
import CategoryForm from "../../features/categories/components/CategoryForm";
import Pagination from "../../components/Pagination";

export default function CategoriesPage() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );

  const query = search.trim().toLocaleLowerCase();
  const filteredCategories = categories.filter((category) => {
    return (
      category.name.toLocaleLowerCase().includes(query) ||
      category.slug.toLocaleLowerCase().includes(query)
    );
  });
  const totalPages = Math.ceil(filteredCategories.length / pageSize);
  const currentPage = totalPages === 0 ? 1 : Math.min(page, totalPages);
  const visibleCategories = filteredCategories.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  useEffect(() => {
    let isActive = true;

    async function loadCategories() {
      try {
        setLoading(true);
        setError(null);
        const data = await getCategories();
        if (isActive) {
          setCategories(data);
        }
      } catch (err) {
        if (isActive) {
          setError(err instanceof Error ? err.message : "__FALLBACK__");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      isActive = false;
    };
  }, [refreshKey]);

  const handleCreate = () => {
    setSelectedCategory(null);
    setIsFormOpen(true);
  };

  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    if (submitting) return;

    setIsFormOpen(false);
    setSelectedCategory(null);
  };

  const handleSubmit = async (data: CategoryInput) => {
    try {
      setSubmitting(true);
      if (selectedCategory) {
        await updateCategory(selectedCategory.id, data);
      } else {
        await createCategory(data);
      }

      setIsFormOpen(false);
      setSelectedCategory(null);

      setRefreshKey((count) => count + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (category: Category) => {
    const confirmed = window.confirm(
      t.admin.categories.deleteConfirm(category.name),
    );

    if (!confirmed) return;

    try {
      setError(null);
      await deleteCategory(category.id);
      setRefreshKey((count) => count + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.admin.categories.deleteError);
    }
  };

  const displayError =
    error === "__FALLBACK__" ? t.admin.categories.loadError : error;

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {t.admin.categories.title}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t.admin.categories.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          {t.admin.categories.addCategory}
        </button>
      </div>

      {displayError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {displayError}
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="sr-only" htmlFor="category-search">
          {t.admin.categories.searchLabel}
        </label>
        <input
          id="category-search"
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder={t.admin.categories.searchPlaceholder}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 sm:max-w-sm"
        />
        <p className="text-sm text-gray-500">
          {t.common.categoriesCount(filteredCategories.length)}
        </p>
      </div>

      {loading ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
          {t.admin.categories.loading}
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="text-gray-600">
            {categories.length === 0
              ? t.admin.categories.noCategories
              : t.admin.categories.noMatchingCategories}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <CategoryTable
            categories={visibleCategories}
            parentCategories={categories}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
          <Pagination
            page={currentPage}
            pageSize={pageSize}
            totalItems={filteredCategories.length}
            onPageChange={setPage}
            onPageSizeChange={(nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }}
          />
        </div>
      )}

      {isFormOpen && (
        <Dialog label={selectedCategory ? t.admin.categories.editTitle : t.admin.categories.createTitle} onDismiss={handleCloseForm} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg max-h-full overflow-y-auto rounded-control bg-white p-6 shadow-panel">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {selectedCategory
                  ? t.admin.categories.editTitle
                  : t.admin.categories.createTitle}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {selectedCategory
                  ? t.admin.categories.editSubtitle
                  : t.admin.categories.createSubtitle}
              </p>
            </div>

            <CategoryForm
              key={selectedCategory?.id ?? "new-category"}
              categories={categories}
              category={selectedCategory}
              submitting={submitting}
              onSubmit={handleSubmit}
              onCancel={handleCloseForm}
            />
          </div>
        </Dialog>
      )}
    </section>
  );
}
