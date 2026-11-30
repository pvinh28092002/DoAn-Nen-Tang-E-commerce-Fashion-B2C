import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../context/LanguageContext";
import type { Product } from "../types";
import { formatPrice } from "../utils";
import { createCartItem } from "../../carts/api";

interface PdpDetailProps {
  product: Product;
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];

function normalizeOption(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function sortSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const idxA = SIZE_ORDER.indexOf(a.toUpperCase());
    const idxB = SIZE_ORDER.indexOf(b.toUpperCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

const ProductSelector: React.FC<PdpDetailProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const activeVariants = useMemo(
    () => product.variants.filter((variant) => variant.isActive),
    [product.variants],
  );

  const allColors = useMemo(
    () =>
      Array.from(
        new Set(
          activeVariants
            .map((variant) => normalizeOption(variant.color))
            .filter((color): color is string => color !== null),
        ),
      ),
    [activeVariants],
  );

  const allSizes = useMemo(
    () =>
      sortSizes(
        Array.from(
          new Set(
            activeVariants
              .map((variant) => normalizeOption(variant.size))
              .filter((size): size is string => size !== null),
          ),
        ),
      ),
    [activeVariants],
  );

  const [selectedColor, setSelectedColor] = useState<string | null>(() => {
    const firstAvailable =
      activeVariants.find((variant) => variant.stockQuantity > 0) ??
      activeVariants[0];
    return normalizeOption(firstAvailable?.color);
  });

  const [selectedSize, setSelectedSize] = useState<string | null>(() => {
    const firstAvailable =
      activeVariants.find((variant) => variant.stockQuantity > 0) ??
      activeVariants[0];
    return normalizeOption(firstAvailable?.size);
  });

  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const hasColorDimension = allColors.length > 0;
  const hasSizeDimension = allSizes.length > 0;

  function isColorAvailable(color: string): boolean {
    return activeVariants.some(
      (variant) =>
        normalizeOption(variant.color) === color && variant.stockQuantity > 0,
    );
  }

  function isSizeAvailableForColor(size: string): boolean {
    return activeVariants.some(
      (variant) =>
        (!hasColorDimension ||
          normalizeOption(variant.color) === selectedColor) &&
        normalizeOption(variant.size) === size &&
        variant.stockQuantity > 0,
    );
  }

  const activeVariant = activeVariants.find(
    (variant) =>
      (!hasColorDimension ||
        normalizeOption(variant.color) === selectedColor) &&
      (!hasSizeDimension || normalizeOption(variant.size) === selectedSize) &&
      variant.stockQuantity > 0,
  );

  const fallbackPrice = useMemo(() => {
    const inStockPrices = activeVariants
      .filter((variant) => variant.stockQuantity > 0)
      .map((variant) => Number(variant.price))
      .filter((price) => Number.isFinite(price) && price >= 0);

    if (inStockPrices.length > 0) {
      return Math.min(...inStockPrices);
    }

    const allPrices = activeVariants
      .map((variant) => Number(variant.price))
      .filter((price) => Number.isFinite(price) && price >= 0);

    return allPrices.length > 0 ? Math.min(...allPrices) : null;
  }, [activeVariants]);

  const displayPrice = activeVariant
    ? formatPrice(activeVariant.price)
    : fallbackPrice !== null
      ? formatPrice(fallbackPrice)
      : t.plp.currentlyUnavailable;

  function handleColorChange(color: string) {
    const firstAvailableVariant = activeVariants.find(
      (variant) =>
        normalizeOption(variant.color) === color && variant.stockQuantity > 0,
    );

    setSelectedColor(color);
    if (firstAvailableVariant) {
      setSelectedSize(normalizeOption(firstAvailableVariant.size));
    }
    setQuantity(1);
    setError(null);
    setIsSuccess(false);
  }

  function handleSizeChange(size: string) {
    setSelectedSize(size);
    setQuantity(1);
    setError(null);
    setIsSuccess(false);
  }

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }

    if (!activeVariant) {
      setError(t.pdp.selectOptionError);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      setIsSuccess(false);

      await createCartItem({
        variantId: activeVariant.id,
        quantity,
      });

      setIsSuccess(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t.pdp.addToCartError,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const maxQuantity = activeVariant?.stockQuantity ?? 1;

  return (
    <div className="space-y-6">
      {/* Price */}
      <p className="text-lg font-medium text-[#20201e]">{displayPrice}</p>

      {/* Colors */}
      {hasColorDimension && (
        <div>
          <span className="mb-2.5 block text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">
            {t.pdp.color}:{" "}
            <span className="text-[#20201e]">{selectedColor ?? "—"}</span>
          </span>

          <div className="flex flex-wrap gap-2">
            {allColors.map((color) => {
              const available = isColorAvailable(color);
              const isSelected = selectedColor === color;

              return (
                <button
                  key={color}
                  type="button"
                  disabled={!available}
                  onClick={() => handleColorChange(color)}
                  aria-pressed={isSelected}
                  className={`border px-4 py-2 text-sm transition ${
                    !available
                      ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                      : isSelected
                        ? "border-[#20201e] bg-[#20201e] text-white"
                        : "border-neutral-300 bg-white text-[#20201e] hover:border-[#20201e]"
                  }`}
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sizes */}
      {hasSizeDimension && (
        <div>
          <span className="mb-2.5 block text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">
            {t.pdp.size}:{" "}
            <span className="text-[#20201e]">{selectedSize ?? "—"}</span>
          </span>

          <div className="flex flex-wrap gap-2">
            {allSizes.map((size) => {
              const available = isSizeAvailableForColor(size);
              const isSelected = selectedSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  disabled={!available}
                  onClick={() => handleSizeChange(size)}
                  aria-pressed={isSelected}
                  className={`min-w-12 border px-4 py-2 text-sm transition ${
                    !available
                      ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-300 line-through"
                      : isSelected
                        ? "border-[#20201e] bg-[#20201e] text-white"
                        : "border-neutral-300 bg-white text-[#20201e] hover:border-[#20201e]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Quantity & Add to Cart */}
      <div className="space-y-3 pt-2">
        <div className="flex items-stretch gap-3">
          <div className="inline-flex items-center border border-neutral-300">
            <button
              type="button"
              aria-label={t.pdp.decreaseQuantity}
              disabled={!activeVariant || quantity <= 1 || isSubmitting}
              onClick={() => {
                setQuantity((prev) => Math.max(1, prev - 1));
                setIsSuccess(false);
              }}
              className="h-12 w-10 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              −
            </button>

            <span
              aria-label={t.orders.quantityLabel(quantity)}
              className="flex h-12 w-10 items-center justify-center text-sm font-medium text-[#20201e]"
            >
              {quantity}
            </span>

            <button
              type="button"
              aria-label={t.pdp.increaseQuantity}
              disabled={
                !activeVariant || quantity >= maxQuantity || isSubmitting
              }
              onClick={() => {
                setQuantity((prev) => Math.min(maxQuantity, prev + 1));
                setIsSuccess(false);
              }}
              className="h-12 w-10 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={isSubmitting || !activeVariant}
            onClick={() => void handleAddToCart()}
            className="min-h-12 flex-1 bg-[#20201e] px-6 py-3 text-sm font-medium uppercase tracking-[0.08em] text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? t.pdp.adding
              : !activeVariant
                ? t.pdp.outOfStock
                : isSuccess
                  ? t.pdp.added
                  : t.pdp.addToCart}
          </button>
        </div>

        {isSuccess && (
          <div className="flex items-center justify-between border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm">
            <span className="text-neutral-700">{t.pdp.addedMessage}</span>
            <Link
              to="/cart"
              className="font-medium text-[#20201e] underline underline-offset-4 transition hover:text-neutral-500"
            >
              {t.pdp.viewCart}
            </Link>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

export default function PdpDetail({ product }: PdpDetailProps) {
  const { t } = useLanguage();
  const paragraphs = (product.description ?? "")
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#20201e] md:text-3xl">
        {product.name}
      </h1>

      <ProductSelector product={product} />

      {paragraphs.length > 0 && (
        <div className="space-y-3 border-t border-neutral-200 pt-6">
          <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-neutral-500">
            {t.pdp.description}
          </h2>
          <div className="space-y-3 text-sm leading-6 text-neutral-600">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
