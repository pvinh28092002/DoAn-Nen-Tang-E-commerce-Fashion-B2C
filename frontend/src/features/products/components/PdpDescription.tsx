import ProductImageGallery from "./ProductImageGallery";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext";
import { useLanguage } from "../../../context/LanguageContext";
import type { Product } from "../types";
import { formatPrice, getProductImages } from "../utils";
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

export default function PdpDetail({ product }: PdpDetailProps) {
  const { isAuthenticated, loading, sessionError } = useAuth();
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
    const available = activeVariants.filter(
      variant => normalizeOption(variant.color) === color && variant.stockQuantity > 0,
    );
    const firstAvailableVariant =
      available.find(variant => normalizeOption(variant.size) === selectedSize) ?? available[0];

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
    if (sessionError) {
      setError(t.auth.loadAccountError);
      return;
    }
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

  const images = getProductImages(activeVariants, activeVariant);
  const single = images.length < 2;
  const paragraphs = (product.description ?? "").split(/\r?\n+/).map(line => line.trim()).filter(Boolean);

  return (
    <div className={`grid grid-cols-1 gap-7 md:grid-cols-[3fr_2fr] lg:gap-10 ${single ? "mx-auto max-w-7xl" : ""}`}>
      <div className="min-w-0">
        <ProductImageGallery key={JSON.stringify(images)} images={images} productName={product.name} />
      </div>
      <div className={`min-w-0 space-y-6 md:sticky md:top-36 md:max-h-[calc(100dvh-10rem)] md:self-start md:overflow-y-auto lg:top-24 lg:max-h-[calc(100dvh-7rem)] ${single ? "md:pt-5" : ""}`}>
        <div className="border-b border-line pb-5">
          <h1 className="font-display text-2xl font-semibold tracking-tight lg:text-3xl">{product.name}</h1>
          <p className="mt-2 text-lg tabular-nums" aria-live="polite">{displayPrice}</p>
        </div>
        {hasColorDimension && (
          <div>
            <span className="mb-2.5 block text-sm font-medium text-muted">
              {t.pdp.color}:{" "}
              <span className="text-ink">{selectedColor ?? "—"}</span>
            </span>

            <div className="flex flex-wrap gap-2">
              {allColors.map((color) => {
                const available = isColorAvailable(color);
                const isSelected = selectedColor === color;

                return (
                  <button
                    key={color}
                    type="button"
                    disabled={!available || isSubmitting}
                    onClick={() => handleColorChange(color)}
                    aria-pressed={isSelected}
                    className={`min-h-11 border px-4 py-2 text-sm transition ${
                      !available
                        ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-600 line-through"
                        : isSelected
                          ? "border-ink bg-ink text-white"
                          : "border-neutral-300 bg-white text-ink hover:border-ink"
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
            <span className="mb-2.5 block text-sm font-medium text-muted">
              {t.pdp.size}:{" "}
              <span className="text-ink">{selectedSize ?? "—"}</span>
            </span>

            <div className="flex flex-wrap gap-2">
              {allSizes.map((size) => {
                const available = isSizeAvailableForColor(size);
                const isSelected = selectedSize === size;

                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available || isSubmitting}
                    onClick={() => handleSizeChange(size)}
                    aria-pressed={isSelected}
                    className={`min-w-12 min-h-11 border px-4 py-2 text-sm transition ${
                      !available
                        ? "cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-600 line-through"
                        : isSelected
                          ? "border-ink bg-ink text-white"
                          : "border-neutral-300 bg-white text-ink hover:border-ink"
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
          <p className="text-sm text-muted" aria-live="polite">
            {!activeVariant ? t.pdp.outOfStock : maxQuantity <= 10 ? t.pdp.lowStock : t.pdp.available}
          </p>
          <div className="flex flex-wrap items-stretch gap-3">
            <div className="inline-flex items-center border border-neutral-300">
              <button
                type="button"
                aria-label={t.pdp.decreaseQuantity}
                disabled={!activeVariant || quantity <= 1 || isSubmitting}
                onClick={() => {
                  setError(null);
                  setQuantity((prev) => Math.max(1, prev - 1));
                  setIsSuccess(false);
                }}
                className="h-12 w-11 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                −
              </button>

              <span
                aria-label={t.orders.quantityLabel(quantity)}
                className="flex h-12 w-11 items-center justify-center text-sm font-medium text-ink"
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
                  setError(null);
                  setQuantity((prev) => Math.min(maxQuantity, prev + 1));
                  setIsSuccess(false);
                }}
                className="h-12 w-11 text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={loading || isSubmitting || !activeVariant}
              onClick={() => void handleAddToCart()}
              className="min-h-12 flex-1 basis-40 bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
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
            <div role="status" className="flex items-center justify-between gap-3 text-success bg-surface px-4 py-2.5 text-sm">
              <span className="text-neutral-700">{t.pdp.addedMessage}</span>
              <Link
                to="/cart"
                className="font-medium text-ink underline underline-offset-4 transition hover:text-neutral-500"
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
        {paragraphs.length > 0 && (
          <div className="space-y-3 border-t border-neutral-200 pt-6">
            <h2 className="text-base font-medium">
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
    </div>
  );
}
