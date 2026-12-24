import { Link } from "react-router";
import Thumbnail from "../../admin/components/Thumbnail";
import { useLanguage } from "../../../context/LanguageContext";
import type { Category } from "../types";

interface CategoryTableProps {
  categories: (Category & { depth: number })[];
  submitting: boolean;
  parentCategories?: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export default function CategoryTable({
  categories,
  parentCategories = categories,
  submitting,
  onEdit,
  onDelete,
}: CategoryTableProps) {
  const { t } = useLanguage();

  const getParentName = (parentId: string | null) => {
    if (!parentId) return t.admin.categories.rootCategory;

    return (
      parentCategories.find((category) => category.id === parentId)?.name ??
      t.common.unknown
    );
  };

  return (
    <div className="admin-table">
      <table className="w-full min-w-2xl text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
          <tr>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.categories.colCategory}
            </th>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.layout.products}
            </th>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.categories.colParent}
            </th>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.categories.colDescription}
            </th>
            <th scope="col" className="px-5 py-4 text-right font-medium">
              {t.admin.categories.colActions}
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {categories.map((category) => (
            <tr key={category.id} className="hover:bg-gray-50">
              <td>
                <div className="flex items-center gap-3" style={{ paddingLeft: category.depth * 16 }}>
                  <Thumbnail url={category.coverImage} />
                  <div>
                    <p className="font-medium">{category.name}</p>
                    <p className="text-xs text-muted">{category.slug}</p>
                  </div>
                </div>
              </td>
              <td>
                <Link className="whitespace-nowrap font-medium text-brand underline underline-offset-4"
                  to={`/admin/products?categoryId=${encodeURIComponent(category.id)}`}>
                  {category._count ? t.common.productsCount(category._count.products) : t.admin.layout.products}
                </Link>
              </td>

              <td className="px-5 py-4 text-gray-600">
                {getParentName(category.parentId)}
              </td>

              <td className="max-w-xs truncate px-5 py-4 text-gray-600">
                {category.description || "—"}
              </td>

              <td className="px-5 py-4">
                <div className="flex justify-end gap-3">
                  <button
                    type="button" disabled={submitting}
                    onClick={() => onEdit(category)}
                    className="py-2 font-medium text-brand hover:underline"
                  >
                    {t.common.edit}
                  </button>

                  <button
                    type="button" disabled={submitting}
                    onClick={() => onDelete(category)}
                    className="py-2 font-medium text-error hover:underline"
                  >
                    {t.common.delete}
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
