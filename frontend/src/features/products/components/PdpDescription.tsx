import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext";
import type { Product } from "../types";
import { formatPrice } from "../utils";
import { createCartItem } from "../../carts/api";

interface ProductCardProps {
  product: Product;
}

const ProductSelector: React.FC<ProductCardProps> = ({ product }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedColor, setSelectedColor] = useState<string | null>(() => {
    const firstAvailable = product.variants.find(
      (variant) => variant.isActive && variant.stockQuantity > 0,
    );
    return firstAvailable?.color ?? null;
  });
  const [selectedSize, setSelectedSize] = useState<string | null>(() => {
    const firstAvailable = product.variants.find(
      (variant) => variant.isActive && variant.stockQuantity > 0,
    );
    return firstAvailable?.size ?? null;
  });

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // 1. Get colors that have at least one in-stock active variant.
  const availableColors = Array.from(
    new Set(
      product.variants
        .filter((variant) => variant.isActive && variant.stockQuantity > 0)
        .map((variant) => variant.color)
        .filter((color): color is string => Boolean(color)),
    ),
  );

  // 2. Get sizes that are in stock for the selected color.
  const availableSizes = Array.from(
    new Set(
      product.variants
        .filter((variant) => variant.color === selectedColor)
        .filter((variant) => variant.isActive)
        .filter((variant) => variant.stockQuantity > 0)
        .map((variant) => variant.size)
        .filter((size): size is string => Boolean(size)),
    ),
  );

  // 3. Find the matching variant.
  const activeVariant = product.variants.find(
    (variant) =>
      variant.color === selectedColor &&
      variant.size === selectedSize &&
      variant.isActive &&
      variant.stockQuantity > 0,
  );

  function handleColorChange(color: string) {
    const firstAvailableVariant = product.variants.find(
      (variant) =>
        variant.color === color && variant.isActive && variant.stockQuantity > 0,
    );

    setSelectedColor(color);
    setSelectedSize(firstAvailableVariant?.size ?? null);

    setError(null);
    setIsSuccess(false);
  }

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }

    if (!activeVariant) {
      setError("Please select an available option.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      setIsSuccess(false);

      await createCartItem({
        variantId: activeVariant.id,
        quantity: 1,
      });

      setIsSuccess(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not add item to cart.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectionLabel = activeVariant
    ? [activeVariant.color, activeVariant.size].filter(Boolean).join(" / ") ||
      activeVariant.sku
    : null;

  return (
    <div className="mt-6 space-y-6">
      {/* Price */}
      <p className="text-lg font-medium text-[#20201e]">
        {activeVariant
          ? formatPrice(activeVariant.price)
          : "Currently unavailable"}
      </p>

      {/* Colors */}
      {availableColors.length > 0 && (
        <div>
          <span className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
            Color
          </span>

          <div className="flex flex-wrap gap-2">
            {availableColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => handleColorChange(color)}
                aria-pressed={selectedColor === color}
                className={`border px-4 py-2 text-sm transition ${
                  selectedColor === color
                    ? "border-[#20201e] bg-[#20201e] text-white"
                    : "border-neutral-200 bg-white text-[#20201e] hover:border-[#20201e]"
                }`}
              >
                {color}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sizes */}
      {availableSizes.length > 0 && (
        <div>
          <span className="mb-2.5 block text-xs font-semibold uppercase tracking-[0.12em] text-neutral-500">
            Size
          </span>

          <div className="flex flex-wrap gap-2">
            {availableSizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setSelectedSize(size);
                  setError(null);
                  setIsSuccess(false);
                }}
                aria-pressed={selectedSize === size}
                className={`border px-4 py-2 text-sm transition ${
                  selectedSize === size
                    ? "border-[#20201e] bg-[#20201e] text-white"
                    : "border-neutral-200 bg-white text-[#20201e] hover:border-[#20201e]"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Current selection */}
      <div className="text-sm text-neutral-500">
        {selectionLabel ? (
          <p>
            Selected:{" "}
            <span className="font-medium text-[#20201e]">{selectionLabel}</span>
          </p>
        ) : (
          <p>Out of stock.</p>
        )}
      </div>

      {/* Add to cart */}
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          disabled={isSubmitting || !activeVariant}
          onClick={handleAddToCart}
          className="min-h-12 bg-[#20201e] px-8 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting
            ? "Adding to cart..."
            : isSuccess
              ? "Added ✓"
              : "Add to cart"}
        </button>

        {isSuccess && (
          <Link
            to="/cart"
            className="text-sm font-medium underline underline-offset-4 transition hover:text-neutral-500"
          >
            View cart →
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

export default function PdpDetail({ product }: ProductCardProps) {
  const { name, description } = product;

  return (
    <div className="product-detail">
      <h1 className="font-display text-3xl font-semibold tracking-[-0.04em]">
        {name}
      </h1>
      {description && (
        <p className="mt-3 text-sm leading-6 text-neutral-500">{description}</p>
      )}
      <ProductSelector product={product} />
    </div>
  );
}
