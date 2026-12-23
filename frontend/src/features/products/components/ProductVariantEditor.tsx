import { useState, type FormEvent } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { ProductVariant, UpdateProductVariantInput } from "../types";
import { formatPrice } from "../../../lib/format-price";
import ImageUploader from "../../uploads/components/ImageUploader";

interface ProductVariantEditorProps {
  variant: ProductVariant;
  onSave: (id: string, input: UpdateProductVariantInput) => Promise<void>;
}

export default function ProductVariantEditor({
  variant,
  onSave,
}: ProductVariantEditorProps) {
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sku, setSku] = useState(variant.sku);
  const [size, setSize] = useState(variant.size ?? "");
  const [color, setColor] = useState(variant.color ?? "");
  const [price, setPrice] = useState(variant.price);
  const [stock, setStock] = useState(String(variant.stockQuantity));
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState(variant.images);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await onSave(variant.id, {
        sku: sku.trim(),
        size: size.trim() || null,
        color: color.trim() || null,
        price: Number(price),
        ...(Number(stock) !== variant.stockQuantity && { stock: Number(stock), expectedStock: variant.stockQuantity }),
        images,
      });
      setIsEditing(false);
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : t.admin.products.updateVariantError,
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleAvailability() {
    setIsSaving(true);
    setError(null);
    try {
      await onSave(variant.id, { isActive: !variant.isActive });
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : t.admin.products.updateAvailabilityError,
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-medium text-gray-900">
            {variant.size || t.admin.products.noSize} /{" "}
            {variant.color || t.admin.products.noColor}
          </p>
          <p className="mt-1 text-sm text-gray-600">SKU: {variant.sku}</p>
          <p className="mt-1 text-sm text-gray-600">
            {formatPrice(variant.price)} · {t.admin.products.stockLabel}:{" "}
            {variant.stockQuantity}
          </p>
          <span
            className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-medium ${
              variant.isActive
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            {variant.isActive
              ? t.admin.products.active
              : t.admin.products.inactive}
          </span>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setSku(variant.sku);
              setSize(variant.size ?? "");
              setColor(variant.color ?? "");
              setPrice(variant.price);
              setStock(String(variant.stockQuantity));
              setImages(variant.images);
              setError(null);
              setIsEditing(!isEditing);
            }}
            disabled={isSaving || uploading}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            {isEditing
              ? t.admin.products.cancelEdit
              : t.admin.products.editVariant}
          </button>
          <button
            type="button"
            onClick={() => void toggleAvailability()}
            disabled={isSaving || uploading}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            {isSaving
              ? t.common.saving
              : variant.isActive
                ? t.admin.products.deactivate
                : t.admin.products.activate}
          </button>
        </div>
      </div>

      {isEditing && (
        <form
          onSubmit={(event) => void save(event)}
          className="space-y-4 border-t border-gray-100 pt-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block font-medium">
                {t.admin.products.skuLabel}
              </span>
              <input
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">
                {t.admin.products.priceVnd}
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">
                {t.admin.products.sizeLabel}
              </span>
              <input
                value={size}
                onChange={(event) => setSize(event.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <span className="mb-1 block font-medium">
                {t.admin.products.colorLabel}
              </span>
              <input
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="text-sm sm:col-span-2">
              <span className="mb-1 block font-medium">
                {t.admin.products.stockQuantity}
              </span>
              <input
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
                required
                className="w-full rounded-md border border-gray-300 px-3 py-2"
              />
              <span className="mt-1 block text-xs text-gray-500">
                {t.admin.products.stockQuantityHelp}
              </span>
            </label>
          </div>
          <ImageUploader uploading={uploading} setUploading={setUploading} disabled={isSaving || uploading} images={images} onChange={setImages} />
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving || uploading}
              className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {isSaving ? t.common.saving : t.admin.products.saveVariant}
            </button>
          </div>
        </form>
      )}
      {!isEditing && error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </article>
  );
}
