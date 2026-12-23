import { useLanguage } from "../../../context/LanguageContext";
import type { Category } from "../types";

interface CategoryTableProps {
  categories: Category[];
  parentCategories?: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export default function CategoryTable({
  categories,
  parentCategories = categories,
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
    <div className="relative overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full min-w-2xl text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
          <tr>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.categories.colCategory}
            </th>
            <th scope="col" className="px-5 py-4 font-medium">
              {t.admin.categories.colSlug}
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
              <td className="px-5 py-4 font-medium text-gray-900">
                {category.name}
              </td>

              <td className="px-5 py-4 text-gray-600">{category.slug}</td>

              <td className="px-5 py-4 text-gray-600">
                {getParentName(category.parentId)}
              </td>

              <td className="max-w-xs truncate px-5 py-4 text-gray-600">
                {category.description || "—"}
              </td>

              <td className="px-5 py-4">
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => onEdit(category)}
                    className="font-medium text-gray-700 hover:text-black"
                  >
                    {t.common.edit}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(category)}
                    className="font-medium text-red-600 hover:text-red-700"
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
