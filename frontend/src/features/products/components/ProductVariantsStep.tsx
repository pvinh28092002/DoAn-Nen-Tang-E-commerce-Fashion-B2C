import { useRef, useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import ProductVariantForm, {
  type ProductVariantFormData,
} from "./ProductVariantForm";

export interface ProductVariantDraft extends ProductVariantFormData {
  clientId: string;
}

interface ProductVariantsStepProps {
  onChange: (variants: ProductVariantDraft[]) => void;
  onBack: () => void;
  onSkip: () => void;
  onCreate: (variants: ProductVariantDraft[]) => void;
  isSubmitting: boolean;
  savedVariantIds: Set<string>;
}

export default function ProductVariantsStep({
  onChange,
  onBack,
  onSkip,
  onCreate,
  isSubmitting,
  savedVariantIds,
}: ProductVariantsStepProps) {
  const { t, dateLocale } = useLanguage();
  const [variants, setVariants] = useState<ProductVariantDraft[]>([]);
  const nextId = useRef(1);

  function addVariant(variant: ProductVariantFormData): boolean {
    if (
      variants.some(
        (item) =>
          item.sku.trim().toLowerCase() === variant.sku.trim().toLowerCase(),
      )
    ) {
      return false;
    }

    const updated = [
      ...variants,
      { ...variant, clientId: `variant-${nextId.current++}` },
    ];
    setVariants(updated);
    onChange(updated);
    return true;
  }

  function removeVariant(clientId: string) {
    if (savedVariantIds.has(clientId)) return;
    const updated = variants.filter((variant) => variant.clientId !== clientId);
    setVariants(updated);
    onChange(updated);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-900">
        {t.admin.products.variantsSavedBanner}
      </div>

      <section aria-labelledby="added-variants-heading" className="space-y-3">
        <h3 id="added-variants-heading" className="font-medium">
          {t.admin.products.addedVariants(variants.length)}
        </h3>
        {variants.length === 0 ? (
          <p className="text-sm text-gray-500">
            {t.admin.products.noVariantsYet}
          </p>
        ) : (
          variants.map((variant) => {
            const saved = savedVariantIds.has(variant.clientId);
            return (
              <div
                key={variant.clientId}
                className="flex items-center justify-between gap-4 rounded-md border p-3"
              >
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    {variant.size || t.admin.products.noSize} /{" "}
                    {variant.color || t.admin.products.noColor}
                  </p>
                  <p className="break-all text-gray-600">SKU: {variant.sku}</p>
                  <p className="text-gray-600">
                    {variant.price.toLocaleString(dateLocale)} VND ·{" "}
                    {t.admin.products.stockLabel}: {variant.stock} ·{" "}
                    {t.admin.products.imagesCount(variant.images.length)}
                  </p>
                  {saved && (
                    <p className="text-xs font-medium text-green-700">
                      {t.admin.products.saved}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeVariant(variant.clientId)}
                  disabled={isSubmitting || saved}
                  className="shrink-0 text-sm text-red-700 hover:underline disabled:opacity-50"
                >
                  {t.common.remove}
                </button>
              </div>
            );
          })
        )}
      </section>

      <ProductVariantForm onAdd={addVariant} disabled={isSubmitting} />

      <div className="flex flex-wrap justify-between gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onBack}
          disabled={isSubmitting}
          className="rounded-md border px-4 py-2 text-sm disabled:opacity-50"
        >
          {t.common.back}
        </button>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onSkip}
            disabled={isSubmitting}
            className="rounded-md border px-4 py-2 text-sm disabled:opacity-50"
          >
            {t.admin.products.skipForNow}
          </button>
          <button
            type="button"
            onClick={() => onCreate(variants)}
            disabled={isSubmitting || variants.length === 0}
            className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {isSubmitting
              ? t.admin.products.creating
              : t.admin.products.createProduct}
          </button>
        </div>
      </div>
    </div>
  );
}
