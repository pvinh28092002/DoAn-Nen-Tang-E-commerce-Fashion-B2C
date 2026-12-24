import type { Category } from "./types";

export function categoryRows(categories: Category[]) {
  const children = new Map<string | null, Category[]>();
  for (const category of categories) {
    const siblings = children.get(category.parentId) ?? [];
    siblings.push(category);
    children.set(category.parentId, siblings);
  }
  const rows: (Category & { depth: number })[] = [];
  const seen = new Set<string>();
  function add(category: Category, depth: number) {
    if (seen.has(category.id)) return;
    seen.add(category.id);
    rows.push({ ...category, depth });
    children.get(category.id)?.forEach(child => add(child, depth + 1));
  }
  children.get(null)?.forEach(root => add(root, 0));
  // Keep disconnected or cyclic records visible for editing.
  categories.forEach(category => add(category, 0));
  return rows;
}
