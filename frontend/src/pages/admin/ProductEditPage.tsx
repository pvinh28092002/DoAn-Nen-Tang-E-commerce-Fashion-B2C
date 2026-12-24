import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useLanguage } from "../../context/LanguageContext";
import ProductCoverPicker from "../../features/products/components/ProductCoverPicker";
import ProductInformationForm from "../../features/products/components/ProductInformationForm";
import ProductVariantEditor from "../../features/products/components/ProductVariantEditor";
import ProductVariantForm, {
  type ProductVariantFormData,
} from "../../features/products/components/ProductVariantForm";
import {
  createProductVariant,
  getProductByIdAdmin,
  updateProduct,
  updateProductVariant,
} from "../../features/products/api";
import { getCategories } from "../../features/categories/api";
import type { Category } from "../../features/categories/types";
import type {
  UpdateProductInput,
  Product,
  UpdateProductVariantInput,
} from "../../features/products/types";

export default function ProductEditPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedProductId, setLoadedProductId] = useState<string | undefined>();
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!productId) throw new Error("__MISSING_ID__");
    const [productData, categoryData] = await Promise.all([
      getProductByIdAdmin(productId),
      getCategories(),
    ]);
    setProduct(productData);
    setCategories(categoryData);
  }, [productId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      productId
        ? getProductByIdAdmin(productId)
        : Promise.reject(new Error("__MISSING_ID__")),
      getCategories(),
    ])
      .then(([productData, categoryData]) => {
        if (active) {
          setProduct(productData);
          setCategories(categoryData);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : "__FALLBACK__",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadedProductId(productId);
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [productId]);

  async function handleProductSave(input: UpdateProductInput) {
    if (!product) return;
    setError(null);
    setNotice(null);
    setIsSavingProduct(true);
    try {
      const updated = await updateProduct(product.id, input);
      setProduct((current) => (current ? { ...current, ...updated } : current));
      setNotice(t.admin.products.productSaved);
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : t.admin.products.productSaveError,
      );
    } finally {
      setIsSavingProduct(false);
    }
  }

  async function handleVariantSave(
    id: string,
    input: UpdateProductVariantInput,
  ) {
    const updated = await updateProductVariant(id, input);
    setProduct((current) =>
      current
        ? {
            ...current,
            variants: current.variants.map((variant) =>
              variant.id === id ? updated : variant,
            ),
          }
        : current,
    );
    setNotice(t.admin.products.variantUpdated);
    setError(null);
  }

  async function handleAddVariant(
    input: ProductVariantFormData,
  ): Promise<boolean> {
    if (!product) return false;
    const created = await createProductVariant({
      productId: product.id,
      sku: input.sku,
      size: input.size || undefined,
      color: input.color || undefined,
      price: input.price,
      stock: input.stock,
      images: input.images,
    });
    setProduct((current) =>
      current
        ? { ...current, variants: [...current.variants, created] }
        : current,
    );
    setNotice(t.admin.products.variantAdded);
    setError(null);
    return true;
  }

  const displayError =
    error === "__MISSING_ID__"
      ? t.admin.products.missingProductId
      : error === "__FALLBACK__"
        ? t.admin.products.loadProductError
        : error;

  if (isLoading || loadedProductId !== productId) {
    return (
      <p className="p-6 text-sm text-gray-500" role="status">
        {t.admin.products.loadingProduct}
      </p>
    );
  }

  if (displayError && !product) {
    return (
      <section className="space-y-4 p-6">
        <Link to="/admin/products" className="text-sm underline">
          {t.admin.products.backToProductsLink}
        </Link>
        <p
          role="alert"
          className="rounded-md bg-red-50 p-4 text-sm text-red-700"
        >
          {displayError}
        </p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            void loadProduct()
              .catch((loadError: unknown) =>
                setError(
                  loadError instanceof Error
                    ? loadError.message
                    : "__FALLBACK__",
                ),
              )
              .finally(() => setIsLoading(false));
          }}
          className="rounded-md border px-4 py-2 text-sm"
        >
          {t.common.tryAgain}
        </button>
      </section>
    );
  }

  if (!product) return null;

  return (
    <section className="space-y-8">
      <header>
        <Link
          to="/admin/products"
          className="text-sm text-gray-500 hover:text-black"
        >
          {t.admin.products.backToProducts}
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">
              {t.admin.products.editTitle}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {t.admin.products.editSubtitle}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-sm font-medium ${
              product.status === "ACTIVE"
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            {t.status.product[product.status]}
          </span>
        </div>
      </header>

      {(displayError || notice) && (
        <p
          role={displayError ? "alert" : "status"}
          className={`rounded-md p-3 text-sm ${
            displayError
              ? "bg-red-50 text-red-700"
              : "bg-green-50 text-green-700"
          }`}
        >
          {displayError ?? notice}
        </p>
      )}

      <section className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="mb-5 text-lg font-semibold">
          {t.admin.products.productInfoHeading}
        </h2>
        <ProductInformationForm
          key={product.id}
          categories={categories}
          initialValue={{
            name: product.name,
            slug: product.slug,
            categoryId: product.categoryId,
            description: product.description ?? "",
            status: product.status,
          }}
          onSubmit={handleProductSave}
          onCancel={() => navigate("/admin/products")}
          isSubmitting={isSavingProduct}
          submitLabel={t.admin.products.saveProduct}
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            {t.admin.products.variantsAndStock}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {t.admin.products.variantsAndStockSubtitle}
          </p>
        </div>

        <ProductCoverPicker
          variants={product.variants.filter(variant => variant.isActive)}
          value={product.coverImage}
          onChange={coverImage => void handleProductSave({ coverImage })}
          disabled={isSavingProduct}
        />

        {product.variants.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-500">
            {t.admin.products.noVariants}.
          </p>
        ) : (
          <div className="space-y-3">
            {product.variants.map((variant) => (
              <ProductVariantEditor
                key={variant.id}
                variant={variant}
                onSave={handleVariantSave}
              />
            ))}
          </div>
        )}

        <div className="rounded-lg border border-gray-200 bg-white p-5 sm:p-6">
          <h3 className="mb-4 font-semibold">
            {t.admin.products.addVariantHeading}
          </h3>
          <ProductVariantForm onAdd={handleAddVariant} />
        </div>
      </section>
    </section>
  );
}
