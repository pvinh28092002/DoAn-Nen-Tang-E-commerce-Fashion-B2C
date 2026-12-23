import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLanguage } from "../../context/LanguageContext";
import { apiRequest } from "../../lib/api-client";
import { formatPrice } from "../../lib/format-price";
import type { ApiResponse, Order, OrderStatus } from "../../features/orders/types";

interface Summary {
  orders: number;
  sales: string;
  customers: number;
  products: number;
  alertCount: number;
  statuses: { status: OrderStatus; _count: number }[];
  trend: { period: string; sales: string }[];
  recent: Pick<Order, "id" | "status" | "totalAmount" | "createdAt">[];
  best: { id: string; name: string; units: number }[];
  lowStock: { productId: string; sku: string; stockQuantity: number }[];
  alerts: Pick<Order, "id" | "totalAmount">[];
}

export default function DashboardPage() {
  const { t, lang, dateLocale } = useLanguage();
  const [range, setRange] = useState("30");
  const [data, setData] = useState<Summary>();
  const [failed, setFailed] = useState(false);
  const vi = lang === "vi";

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<ApiResponse<Summary>>("/orders/admin/dashboard?range=" + range, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setData(result.data); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [range]);

  const empty = <p className="text-sm text-neutral-500">{vi ? "Không có dữ liệu" : "No records"}</p>;
  const card = "min-w-0 rounded-control border border-line bg-white p-4";
  const row = "flex justify-between gap-3 py-2 text-sm hover:underline";
  const peak = data?.trend.reduce((max, point) => Math.max(max, Number(point.sales)), 1) ?? 1;
  return (
    <div className="space-y-5 wrap-anywhere [&_h2]:mb-4 [&_h2]:font-semibold">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">{t.admin.dashboard.title}</h1>
          <p className="mt-1 text-sm text-neutral-600">{vi ? "Theo ngày tạo đơn · giờ Việt Nam" : "By order creation date · Vietnam time"}</p>
        </div>
        <select className="rounded-lg border bg-white px-4 py-2" aria-label={vi ? "Khoảng thời gian" : "Date range"}
          value={range} onChange={e => { setData(undefined); setFailed(false); setRange(e.target.value); }}>
          <option value="7">{vi ? "7 ngày qua" : "Last 7 days"}</option>
          <option value="30">{vi ? "30 ngày qua" : "Last 30 days"}</option>
          <option value="all">{vi ? "Toàn bộ" : "All time"}</option>
        </select>
      </header>
      {failed ? <p role="alert">{vi ? "Không tải được dữ liệu." : "Unable to load data."} <button className="underline" onClick={() => location.reload()}>{vi ? "Thử lại" : "Retry"}</button></p>
        : !data ? <p role="status">{t.orders.loadingOrder}</p> : <>
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            [vi ? "Doanh số đã thu" : "Paid sales", formatPrice(data.sales)],
            [vi ? "Đơn hàng" : "Orders", data.orders],
            [vi ? "Khách hàng hiện có" : "Current customers", data.customers],
            [vi ? "Sản phẩm đang bán" : "Active products", data.products],
          ].map(([label, value]) => <div key={label} className={card}>
            <dt className="text-sm text-neutral-600">{label}</dt>
            <dd className="mt-2 text-xl xl:text-2xl font-semibold tracking-tight tabular-nums">{value}</dd>
          </div>)}
        </dl>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={card}>
            <h2>{vi ? "Kỳ có doanh số đã thu" : "Periods with paid sales"}</h2>
            <div className="max-h-64 space-y-3 overflow-y-auto pr-2">
              {!data.trend.length && empty}
              {data.trend.map(point => <div key={point.period} className="text-xs tabular-nums">
                <div className="mb-1 flex justify-between">{point.period}<span>{formatPrice(point.sales)}</span></div>
                <div className="h-2 rounded bg-brand" style={{ width: Number(point.sales) / peak * 100 + "%" }} />
              </div>)}
            </div>
          </section>
          <section className={card}>
            <h2>{vi ? "Trạng thái đơn" : "Order status"}</h2>
            {!data.orders && empty}
            {data.statuses.map(({ status, _count }) => <div key={status} className="mb-3 text-sm">
              <div className="flex justify-between">{t.status.order[status]}<span>{_count}</span></div>
              <div className="mt-1 h-1 rounded bg-neutral-200"><div className="h-full rounded bg-neutral-800" style={{ width: _count / data.orders * 100 + "%" }} /></div>
            </div>)}
          </section>
          <section className={card}>
            <h2 className="text-amber-800">{vi ? "Cần đối soát · mọi thời điểm" : "Reconcile · all time"} ({data.alertCount})</h2>
            {!data.alertCount && empty}
            {data.alerts.map(a => <Link className={row} key={a.id} to={"/admin/orders?search=" + a.id}>{a.id}<strong>{formatPrice(a.totalAmount)}</strong></Link>)}
          </section>
          <section className={card}>
            <h2>{vi ? "Sắp hết hàng · hiện tại ≤ 5" : "Low stock · currently ≤ 5"}</h2>
            {!data.lowStock.length && empty}
            {data.lowStock.map(v => <Link className={row} key={v.sku} to={"/admin/products/" + v.productId}>{v.sku}<strong>{v.stockQuantity}</strong></Link>)}
          </section>
          <section className={card}>
            <h2>{vi ? "Đơn gần đây" : "Recent orders"}</h2>
            {!data.recent.length ? empty : <table className="w-full text-left text-sm">
              <thead><tr><th>{vi ? "Đơn" : "Order"}</th><th>{vi ? "Trạng thái" : "Status"}</th><th className="text-right">VND</th></tr></thead>
              <tbody>{data.recent.map(a => <tr key={a.id} className="border-t border-neutral-100">
                <td className="py-3"><Link className="underline" to={"/admin/orders?search=" + a.id}>#{a.id.slice(-7)}</Link>
                  <small className="block">{new Date(a.createdAt).toLocaleDateString(dateLocale, { timeZone: "Asia/Ho_Chi_Minh" })}</small></td>
                <td>{t.status.order[a.status]}</td><td className="text-right">{formatPrice(a.totalAmount)}</td>
              </tr>)}</tbody>
            </table>}
          </section>
          <section className={card}>
            <h2>{vi ? "Bán chạy · số lượng đã thanh toán" : "Best sellers · paid units"}</h2>
            {!data.best.length && empty}
            {data.best.map(p => <Link key={p.id} className={row} to={"/admin/products/" + p.id}>{p.name}<strong>{p.units}</strong></Link>)}
          </section>
        </div>
      </>}
    </div>
  );
}
