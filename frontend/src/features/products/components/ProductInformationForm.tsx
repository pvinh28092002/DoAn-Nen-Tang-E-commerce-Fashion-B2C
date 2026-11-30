import { useState, type FormEvent } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { Category } from "../../categories/types";
import type { CreateProductInput, ProductStatus } from "../types";

interface ProductInformationFormProps {
  categories: Category[];
  onSubmit: (product: CreateProductInput) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
  initialValue?: CreateProductInput;
  submitLabel: string;
}

export default function ProductInformationForm({
  categories,
  onSubmit,
  onCancel,
  isSubmitting,
  initialValue,
  submitLabel,
}: ProductInformationFormProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(initialValue?.name ?? "");
  const [slug, setSlug] = useState(initialValue?.slug ?? "");
  const [categoryId, setCategoryId] = useState(initialValue?.categoryId ?? "");
  const [description, setDescription] = useState(
    initialValue?.description ?? "",
  );
  const [status, setStatus] = useState<ProductStatus>(
    initialValue?.status ?? "ACTIVE",
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      name: name.trim(),
      slug: slug.trim(),
      categoryId,
      description: description.trim(),
      status,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label
          htmlFor="product-name"
          className="mb-1 block text-sm font-medium"
        >
          {t.admin.products.productName}
        </label>
        <input
          id="product-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={160}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label
          htmlFor="product-slug"
          className="mb-1 block text-sm font-medium"
        >
          {t.admin.products.slug}
        </label>
        <input
          id="product-slug"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          required
          maxLength={180}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label
          htmlFor="product-category"
          className="mb-1 block text-sm font-medium"
        >
          {t.admin.products.category}
        </label>
        <select
          id="product-category"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          required
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        >
          <option value="">{t.admin.products.selectCategory}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="product-description"
          className="mb-1 block text-sm font-medium"
        >
          {t.admin.products.description}
        </label>
        <textarea
          id="product-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={4}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        />
      </div>
      <div>
        <label
          htmlFor="product-status"
          className="mb-1 block text-sm font-medium"
        >
          {t.admin.products.status}
        </label>
        <select
          id="product-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as ProductStatus)}
          className="w-full rounded-md border border-gray-300 px-3 py-2"
        >
          <option value="ACTIVE">{t.status.product.ACTIVE}</option>
          <option value="INACTIVE">{t.status.product.INACTIVE}</option>
          <option value="ARCHIVED">{t.status.product.ARCHIVED}</option>
        </select>
      </div>
      <div className="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-md border px-4 py-2 text-sm disabled:opacity-50"
        >
          {t.common.cancel}
        </button>
        <button
          type="submit"
          disabled={isSubmitting || categories.length === 0}
          className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {isSubmitting ? t.common.saving : submitLabel}
        </button>
      </div>
      {categories.length === 0 && (
        <p className="text-sm text-amber-700">
          {t.admin.products.createCategoryFirst}
        </p>
      )}
    </form>
  );
}
