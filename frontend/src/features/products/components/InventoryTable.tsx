import { useState, type SubmitEvent } from "react";
import { Link, useLocation } from "react-router";
import Dialog from "../../../components/Dialog";
import { useLanguage } from "../../../context/LanguageContext";
import Thumbnail from "../../admin/components/Thumbnail";
import { updateProductVariant } from "../api";
import type { InventoryItem } from "../types";

export default function InventoryTable({ items, refresh }: {
  items: InventoryItem[];
  refresh: (saved: boolean) => void;
}) {
  const { t } = useLanguage();
  const labels = t.admin.products;
  const { search } = useLocation();
  const [editing, setEditing] = useState<InventoryItem>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);

  function close() {
    if (saving) return;
    setEditing(undefined);
    setError("");
    if (conflict) refresh(false);
    setConflict(false);
  }

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || saving || conflict) return;
    const stock = event.currentTarget.elements.namedItem("stock") as HTMLInputElement;
    if (!stock.reportValidity()) return;
    setSaving(true);
    setError("");
    try {
      await updateProductVariant(editing.id, { stock: stock.valueAsNumber, expectedStock: editing.stockQuantity });
      setEditing(undefined);
      refresh(true);
    } catch (err) {
      if (err instanceof Error && "status" in err && err.status === 409) setConflict(true);
      else setError(err instanceof Error ? err.message : labels.updateVariantError);
    } finally {
      setSaving(false);
    }
  }

  if (!items.length) return <p className="bg-white py-10 text-center text-muted">{labels.emptyInventory}</p>;

  return (
    <>
      <div className="admin-table">
        <table className="w-full min-w-3xl text-left text-sm">
          <thead><tr>
            <th scope="col">{labels.colProduct}</th>
            <th scope="col">SKU</th>
            <th scope="col">{labels.colorLabel}</th>
            <th scope="col">{labels.sizeLabel}</th>
            <th scope="col" className="text-right">{labels.colStock}</th>
            <th scope="col">{labels.stockStatus}</th>
            <th scope="col" className="text-right">{t.common.actions}</th>
          </tr></thead>
          <tbody className="divide-y divide-line">
            {items.map(item => {
              const { product, stockQuantity: stock } = item;
              return (
                <tr key={item.id}>
                  <td>
                    <Link to={`/admin/products/${product.id}${search}`} className="flex items-center gap-3 font-medium hover:underline">
                      <Thumbnail url={item.images.find(url => url.trim()) || product.coverImage} />
                      <div>{product.name}
                        {(product.status !== "ACTIVE" || !item.isActive) && <p className="text-xs text-muted">
                          {product.status !== "ACTIVE" ? t.status.product[product.status] : labels.inactive}
                        </p>}
                      </div>
                    </Link>
                  </td>
                  <td className="font-mono text-xs">{item.sku}</td>
                  <td>{item.color || "—"}</td>
                  <td>{item.size || "—"}</td>
                  <td className="text-right font-semibold">{stock}</td>
                  <td>
                    <span className={`whitespace-nowrap rounded-control px-2 py-1 text-xs font-medium ${stock === 0 ? "bg-red-50 text-error" : stock <= 5 ? "bg-amber-50 text-warning" : "bg-green-50 text-success"}`}>
                      {stock === 0 ? t.pdp.outOfStock : stock <= 5 ? labels.low : t.pdp.available}
                    </span>
                  </td>
                  <td className="text-right">
                    <button className="whitespace-nowrap py-2 font-medium text-brand hover:underline"
                      aria-label={`${labels.editStock} · ${item.sku}`} onClick={() => setEditing(item)}>{labels.editStock}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && <Dialog label={labels.editStock} onDismiss={close} className="fixed inset-0 grid place-items-center bg-black/40 p-4">
        <form onSubmit={save} className="w-full max-w-sm space-y-4 rounded-md bg-white p-5 text-sm">
          <h2 className="text-lg font-semibold">{labels.editStock}</h2>
          <p>{editing.product.name} · {editing.sku}</p>
          <label className="block font-medium">
            {labels.stockQuantity}
            <input type="number" name="stock" required min="0" step="1" max="2147483647"
              defaultValue={editing.stockQuantity} disabled={saving || conflict}
              className="mt-1 w-full rounded-md border border-line p-2" />
          </label>
          <p className="text-muted">{labels.stockQuantityHelp}</p>
          {(error || conflict) && <p role="alert" className="text-error">{conflict ? labels.stockConflict : error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={close} disabled={saving} className="border border-line px-4 py-2">{t.common.cancel}</button>
            <button disabled={saving || conflict} className="bg-brand px-4 py-2 text-white">{saving ? t.common.saving : t.common.save}</button>
          </div>
        </form>
      </Dialog>}
    </>
  );
}
