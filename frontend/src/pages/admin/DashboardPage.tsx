import { useEffect, useState } from "react";
import OrderBadge from "../../features/orders/components/OrderBadge";
import { Link, useSearchParams } from "react-router";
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
  pending: number;
  processing: number;
  stockCount: number;
  statuses: { status: OrderStatus; _count: number }[];
  trend: { period: string; sales: string }[];
  recent: Pick<Order, "id" | "status" | "totalAmount" | "createdAt">[];
  best: { id: string; name: string; units: number }[];
  lowStock: { productId: string; sku: string; stockQuantity: number }[];
  alerts: Pick<Order, "id" | "totalAmount">[];
}

export default function DashboardPage() {
  const { t, dateLocale } = useLanguage();
  const labels = t.admin.dashboard;
  const [params, setParams] = useSearchParams();
  const range = ["7", "all"].find(value => value === params.get("range")) ?? "30";
  const [result, setResult] = useState<{ range: string; data?: Summary }>();
  const [retry, setRetry] = useState(0);
  const data = result?.range === range ? result.data : undefined;
  const inventory = "/admin/products?view=inventory&stock=attention";

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<ApiResponse<Summary>>("/orders/admin/dashboard?range=" + range, { signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setResult({ range, data: response.data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ range }); });
    return () => controller.abort();
  }, [range, retry]);

  const empty = <p className="text-sm text-neutral-500">{labels.empty}</p>;
  const card = "min-w-0 rounded-control border border-line bg-white p-4";
  const row = "flex justify-between gap-3 py-2 text-sm text-brand hover:underline";
  const peak = data?.trend.reduce((max, point) => Math.max(max, Number(point.sales)), 1) ?? 1;
  return (
    <div className="space-y-4 wrap-anywhere [&_h2]:font-semibold">
      <h1 className="text-2xl font-semibold">{t.admin.layout.dashboard}</h1>
      {result?.range === range && !data ? (
        <p role="alert">{labels.error}{" "}
          <button className="underline" onClick={() => { setResult(undefined); setRetry(v => v + 1); }}>{t.common.tryAgain}</button>
        </p>
      ) : !data ? <p role="status">{t.common.loading}</p> : <>
        <section className={card}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2>{labels.work}</h2>
            <span className="text-xs text-muted">{labels.current}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
            {[
              { label: t.status.order.PENDING, count: data.pending, to: "/admin/orders?status=PENDING" },
              { label: t.status.order.PROCESSING, count: data.processing, to: "/admin/orders?status=PROCESSING" },
              { label: t.admin.layout.reconciliation, count: data.alertCount, to: "/admin/orders?view=reconciliation" },
              { label: labels.stock, count: data.stockCount, to: inventory },
            ].map(({ label, count, to }) => (
              <Link key={to} to={to} className="flex flex-col justify-between rounded-control bg-brand/5 px-3 py-2 text-sm font-medium text-brand hover:bg-brand/10">
                {label}
                <div className="mt-1 flex items-center justify-between text-xl font-semibold">{count}<span aria-hidden="true">→</span></div>
              </Link>
            ))}
          </div>
        </section>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">{labels.time}</p>
          <select className="rounded-md border border-line bg-white px-3 py-2 text-sm" aria-label={labels.range}
            value={range} onChange={e => setParams({ range: e.target.value })}>
            <option value="7">{labels.week}</option>
            <option value="30">{labels.month}</option>
            <option value="all">{labels.all}</option>
          </select>
        </header>
        <dl className="grid grid-cols-2 gap-3 max-[23rem]:grid-cols-1 xl:grid-cols-4">
          {[
            { label: labels.sales, value: formatPrice(data.sales) },
            { label: t.admin.layout.orders, value: data.orders },
            { label: labels.customers, value: data.customers },
            { label: labels.active, value: data.products, to: "/admin/products?status=ACTIVE" },
          ].map(({ label, value, to }) => <div key={label} className={card + " relative"}>
            <dt className="text-sm text-muted">{to ? <Link to={to} className="text-brand after:absolute after:inset-0 hover:underline">{label} →</Link> : label}</dt>
            <dd className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">{value}</dd>
          </div>)}
        </dl>
        <div className="grid gap-4 lg:grid-cols-2 [&_h2]:mb-3">
          <section className={card}>
            <h2>{labels.periods}</h2>
            <div className="max-h-56 space-y-3 overflow-y-auto pr-2">
              {!data.trend.length && empty}
              {data.trend.map(point => <div key={point.period} className="text-xs tabular-nums">
                <div className="mb-1 flex justify-between">{point.period}<span>{formatPrice(point.sales)}</span></div>
                <div className="h-2 rounded bg-brand" style={{ width: Number(point.sales) / peak * 100 + "%" }} />
              </div>)}
            </div>
          </section>
          <section className={card}>
            <h2>{labels.statuses}</h2>
            {!data.orders && empty}
            {data.statuses.map(({ status, _count }) => <div key={status} className="mb-3 text-sm">
              <div className="flex justify-between">{t.status.order[status]}<span>{_count}</span></div>
              <div className="mt-1 h-1 rounded bg-neutral-200"><div className="h-full rounded bg-neutral-800" style={{ width: _count / data.orders * 100 + "%" }} /></div>
            </div>)}
          </section>
          <section className={card + " self-start overflow-x-auto"}>
            <h2>{labels.recent}</h2>
            {!data.recent.length ? empty : <table className="w-full text-left text-sm max-sm:[&_:is(th,td)]:px-1">
              <thead><tr><th>{t.admin.orders.colOrder}</th><th>{t.admin.orders.colStatus}</th><th className="text-right">VND</th></tr></thead>
              <tbody>{data.recent.map(a => <tr key={a.id} className="border-t border-neutral-100">
                <td className="py-3"><Link className="underline" to={`/admin/orders?search=${a.id}#${a.id}`}>#{a.id.slice(-8).toUpperCase()}</Link>
                  <small className="block">{new Date(a.createdAt).toLocaleDateString(dateLocale, { timeZone: "Asia/Ho_Chi_Minh" })}</small></td>
                <td><OrderBadge status={a.status} /></td><td className="text-right">{formatPrice(a.totalAmount)}</td>
              </tr>)}</tbody>
            </table>}
          </section>
          <div className="min-w-0 space-y-4">
            <section className={card}>
              <h2>{labels.best}</h2>
              {!data.best.length && empty}
              {data.best.map(p => <Link key={p.id} className={row} to={"/admin/products/" + p.id}>{p.name}<strong>{p.units}</strong></Link>)}
            </section>
            <section className={card}>
              <h2>{labels.alerts}</h2>
              {!data.alerts.length && empty}
              {data.alerts.map(a => <Link className={row} key={a.id} to={`/admin/orders?view=reconciliation&search=${a.id}#${a.id}`}>
                #{a.id.slice(-8).toUpperCase()}<strong>{formatPrice(a.totalAmount)}</strong>
              </Link>)}
            </section>
            <section className={card}>
              <h2>{labels.low}</h2>
              {!data.lowStock.length && empty}
              {data.lowStock.map(v => <Link className={row} key={v.sku} to={inventory + "&search=" + encodeURIComponent(v.sku)}>
                {v.sku}<strong className={v.stockQuantity ? "text-warning" : "text-error"}>{v.stockQuantity}</strong>
              </Link>)}
            </section>
          </div>
        </div>
      </>}
    </div>
  );
}
