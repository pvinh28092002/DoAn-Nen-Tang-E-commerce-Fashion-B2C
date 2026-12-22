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
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  async function handleAdd() {
    if (isAdding || disabled) return;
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
    <div className="space-y-4 rounded-lg border p-4">
      <h3 className="font-semibold">{t.admin.products.newVariant}</h3>

      <div>
        <label>{t.admin.products.sizeLabel}</label>
        <input
          value={size}
          onChange={(e) => setSize(e.target.value)}
          disabled={disabled || isAdding}
          placeholder={t.admin.products.sizePlaceholder}
        />
      </div>

      <div>
        <label>{t.admin.products.colorLabel}</label>
        <input
          value={color}
          onChange={(e) => setColor(e.target.value)}
          disabled={disabled || isAdding}
        />
      </div>

      <div>
        <label>{t.admin.products.skuLabel}</label>
        <input
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </div>

      <div>
        <label>{t.admin.products.priceVnd}</label>
        <input
          type="number"
          min="0.01"
          step="1"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </div>

      <div>
        <label>{t.admin.products.stockInputLabel}</label>
        <input
          type="number"
          min="0"
          step="1"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          required
          disabled={disabled || isAdding}
        />
      </div>

      <ImageUploader images={images} onChange={setImages} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={disabled || isAdding || !sku.trim() || !price || !stock}
      >
        {isAdding ? t.admin.products.adding : t.admin.products.addVariant}
      </button>
    </div>
  );
}
