import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import ImageUploader from "../../uploads/components/ImageUploader";

export interface ProductVariantFormData {
  size: string;
  color: string;
  sku: string;
  price: number;
  stock: number;
  images: string[];
}

interface ProductVariantFormProps {
  onAdd: (variant: ProductVariantFormData) => boolean | Promise<boolean>;
  disabled?: boolean;
}

export default function ProductVariantForm({
  onAdd,
  disabled = false,
}: ProductVariantFormProps) {
  const { t } = useLanguage();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  async function handleAdd() {
    if (uploading || isAdding || disabled) return;
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    if (
      !sku.trim() ||
      !Number.isSafeInteger(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      setError(t.admin.products.invalidVariantError);
      return;
    }

    setIsAdding(true);
    try {
      const added = await onAdd({
        size,
        color,
        sku: sku.trim(),
        price: numericPrice,
        stock: numericStock,
        images,
      });
      if (!added) {
        setError(t.admin.products.duplicateSkuError);
        return;
      }

      setError(null);
      setSize("");
      setColor("");
      setSku("");
      setPrice("");
      setStock("");
      setImages([]);
    } catch (addError: unknown) {
      setError(
        addError instanceof Error
          ? addError.message
          : t.admin.products.addVariantError,
      );
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="grid gap-4 rounded-control border border-line p-4 sm:grid-cols-2 [&>h3]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
      <h3 className="font-semibold">{t.admin.products.newVariant}</h3>

      <label className="text-sm font-medium">{t.admin.products.sizeLabel}
        <input className="mt-1 w-full rounded-control border border-gray-300 bg-white px-3 py-2 font-normal"
          value={size}
          onChange={(e) => setSize(e.target.value)}
          disabled={disabled || isAdding}
          placeholder={t.admin.products.sizePlaceholder}
        />
      </label>

      <label className="text-sm font-medium">{t.admin.products.colorLabel}
        <input className="mt-1 w-full rounded-control border border-gray-300 bg-white px-3 py-2 font-normal"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          disabled={disabled || isAdding}
        />
      </label>

      <label className="text-sm font-medium">{t.admin.products.skuLabel}
        <input className="mt-1 w-full rounded-control border border-gray-300 bg-white px-3 py-2 font-normal"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </label>

      <label className="text-sm font-medium">{t.admin.products.priceVnd}
        <input className="mt-1 w-full rounded-control border border-gray-300 bg-white px-3 py-2 font-normal"
          type="number"
          min="1"
          step="1"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </label>

      <label className="text-sm font-medium">{t.admin.products.stockInputLabel}
        <input className="mt-1 w-full rounded-control border border-gray-300 bg-white px-3 py-2 font-normal"
          type="number"
          min="0"
          step="1"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </label>

      <ImageUploader uploading={uploading} setUploading={setUploading} disabled={disabled || isAdding} images={images} onChange={setImages} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        className="w-fit rounded-control bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-ink"
        onClick={handleAdd}
        disabled={disabled || isAdding || uploading || !sku.trim() || !price || !stock}
      >
        {isAdding ? t.admin.products.adding : t.admin.products.addVariant}
      </button>
    </div>
  );
}
