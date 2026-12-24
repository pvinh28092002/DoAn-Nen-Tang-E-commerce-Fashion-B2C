import Dialog from "../../../components/Dialog";
import { useState } from "react";
import { useLanguage } from "../../../context/LanguageContext";
import type { Category } from "../../categories/types";
import {
  createProduct,
  createProductVariant,
  getProductVariantBySku,
  updateProduct,
} from "../api";
import type { CreateProductInput, ProductVariant } from "../types";
import ProductCoverPicker from "./ProductCoverPicker";
import ProductInformationForm from "./ProductInformationForm";
import ProductVariantsStep, {
  type ProductVariantDraft,
} from "./ProductVariantsStep";

interface ProductCreationModalProps {
  categories: Category[];
  onClose: (productWasCreated: boolean) => void;
}

function variantMatchesDraft(
  saved: ProductVariant,
  productId: string,
  draft: ProductVariantDraft,
) {
  return (
    saved.productId === productId &&
    saved.sku.trim().toLowerCase() === draft.sku.trim().toLowerCase() &&
    Number(saved.price) === draft.price &&
    saved.stockQuantity === draft.stock &&
    saved.size === (draft.size || null) &&
    saved.color === (draft.color || null) &&
    saved.images.length === draft.images.length &&
    saved.images.every((image, index) => image === draft.images[index])
  );
}

export default function ProductCreationModal({
  categories,
  onClose,
}: ProductCreationModalProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<1 | 2>(1);
  const [productId, setProductId] = useState<string | null>(null);
  const [productInput, setProductInput] = useState<CreateProductInput | null>(
    null,
  );
  const [variants, setVariants] = useState<ProductVariantDraft[]>([]);
  const [cover, setCover] = useState<string | null>(null);
  const [savedVariantIds, setSavedVariantIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function closeModal() {
    const unsavedVariants = variants.filter(
      (variant) => !savedVariantIds.has(variant.clientId),
    );
    if (productId && unsavedVariants.length > 0) {
      const confirmed = window.confirm(
        t.admin.products.unsavedVariantsConfirm,
      );
      if (!confirmed) return;
    }
    onClose(productId !== null);
  }

  async function handleProductSubmit(input: CreateProductInput) {
    setError(null);
    setIsSubmitting(true);
    try {
      if (productId) {
        await updateProduct(productId, input);
      } else {
        const product = await createProduct(input);
        setProductId(product.id);
      }
      setProductInput(input);
      setStep(2);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : t.admin.products.saveProductError,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCreateVariants(drafts: ProductVariantDraft[]) {
    if (!productId) return;
    setError(null);
    setIsSubmitting(true);
    const savedIds = new Set(savedVariantIds);
    try {
      for (const variant of drafts) {
        if (savedIds.has(variant.clientId)) continue;

        const payload = {
          productId,
          sku: variant.sku,
          size: variant.size || undefined,
          color: variant.color || undefined,
          price: variant.price,
          stock: variant.stock,
          images: variant.images,
        };

        try {
          await createProductVariant(payload);
        } catch (createError) {
          // A response can be lost after the server commits. Reconcile by the unique SKU before retrying.
          let existing: ProductVariant | null = null;
          try {
            existing = await getProductVariantBySku(variant.sku);
          } catch {
            // Keep the original create error when the lookup also fails.
          }
          if (!existing || !variantMatchesDraft(existing, productId, variant)) {
            const message =
              createError instanceof Error
                ? createError.message
                : t.admin.products.saveVariantsError;
            throw new Error(
              t.admin.products.variantSavePrefix(variant.sku, message),
              { cause: createError },
            );
          }
        }

        savedIds.add(variant.clientId);
        setSavedVariantIds(new Set(savedIds));
      }

      if (cover && drafts.some(variant => variant.images.includes(cover))) {
        await updateProduct(productId, { coverImage: cover });
      }
      onClose(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : t.admin.products.saveVariantsError,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      label={t.admin.products.createTitle}
      onDismiss={() => { if (!isSubmitting) closeModal(); }}
      className="fixed inset-0 flex items-center justify-center bg-black/50 p-3 sm:p-5"
    >
      <section
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-panel sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="product-modal-title" className="text-xl font-semibold">
              {t.admin.products.createTitle}
            </h2>
            <ol
              aria-label={t.admin.products.createTitle}
              className="mt-4 grid grid-cols-2 gap-2 text-sm"
            >
              <li
                aria-current={step === 1 ? "step" : undefined}
                className={`rounded-md px-3 py-2 ${step === 1 ? "bg-black text-white" : "bg-gray-100 text-gray-600"}`}
              >
                <span className="font-medium">{t.admin.products.step1}</span>
                <span className="ml-2">{t.admin.products.step1Label}</span>
              </li>
              <li
                aria-current={step === 2 ? "step" : undefined}
                className={`rounded-md px-3 py-2 ${step === 2 ? "bg-black text-white" : "bg-gray-100 text-gray-600"}`}
              >
                <span className="font-medium">{t.admin.products.step2}</span>
                <span className="ml-2">{t.admin.products.step2Label}</span>
              </li>
            </ol>
          </div>
          <button
            type="button"
            aria-label={t.admin.products.closeCreation}
            onClick={closeModal}
            disabled={isSubmitting}
            className="rounded-md px-2 py-1 text-xl leading-none text-gray-500 hover:bg-gray-100 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div hidden={step !== 1}>
          <ProductInformationForm
            key={productId ?? "new-product"}
            categories={categories}
            initialValue={productInput ?? undefined}
            onSubmit={handleProductSubmit}
            onCancel={closeModal}
            isSubmitting={isSubmitting}
            submitLabel={
              productId
                ? t.admin.products.saveAndContinue
                : t.admin.products.nextVariants
            }
          />
        </div>

        <div hidden={step !== 2}>
          <ProductCoverPicker
            variants={variants}
            value={cover}
            onChange={setCover}
            disabled={isSubmitting}
          />
          <ProductVariantsStep
            onChange={setVariants}
            onBack={() => {
              setError(null);
              setStep(1);
            }}
            onSkip={closeModal}
            onCreate={(drafts) => {
              void handleCreateVariants(drafts);
            }}
            isSubmitting={isSubmitting}
            savedVariantIds={savedVariantIds}
          />
        </div>
      </section>
    </Dialog>
  );
}
