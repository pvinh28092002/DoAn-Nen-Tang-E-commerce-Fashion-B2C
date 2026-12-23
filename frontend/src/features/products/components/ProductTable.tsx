import { useLanguage } from "../../../context/LanguageContext";
import type { Product } from "../types";
import type { Category } from "../../categories/types";
import { formatPrice } from "../../../lib/format-price";

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  onEdit: (product: Product) => void;
}

export default function ProductTable({
  products,
  categories,
  onEdit,
}: ProductTableProps) {
  const { t } = useLanguage();

  const getCategoryName = (categoryId: string) => {
    return (
      categories.find((category) => category.id === categoryId)?.name ??
      t.common.unknown
    );
  };

  const getPriceRange = (product: Product) => {
    if (product.variants.length === 0) return t.admin.products.noVariants;

    const prices = product.variants.map((variant) => Number(variant.price));

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    if (minPrice === maxPrice) return formatPrice(minPrice);

    return `${formatPrice(minPrice)} - ${formatPrice(maxPrice)}`;
  };

  const getTotalStock = (product: Product) => {
    return product.variants.reduce(
      (total, variant) => total + variant.stockQuantity,
      0,
    );
  };

  if (products.length === 0) {
    return (
      <p className="py-8 text-center text-gray-500">
        {t.admin.products.noProductsFound}
      </p>
    );
  }

  return (
    <div className="relative overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full min-w-3xl text-left text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th scope="col" className="px-4 py-3">{t.admin.products.colProduct}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colCategory}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colVariants}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colPrice}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colStock}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colStatus}</th>
            <th scope="col" className="px-4 py-3">{t.admin.products.colActions}</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-200">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <p className="font-medium text-gray-900">{product.name}</p>
                <p className="text-xs text-gray-500">{product.slug}</p>
              </td>

              <td className="px-4 py-3">
                {getCategoryName(product.categoryId)}
              </td>

              <td className="px-4 py-3">{product.variants.length}</td>

              <td className="whitespace-nowrap px-4 py-3">
                {getPriceRange(product)}
              </td>

              <td className="px-4 py-3">{getTotalStock(product)}</td>

              <td className="px-4 py-3">
                <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-medium">
                  {t.status.product[product.status]}
                </span>
              </td>

              <td className="px-4 py-3">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="text-blue-600 hover:underline"
                  >
                    {t.common.edit}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
